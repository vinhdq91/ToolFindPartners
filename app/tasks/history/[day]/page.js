import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { db } from '../../../../lib/supabase';
import { vnDay, prettyDay, vnTime, SHIFTS, SHIFT_LABELS } from '../../../../lib/tasks';
import { isDay, shiftDay } from '../../../../lib/task-plan';
import PhotoGallery from '../../../../components/PhotoGallery';
import '../../tasks.css';
import { getLang } from '../../../../lib/i18n-server';
import { makeT } from '../../../../lib/i18n';

export default async function DayDetailsPage({ params }) {
  await connection();
  const lang = await getLang();
  const tr = makeT(lang);
  const { day } = await params;
  if (!isDay(day)) notFound();
  const today = vnDay();
  const supabase = db();

  const [{ data: planRows, error }, { data: completions, error: doneError }, { data: photoRows }] = await Promise.all([
    supabase.from('task_plan').select('times, shift, task_templates(id, title, category, sort_order, archived_at)').eq('day', day),
    supabase.from('task_completions').select('template_id, slot, done_at, done_by').eq('day', day),
    // If the photo table is not made yet, the page still works without photos
    supabase.from('task_photos').select('template_id, url').eq('day', day).order('id'),
  ]);
  if (error || doneError) return <p className="notice">{tr('Database error:')} {(error ?? doneError).message}</p>;

  const items = planRows
    .filter((p) => p.task_templates)
    .map((p) => ({ ...p.task_templates, times: p.times, shift: p.shift === 'night' ? 'night' : 'day' }))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  const doneMap = new Map(completions.map((c) => [`${c.template_id}:${c.slot}`, c]));

  const photosByTask = new Map();
  for (const p of photoRows ?? []) photosByTask.set(p.template_id, [...(photosByTask.get(p.template_id) ?? []), p.url]);

  const total = items.reduce((sum, t) => sum + t.times, 0);
  const done = items.reduce(
    (sum, t) => sum + Array.from({ length: t.times }, (_, i) => doneMap.has(`${t.id}:${i + 1}`)).filter(Boolean).length,
    0
  );
  const percent = total ? Math.round((done / total) * 100) : 0;

  return (
    <>
      <p><Link href="/tasks/history">{tr('← Back to history')}</Link></p>
      <div className="page-head">
        <div>
          <h1>{prettyDay(day, lang)}</h1>
          <p className="hint" style={{ margin: 0 }}>
            {day > today ? tr('Planned for the future') : tr('{done} of {total} tasks done ({percent}%)', { done, total, percent })}
          </p>
        </div>
        <div className="actions">
          <Link href={`/tasks/history/${shiftDay(day, -1)}`} className="button">{tr('← Day before')}</Link>
          <Link href={`/tasks/history/${shiftDay(day, 1)}`} className="button">{tr('Day after →')}</Link>
          <Link href={`/tasks/plan?day=${day}`} target="_blank" rel="noopener" className="button primary">{tr('Edit plan')}</Link>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="card">
          <p>{tr('No tasks were planned for this day.')}</p>
          <Link href={`/tasks/plan?day=${day}`} target="_blank" rel="noopener" className="button">{tr('Plan this day')}</Link>
        </div>
      ) : (
        SHIFTS.map((shift) => {
          const shiftItems = items.filter((t) => t.shift === shift);
          if (!shiftItems.length) return null;
          const categories = [...new Set(shiftItems.map((t) => t.category))];
          return (
            <section key={shift} className={`shift-block shift-${shift}`}>
              <div className="shift-head">
                <h2>{shift === 'day' ? '☀️' : '🌙'} {tr(SHIFT_LABELS[shift])}</h2>
              </div>
              {categories.map((cat) => (
          <div key={cat} className="card task-group">
            <h3>{cat}</h3>
            {shiftItems.filter((t) => t.category === cat).map((t) => (
              <div key={t.id} className="task-row">
                <div className="task-title">
                  {t.title}
                  {t.times > 1 && <span className="hint"> · {tr('{n} times', { n: t.times })}</span>}
                  {t.archived_at && <span className="hint"> {tr('(removed from the task list)')}</span>}
                </div>
                <div className="task-slots">
                  {Array.from({ length: t.times }, (_, i) => {
                    const c = doneMap.get(`${t.id}:${i + 1}`);
                    return (
                      <span key={i} className={`slot-pill ${c ? 'is-done' : ''}`}>
                        {c ? `✓ ${c.done_by || tr('Done')} · ${vnTime(c.done_at)}` : day > today ? tr('Planned') : tr('Not done')}
                      </span>
                    );
                  })}
                </div>
                {(photosByTask.get(t.id)?.length ?? 0) > 0 && (
                  <div className="photo-section">
                    <PhotoGallery images={photosByTask.get(t.id)} />
                  </div>
                )}
              </div>
            ))}
          </div>
              ))}
            </section>
          );
        })
      )}
    </>
  );
}