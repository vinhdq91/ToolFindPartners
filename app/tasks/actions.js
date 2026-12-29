'use server';

// Server actions for daily team tasks.

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '../../lib/supabase';
import { vnDay, cleanShift } from '../../lib/tasks';
import { isDay, clampTimes } from '../../lib/task-plan';
import { keyIsValid, withKey } from '../../lib/manager';
import { markDayPlanned, mandatoryTaskIds } from '../../lib/auto-plan';
import { getT } from '../../lib/i18n-server';

// Plan and task-list changes need the manager key (made when the manager code is entered).
// Without a valid key, go back to the page without the key: it shows the code popup. Returns the key.
function managerOnly(formData, back) {
  const key = String(formData.get('k') ?? '');
  if (!keyIsValid(key)) redirect(back + (back.includes('?') ? '&' : '?') + 'expired=1');
  return key;
}

function refresh() {
  for (const path of ['/tasks', '/tasks/plan', '/tasks/history', '/tasks/manage', '/tasks/report']) {
    revalidatePath(path);
  }
}

// ---------- Today's board ----------

// Mark one box done. doneBy = the staff name (needed only when the task has "Require staff name").
// Returns { ok } or { already } or { error, stale }.
export async function completeTask(day, templateId, slot, doneBy) {
  const t = await getT();
  if (day !== vnDay()) return { error: t('A new day has started. The list is refreshing.'), stale: true };
  const name = String(doneBy ?? '').trim().slice(0, 60) || null;
  const row = { template_id: Number(templateId), slot: Number(slot) || 1, day, done_by: name };
  const supabase = db();

  // The task must be on today's plan
  const { data: planned, error: planError } = await supabase
    .from('task_plan')
    .select('times')
    .eq('day', day)
    .eq('template_id', row.template_id)
    .maybeSingle();
  if (planError) return { error: planError.message };
  if (!planned || row.slot < 1 || row.slot > planned.times) {
    return { error: (await getT())("This task is not on today's list any more. The list is refreshing."), stale: true };
  }

  // A task that needs a photo can only be marked done after at least 1 photo is attached today
  const { data: template, error: templateError } = await supabase
    .from('task_templates')
    .select('*')
    .eq('id', row.template_id)
    .maybeSingle();
  if (templateError) return { error: templateError.message };
  if (template?.require_name && !name) return { error: t('Please choose your name.'), stale: true };
  if (template?.require_photo) {
    const { count, error: photoError } = await supabase
      .from('task_photos')
      .select('id', { count: 'exact', head: true })
      .eq('day', day)
      .eq('template_id', row.template_id);
    if (photoError) return { error: photoError.message };
    if (!count) return { error: t('This task needs at least 1 photo before it can be marked done. Attach a photo first.') };
  }

  const { error } = await supabase.from('task_completions').insert(row);
  if (error) {
    if (error.code === '23505') {
      refresh();
      return { already: true }; // someone else was faster
    }
    return { error: error.message };
  }
  refresh();
  return { ok: true };
}

