import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../lib/supabase';
import { vnDay, prettyDay } from '../../lib/tasks';
import { getSettings } from '../../lib/settings';
import { ensureDayPlan } from '../../lib/auto-plan';
import TaskBoard from './TaskBoard';

export default async function TasksToday() {
  await connection(); // always read fresh data, never a saved copy
  const today = vnDay();
  const supabase = db();

  // A new day starts with the tasks of the last planned day
  const { copiedFrom } = await ensureDayPlan(supabase, today);
  const settings = await getSettings().catch(() => ({ staffNames: [] }));

  const [{ data: planRows, error }, { data: completions, error: doneError }, { data: photoRows }] = await Promise.all([
    supabase
      .from('task_plan')
      .select('times, task_templates(id, title, description, require_photo, category, sort_order, archived_at)')
      .eq('day', today),
    supabase.from('task_completions').select('template_id, slot, done_at, done_by').eq('day', today),
    // If the photo table is not made yet, the board still works without photos
    supabase.from('task_photos').select('id, template_id, url').eq('day', today).order('id'),
  ]);
  if (error || doneError) return <p className="notice">Database error: {(error ?? doneError).message}</p>;

  // Tasks removed from the task list do not show any more
  const items = planRows
    .filter((p) => p.task_templates && !p.task_templates.archived_at)
    .map((p) => ({
      id: p.task_templates.id,
      title: p.task_templates.title,
      category: p.task_templates.category,
      description: p.task_templates.description,
      requirePhoto: p.task_templates.require_photo,
      sort_order: p.task_templates.sort_order,
      times: p.times,
    }))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Today&apos;s tasks</h1>
          <p className="hint" style={{ margin: 0 }}>{prettyDay(today)}</p>
        </div>
        <div className="actions">
          <Link href={`/tasks/plan?day=${today}`} target="_blank" rel="noopener" className="button primary">Plan tasks</Link>
          <Link href="/tasks/history" className="button">History</Link>
          <Link href="/tasks/report" className="button">Report</Link>
          <Link href="/tasks/manage" target="_blank" rel="noopener" className="button">Manage tasks</Link>
        </div>
      </div>

      {copiedFrom && items.length > 0 && (
        <p className="hint">
          Today&apos;s tasks were copied from {prettyDay(copiedFrom)}. The manager can change them in Plan tasks.
        </p>
      )}

      {items.length === 0 ? (
        <div className="card">
          <p>No tasks are planned for today.</p>
          <p className="hint">Choose today&apos;s tasks from your task list. You can also copy the tasks of another day.</p>
          <Link href={`/tasks/plan?day=${today}`} target="_blank" rel="noopener" className="button primary">Plan today&apos;s tasks</Link>
        </div>
      ) : (
        <TaskBoard
          day={today}
          items={items}
          completions={completions}
          photos={photoRows ?? []}
          staffNames={settings.staffNames}
        />
      )}
    </>
  );
}