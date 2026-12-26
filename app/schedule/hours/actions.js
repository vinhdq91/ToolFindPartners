'use server';

// Manager corrections for working hours. Only the arrive / leave time can be changed, never the hours:
// the hours are always worked out again from the times by the rules in lib/hours.js.
// The staff's own check-ins (task_completions) are never touched; corrections go to hours_fixes.

import { revalidatePath } from 'next/cache';
import { db } from '../../../lib/supabase';
import { keyIsValid } from '../../../lib/manager';
import { getT } from '../../../lib/i18n-server';
import { vnDay } from '../../../lib/tasks';
import { loadHoursMonth } from '../../../lib/hours-data';
import { collectChecks, parseClock, monthOf } from '../../../lib/hours';

async function checkInput(k, staff, day) {
  const t = await getT();
  if (!keyIsValid(k)) return t('The manager code has run out (4 hours). Please reload the page and enter the code again.');
  if (!staff || staff.length > 80) return t('Please choose a staff member.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > vnDay()) return t('This day can not be edited.');
  return '';
}

function refresh() {
  revalidatePath('/schedule');
  revalidatePath('/schedule/hours/edit');
}

// Save the corrected arrive / leave time for one staff member on one day.
// A time that is empty, or the same as the staff's own check-in, means "keep the staff's own time".
export async function saveHoursFix(k, staffName, dayText, arriveText, leaveText, reasonText) {
  const staff = String(staffName ?? '').trim();
  const day = String(dayText ?? '');
  const bad = await checkInput(k, staff, day);
  if (bad) return { error: bad };
  const t = await getT();
  let arrive = parseClock(arriveText);
  let leave = parseClock(leaveText);
  if (arrive === undefined || leave === undefined) return { error: t('Please type the time like 08:30.') };

  // the staff's own times that day, read again on the server
  let own = { arrive: null, leave: null };
  try {
    const data = await loadHoursMonth(monthOf(day));
    const checks = collectChecks(data.completions.filter((c) => c.day === day), { arriveId: data.tasks.arrive.id, leaveId: data.tasks.leave.id });
    own = checks.get(staff)?.get(day) ?? own;
  } catch (err) {
    return { error: t('Database error:') + ' ' + err.message };
  }
  const finalArrive = arrive ?? own.arrive;
  const finalLeave = leave ?? own.leave;
  if (finalArrive !== null && finalLeave !== null && finalLeave <= finalArrive) return { error: t('The leave time must be after the arrive time.') };
  if (arrive === own.arrive) arrive = null;
  if (leave === own.leave) leave = null;

  const supabase = db();
  if (arrive === null && leave === null) {
    // nothing different from the staff's own check-ins: no correction needed
    const { error } = await supabase.from('hours_fixes').delete().eq('staff', staff).eq('day', day);
    if (error) return { error: t('Database error:') + ' ' + error.message };
    refresh();
    return { ok: true, nothing: true };
  }
  const reason = String(reasonText ?? '').trim().slice(0, 300) || null;
  const { error } = await supabase
    .from('hours_fixes')
    .upsert({ staff, day, arrive_min: arrive, leave_min: leave, reason, updated_at: new Date().toISOString() }, { onConflict: 'staff,day' });
  if (error) {
    return { error: t('Database error:') + ' ' + error.message + (/hours_fixes/.test(error.message) ? ' · ' + t('Please run schema-step20.sql in Supabase first.') : '') };
  }
  refresh();
  return { ok: true };
}

// Remove the correction: the staff's own check-ins count again
export async function clearHoursFix(k, staffName, dayText) {
  const staff = String(staffName ?? '').trim();
  const day = String(dayText ?? '');
  const bad = await checkInput(k, staff, day);
  if (bad) return { error: bad };
  const t = await getT();
  const { error } = await db().from('hours_fixes').delete().eq('staff', staff).eq('day', day);
  if (error) return { error: t('Database error:') + ' ' + error.message };
  refresh();
  return { ok: true };
}