// Undo a box for today (for mistakes)
export async function undoTask(day, templateId, slot) {
  const t = await getT();
  if (day !== vnDay()) return { error: t('A new day has started. The list is refreshing.'), stale: true };
  const { error } = await db()
    .from('task_completions')
    .delete()
    .eq('template_id', Number(templateId))
    .eq('day', day)
    .eq('slot', Number(slot) || 1);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

// ---------- Plan a day ----------

// Save the tasks ticked for one day
export async function savePlan(formData) {
  const day = String(formData.get('day') ?? '');
  if (!isDay(day)) redirect('/tasks/plan');
  const key = managerOnly(formData, `/tasks/plan?day=${day}`);

  const ids = [...new Set(formData.getAll('include').map(Number).filter(Boolean))];
  // Mandatory tasks always stay on today's and future lists, even if the box was not sent
  if (day >= vnDay()) {
    for (const id of await mandatoryTaskIds(db())) if (!ids.includes(id)) ids.push(id);
  }
  const rows = ids.map((id) => ({
    day,
    template_id: id,
    times: clampTimes(formData.get(`times_${id}`)),
    shift: cleanShift(formData.get(`shift_${id}`)), // 'day' or 'night'
  }));
  const supabase = db();

  if (rows.length) {
    const { error } = await supabase.from('task_plan').upsert(rows, { onConflict: 'day,template_id' });
    if (error) throw new Error(error.message);
  }
  // Tasks that are not ticked any more leave the plan. Boxes already done stay saved, but do not count.
  let remove = supabase.from('task_plan').delete().eq('day', day);
  if (ids.length) remove = remove.not('template_id', 'in', `(${ids.join(',')})`);
  const { error: removeError } = await remove;
  if (removeError) throw new Error(removeError.message);
  await markDayPlanned(supabase, day); // the manager decided this day: do not copy tasks into it automatically

  refresh();
  redirect(withKey(`/tasks/plan?day=${day}&saved=1`, key));
}

// Copy the tasks of another day into this day (tasks already there stay as they are)
export async function copyPlan(formData) {
  const day = String(formData.get('day') ?? '');
  const from = String(formData.get('from') ?? '');
  if (!isDay(day)) redirect('/tasks/plan');
  const key = managerOnly(formData, `/tasks/plan?day=${day}`);
  if (!isDay(from) || from === day) redirect(withKey(`/tasks/plan?day=${day}&error=from`, key));

  const supabase = db();
  const { data: source, error } = await supabase
    .from('task_plan')
    .select('template_id, times, shift, task_templates(archived_at)')
    .eq('day', from);
  if (error) throw new Error(error.message);
  const rows = source
    .filter((r) => !r.task_templates?.archived_at)
    .map((r) => ({ day, template_id: r.template_id, times: r.times, shift: r.shift ?? 'day' }));
  if (!rows.length) redirect(withKey(`/tasks/plan?day=${day}&error=empty`, key));

  const { data: added, error: addError } = await supabase
    .from('task_plan')
    .upsert(rows, { onConflict: 'day,template_id', ignoreDuplicates: true })
    .select('template_id');
  if (addError) throw new Error(addError.message);
  await markDayPlanned(supabase, day);

  refresh();
  redirect(withKey(`/tasks/plan?day=${day}&copied=${added?.length ?? 0}`, key));
}

// ---------- The task list (Manage tasks) ----------

function readTemplateForm(formData) {
  const text = (name) => String(formData.get(name) ?? '').trim();
  return {
    title: text('title') || 'New task',
    category: text('category') || 'Other',
    sort_order: Number(text('sort_order')) || 0,
    description: text('description') || null,
    require_photo: formData.get('require_photo') !== null, // a ticked check box is sent, an empty one is not
    require_name: formData.get('require_name') !== null,
    mandatory: formData.get('mandatory') !== null,
  };
}

export async function addTemplate(formData) {
  managerOnly(formData, '/tasks/manage');
  // Times per day is chosen in Plan tasks; a new task starts at 1
  const { error } = await db().from('task_templates').insert({ ...readTemplateForm(formData), times_per_day: 1 });
  if (error) throw new Error(error.message);
  refresh();
}

export async function updateTemplate(formData) {
  managerOnly(formData, '/tasks/manage');
  const id = Number(formData.get('id'));
  const { error } = await db().from('task_templates').update(readTemplateForm(formData)).eq('id', id);
  if (error) throw new Error(error.message);
  refresh();
}

// Remove from the task list, but keep the history. A mandatory task can not be removed.
export async function archiveTemplate(formData) {
  managerOnly(formData, '/tasks/manage');
  const id = Number(formData.get('id'));
  const { error } = await db()
    .from('task_templates')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .eq('mandatory', false);
  if (error) throw new Error(error.message);
  refresh();
}

export async function restoreTemplate(formData) {
  managerOnly(formData, '/tasks/manage');
  const id = Number(formData.get('id'));
  const { error } = await db().from('task_templates').update({ archived_at: null }).eq('id', id);
  if (error) throw new Error(error.message);
  refresh();
}