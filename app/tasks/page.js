import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../lib/supabase';
import { vnDay, prettyDay } from '../../lib/tasks';
import { getSettings } from '../../lib/settings';
import { ensureDayPlan } from '../../lib/auto-plan';
import TaskBoard from './TaskBoard';
import './tasks.css'; // styles of the Day / Night shift headings
import { getLang } from '../../lib/i18n-server';
import { makeT } from '../../lib/i18n';

export default async function TasksToday() {
  await connection(); // always read fresh data, never a saved copy
  const lang = await getLang();
  const t = makeT(lang);
  const today = vnDay();
  const supabase = db();

  // A new day starts with the tasks of the last planned day
  const { copiedFrom } = await ensureDayPlan(supabase, today);
  const settings = await getSettings().catch(() => ({ staffNames: [] }));

  const [{ data: planRows, error }, { data: completions, error: doneError }, { data: photoRows }] = await Promise.all([
    supabase
      .from('task_plan')
      .select('times, shift, task_templates(*)')
      .eq('day', today),
    supabase.from('task_completions').select('template_id, slot, done_at, done_by').eq('day', today),
    // If the photo table is not made yet, the board still works without photos
    supabase.from('task_photos').select('id, template_id, url').eq('day', today).order('id'),
  ]);
  if (error || doneError) return <p className="notice">{t('Database error:')} {(error ?? doneError).message}</p>;

  // Tasks removed from the task list do not show any more
  const items = planRows
    .filter((p) => p.task_templates && !p.task_templates.archived_at)
    .map((p) => ({
      id: p.task_templates.id,
      title: p.task_templates.title,
      category: p.task_templates.category,
      description: p.task_templates.description,
      requirePhoto: p.task_templates.require_photo,
      requireName: Boolean(p.task_templates.require_name),
      sort_order: p.task_templates.sort_order,
      times: p.times,
      shift: p.shift === 'night' ? 'night' : 'day',
    }))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t("Today's tasks")}</h1>
          <p className="hint" style={{ margin: 0 }}>{prettyDay(today, lang)}</p>
        </div>
        <div className="actions">
          <Link href={`/tasks/plan?day=${today}`} target="_blank" rel="noopener" className="button primary">{t('Plan tasks')}</Link>
          <Link href="/tasks/history" className="button">{t('History')}</Link>
          <Link href="/tasks/report" className="button">{t('Report')}</Link>
          <Link href="/tasks/manage" target="_blank" rel="noopener" className="button">{t('Manage tasks')}</Link>
        </div>
      </div>

      {copiedFrom && items.length > 0 && (
        <p className="hint">
          {t("Today's tasks were copied from {day}. The manager can change them in Plan tasks.", { day: prettyDay(copiedFrom, lang) })}
        </p>
      )}

      {items.length === 0 ? (
        <div className="card">
          <p>{t('No tasks are planned for today.')}</p>
          <p className="hint">{t("Choose today's tasks from your task list. You can also copy the tasks of another day.")}</p>
          <Link href={`/tasks/plan?day=${today}`} target="_blank" rel="noopener" className="button primary">{t("Plan today's tasks")}</Link>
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