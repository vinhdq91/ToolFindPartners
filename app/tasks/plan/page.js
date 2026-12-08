import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { vnDay, prettyDay } from '../../../lib/tasks';
import { isDay, shiftDay } from '../../../lib/task-plan';
import { savePlan, copyPlan } from '../actions';
import { keyIsValid, withKey } from '../../../lib/manager';
import { ensureDayPlan } from '../../../lib/auto-plan';
import CodeGate from '../CodeGate';
import '../tasks.css';

export default async function PlanPage({ searchParams }) {
  await connection();
  const { day: dayParam, saved, copied, error: formError, wrong, expired, k } = await searchParams;
  const today = vnDay();
  const day = isDay(dayParam) ? dayParam : today;
  if (!keyIsValid(k)) {
    return (
      <CodeGate back={`/tasks/plan?day=${day}`} wrong={wrong === '1'} expired={expired === '1' || Boolean(k)} title="Plan tasks" />
    );
  }
  const supabase = db();
  // Today starts with the tasks of the last planned day (the same as Today's tasks page)
  const { copiedFrom } = day === today ? await ensureDayPlan(supabase, day) : { copiedFrom: null };

  const [{ data: templates, error }, { data: plan, error: planError }, { data: completions, error: doneError }] =
    await Promise.all([
      supabase.from('task_templates').select('id, title, description, require_photo, category, times_per_day, sort_order, archived_at').order('sort_order').order('id'),
      supabase.from('task_plan').select('template_id, times').eq('day', day),
      supabase.from('task_completions').select('template_id').eq('day', day),
    ]);
  const problem = error ?? planError ?? doneError;
  if (problem) return <p className="notice">Database error: {problem.message}</p>;

  const planned = new Map(plan.map((p) => [p.template_id, p.times]));
  const doneCount = new Map();
  for (const c of completions) doneCount.set(c.template_id, (doneCount.get(c.template_id) ?? 0) + 1);

  // Removed tasks only show when they are already planned for this day
  const visible = templates.filter((t) => !t.archived_at || planned.has(t.id));
  const categories = [...new Set(visible.map((t) => t.category))];

  const label = day === today ? 'Today' : day < today ? 'A past day' : 'A future day';

  return (
    <>
      <div className="page-head">
        <h1>Plan tasks</h1>
        <Link href={withKey('/tasks/manage', k)} className="button">Manage tasks</Link>
      </div>
      <p className="hint">Close this browser tab when you finish. Next time the code is asked again.</p>

      <div className="plan-day-nav">
        <Link href={withKey(`/tasks/plan?day=${shiftDay(day, -1)}`, k)} className="button">← Day before</Link>
        <Link href={withKey(`/tasks/plan?day=${today}`, k)} className="button">Today</Link>
        <Link href={withKey(`/tasks/plan?day=${shiftDay(day, 1)}`, k)} className="button">Day after →</Link>
        <form method="get">
          <input type="hidden" name="k" value={k} />
          <input type="date" name="day" defaultValue={day} required />
          <button type="submit">Go to this day</button>
        </form>
      </div>

      <div className="card">
        <h2>{prettyDay(day)} <span className="hint">· {label}</span></h2>
        {copiedFrom && !saved && (
          <p className="hint">These tasks were copied automatically from {prettyDay(copiedFrom)}. Change them and save if needed.</p>
        )}
        {day < today && <p className="hint">This day is in the past. Changes here also change the history.</p>}
        {saved && <p className="notice ok">Saved. {plan.length} task(s) are planned for this day.</p>}
        {copied !== undefined && (
          <p className="notice ok">
            {Number(copied) > 0 ? `Copied ${copied} task(s).` : 'Nothing new to copy: those tasks were already on this day.'}
          </p>
        )}
        {formError === 'empty' && <p className="notice">That day has no tasks to copy.</p>}
        {formError === 'from' && <p className="notice">Please choose a different day to copy from.</p>}

        <form action={copyPlan} className="plan-copy">
          <input type="hidden" name="day" value={day} />
          <input type="hidden" name="k" value={k} />
          <span>Copy the tasks of another day:</span>
          <input type="date" name="from" defaultValue={shiftDay(day, -1)} required />
          <button type="submit">Copy tasks</button>
        </form>
      </div>

      {visible.length === 0 ? (
        <div className="card">
          <p>Your task list is empty.</p>
          <Link href={withKey('/tasks/manage', k)} className="button">Add tasks in Manage tasks</Link>
        </div>
      ) : (
        <form action={savePlan}>
          <input type="hidden" name="day" value={day} />
          <input type="hidden" name="k" value={k} />
          {categories.map((cat) => (
            <div key={cat} className="card plan-group">
              <h2>{cat}</h2>
              {visible.filter((t) => t.category === cat).map((t) => (
                <div key={t.id} className="plan-row">
                  <label>
                    <input type="checkbox" name="include" value={t.id} defaultChecked={planned.has(t.id)} />
                    <span>
                      {t.title}
                      {t.archived_at && <span className="hint"> (removed from the task list)</span>}
                      {t.require_photo && <span className="badge replied" style={{ marginLeft: 8 }}>Photo required</span>}
                      {doneCount.get(t.id) > 0 && <span className="hint"> · {doneCount.get(t.id)} already done</span>}
                      {t.description && (
                        <span className="hint" style={{ display: 'block', whiteSpace: 'pre-line' }}>{t.description}</span>
                      )}
                    </span>
                  </label>
                  <span className="plan-times">
                    Times
                    <input
                      type="number"
                      name={`times_${t.id}`}
                      min={1}
                      max={20}
                      defaultValue={planned.get(t.id) ?? t.times_per_day}
                    />
                  </span>
                </div>
              ))}
            </div>
          ))}
          <div className="actions">
            <button type="submit" className="primary">Save tasks for this day</button>
            <span className="hint">Tick the tasks for this day. &quot;Times&quot; = how many boxes, for example 3 comments.</span>
          </div>
        </form>
      )}
    </>
  );
}