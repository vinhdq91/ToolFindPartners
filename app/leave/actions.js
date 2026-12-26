'use server';

// Leave requests: staff create / cancel (no code, like the task board); the manager approves or rejects (manager code).

import { revalidatePath } from 'next/cache';
import { db } from '../../lib/supabase';
import { keyIsValid } from '../../lib/manager';
import { getT } from '../../lib/i18n-server';
import { vnDay } from '../../lib/tasks';
import { shiftDay } from '../../lib/task-plan';
import { getSettings } from '../../lib/settings';
import { cleanShifts, LEAVE_STATUSES } from '../../lib/leave';

function refresh() {
  revalidatePath('/leave');
  revalidatePath('/leave/manage');
}

function dbError(t, error) {
  return t('Database error:') + ' ' + error.message + (/leave_requests/.test(error.message) ? ' · ' + t('Please run schema-step22.sql in Supabase first.') : '');
}

export async function createLeave(staffName, dayText, shiftList, reasonText) {
  const t = await getT();
  const staff = String(staffName ?? '').trim();
  const day = String(dayText ?? '');
  const shifts = cleanShifts(shiftList);
  const today = vnDay();
  const { staffNames } = await getSettings();
  if (!staff || (staffNames.length && !staffNames.includes(staff))) return { error: t('Please choose your name.') };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < today || day > shiftDay(today, 366)) return { error: t('Please choose a day from today on.') };
  if (!shifts.length) return { error: t('Please choose at least 1 shift.') };

  const supabase = db();
  // the same shift can't be asked twice (unless the earlier request was rejected)
  const { data: same, error: readError } = await supabase
    .from('leave_requests')
    .select('shifts')
    .eq('staff', staff)
    .eq('day', day)
    .neq('status', 'rejected');
  if (readError) return { error: dbError(t, readError) };
  if ((same ?? []).some((r) => r.shifts.some((s) => shifts.includes(s)))) {
    return { error: t('You already asked for leave on one of these shifts that day.') };
  }
  const reason = String(reasonText ?? '').trim().slice(0, 500) || null;
  const { error } = await supabase.from('leave_requests').insert({ staff, day, shifts, reason });
  if (error) return { error: dbError(t, error) };
  refresh();
  return { ok: true };
}

// Staff can take back a request while it is still waiting
export async function cancelLeave(id) {
  const t = await getT();
  const { data, error } = await db().from('leave_requests').delete().eq('id', Number(id)).eq('status', 'pending').select('id');
  if (error) return { error: dbError(t, error) };
  if (!data?.length) return { error: t('This request was already approved or rejected. Ask the manager to change it.') };
  refresh();
  return { ok: true };
}

// Manager: approve / reject (or put back to waiting), with an optional note
export async function decideLeave(k, id, status, noteText) {
  const t = await getT();
  if (!keyIsValid(k)) return { error: t('The manager code has run out (4 hours). Please reload the page and enter the code again.') };
  if (!LEAVE_STATUSES.includes(status)) return { error: t('Unknown status.') };
  const { error } = await db()
    .from('leave_requests')
    .update({
      status,
      manager_note: String(noteText ?? '').trim().slice(0, 500) || null,
      decided_at: status === 'pending' ? null : new Date().toISOString(),
    })
    .eq('id', Number(id));
  if (error) return { error: dbError(t, error) };
  refresh();
  return { ok: true };
}

// Manager: delete a request completely
export async function deleteLeave(k, id) {
  const t = await getT();
  if (!keyIsValid(k)) return { error: t('The manager code has run out (4 hours). Please reload the page and enter the code again.') };
  const { error } = await db().from('leave_requests').delete().eq('id', Number(id));
  if (error) return { error: dbError(t, error) };
  refresh();
  return { ok: true };
}
