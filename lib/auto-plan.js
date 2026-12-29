// A new day starts with the same tasks as the last planned day, so nobody has to plan every day.
//
// The table task_days remembers which days were already decided (schema-step14.sql):
// - copied_from = a date: the tasks were copied by this helper from that day
// - copied_from = null:   the manager saved or copied the plan by hand (an empty plan on purpose stays empty)
// If task_days does not exist yet, nothing is copied and the app works as before.

// Remember that a day was decided by the manager (Plan page)
export async function markDayPlanned(supabase, day) {
  await supabase.from('task_days').upsert({ day, copied_from: null }, { onConflict: 'day' });
}

// Ids of the mandatory tasks still on the task list (empty before schema-step21.sql is run)
export async function mandatoryTaskIds(supabase) {
  const { data, error } = await supabase.from('task_templates').select('id').eq('mandatory', true).is('archived_at', null);
  return error ? [] : (data ?? []).map((r) => r.id);
}

// Put any missing mandatory task on the day's list, with the same "times" as the last day it was planned (or 1)
export async function ensureMandatory(supabase, day) {
  try {
    const ids = await mandatoryTaskIds(supabase);
    if (!ids.length) return;
    const { data: have } = await supabase.from('task_plan').select('template_id').eq('day', day).in('template_id', ids);
    const missing = ids.filter((id) => !(have ?? []).some((r) => r.template_id === id));
    if (!missing.length) return;
    const { data: before } = await supabase
      .from('task_plan')
      .select('template_id, times, shift')
      .in('template_id', missing)
      .lt('day', day)
      .order('day', { ascending: false })
      .limit(200);
    const rows = missing.map((id) => {
      const last = (before ?? []).find((r) => r.template_id === id);
      return { day, template_id: id, times: last?.times ?? 1, shift: last?.shift ?? 'day' };
    });
    await supabase.from('task_plan').upsert(rows, { onConflict: 'day,template_id', ignoreDuplicates: true });
  } catch {
    // never block the task page because of this
  }
}

// Returns { copiedFrom } for the day ("2026-12-07" or null). Copies the tasks first when needed,
// then makes sure the mandatory tasks are on the list.
export async function ensureDayPlan(supabase, day) {
  const result = await copyLastPlan(supabase, day);
  await ensureMandatory(supabase, day);
  return result;
}

async function copyLastPlan(supabase, day) {
  try {
    const { data: mark, error: markError } = await supabase
      .from('task_days')
      .select('copied_from')
      .eq('day', day)
      .maybeSingle();
    if (markError) return { copiedFrom: null }; // table not made yet
    if (mark) return { copiedFrom: mark.copied_from };

    // The day already has tasks (planned before this feature existed): leave it alone
    const { count, error: countError } = await supabase
      .from('task_plan')
      .select('day', { count: 'exact', head: true })
      .eq('day', day);
    if (countError || count) return { copiedFrom: null };

    // The last day before this one that has a plan
    const { data: last, error: lastError } = await supabase
      .from('task_plan')
      .select('day')
      .lt('day', day)
      .order('day', { ascending: false })
      .limit(1);
    const from = last?.[0]?.day;
    if (lastError || !from) return { copiedFrom: null };

    const { data: source, error: sourceError } = await supabase
      .from('task_plan')
      .select('template_id, times, shift, task_templates(archived_at)')
      .eq('day', from);
    if (sourceError) return { copiedFrom: null };
    const rows = source
      .filter((r) => !r.task_templates?.archived_at) // removed tasks are not copied
      .map((r) => ({ day, template_id: r.template_id, times: r.times, shift: r.shift ?? 'day' }));
    if (!rows.length) return { copiedFrom: null };

    // Two people may open the page at the same moment: duplicates are ignored
    const { error: copyError } = await supabase
      .from('task_plan')
      .upsert(rows, { onConflict: 'day,template_id', ignoreDuplicates: true });
    if (copyError) return { copiedFrom: null };
    await supabase.from('task_days').upsert({ day, copied_from: from }, { onConflict: 'day', ignoreDuplicates: true });
    return { copiedFrom: from };
  } catch {
    return { copiedFrom: null };
  }
}