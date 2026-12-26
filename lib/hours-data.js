// Server only: read everything the working hours need for one month.
import { db } from './supabase';
import { vnDay } from './tasks';
import { fetchAll } from './task-plan';
import { getSettings } from './settings';
import { findCheckTasks, monthRange } from './hours';

// Returns { tasks, completions, fixes, leaves, staffNames, startDay, fixError }.
// Throws Error('no-tasks') when the 2 check-in tasks can't be found.
export async function loadHoursMonth(month) {
  const supabase = db();
  const [from, to] = monthRange(month);
  const { data: templates, error } = await supabase.from('task_templates').select('id, title, archived_at, created_at');
  if (error) throw new Error(error.message);
  const tasks = findCheckTasks(templates ?? []);
  if (!tasks.arrive || !tasks.leave) throw new Error('no-tasks');
  const startDay = [vnDay(tasks.arrive.created_at), vnDay(tasks.leave.created_at)].sort()[1];

  const [completions, fixResult, leaveResult, settings] = await Promise.all([
    fetchAll(() =>
      supabase
        .from('task_completions')
        .select('id, day, template_id, done_at, done_by')
        .in('template_id', [tasks.arrive.id, tasks.leave.id])
        .gte('day', from)
        .lte('day', to)
        .order('id'),
    ),
    supabase.from('hours_fixes').select('staff, day, arrive_min, leave_min, reason, updated_at').gte('day', from).lte('day', to),
    // approved leave (Xin nghỉ) is only shown next to the hours, it does not change them
    supabase.from('leave_requests').select('staff, day, shifts').eq('status', 'approved').gte('day', from).lte('day', to),
    getSettings(),
  ]);
  return {
    tasks,
    completions,
    // before schema-step20.sql is run the table is missing: hours still work, only without corrections
    fixes: fixResult.error ? [] : fixResult.data ?? [],
    fixError: fixResult.error?.message ?? '',
    leaves: leaveResult.error ? [] : leaveResult.data ?? [],
    staffNames: settings.staffNames,
    startDay,
  };
}
