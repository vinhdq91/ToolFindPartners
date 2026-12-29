import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { vnDay, prettyDay, SHIFTS, SHIFT_LABELS } from '../../../lib/tasks';
import { isDay, shiftDay } from '../../../lib/task-plan';
import { savePlan, copyPlan } from '../actions';
import { keyIsValid, withKey } from '../../../lib/manager';
import { ensureDayPlan } from '../../../lib/auto-plan';
import CodeGate from '../CodeGate';
import '../tasks.css';
import { getLang } from '../../../lib/i18n-server';
import { makeT } from '../../../lib/i18n';

export default async function PlanPage({ searchParams }) {
  await connection();
  const lang = await getLang();
  const t = makeT(lang);
  const { day: dayParam, saved, copied, error: formError, wrong, expired, k } = await searchParams;
  const today = vnDay();
  const day = isDay(dayParam) ? dayParam : today;
  if (!keyIsValid(k)) {
    return (
      <CodeGate back={`/tasks/plan?day=${day}`} wrong={wrong === '1'} expired={expired === '1' || Boolean(k)} title={t('Plan tasks')} />
    );
  }
  const supabase = db();
  // Today starts with the tasks of the last planned day (the same as Today's tasks page)
  const { copiedFrom } = day === today ? await ensureDayPlan(supabase, day) : { copiedFrom: null };

  const [{ data: templates, error }, { data: plan, error: planError }, { data: completions, error: doneError }] =
    await Promise.all([
      // '*' so the page still works before schema-step21.sql adds "mandatory"
      supabase.from('task_templates').select('*').order('sort_order').order('id'),
      supabase.from('task_plan').select('*').eq('day', day),
      supabase.from('task_completions').select('template_id').eq('day', day),
    ]);
  const problem = error ?? planError ?? doneError;
  if (problem) return <p className="notice">{t('Database error:')} {problem.message}</p>;

  const planned = new Map(plan.map((p) => [p.template_id, p.times]));
  const plannedShift = new Map(plan.map((p) => [p.template_id, p.shift === 'night' ? 'night' : 'day']));
  const doneCount = new Map();
  for (const c of completions) doneCount.set(c.template_id, (doneCount.get(c.template_id) ?? 0) + 1);

  // Removed tasks only show when they are already planned for this day
  const visible = templates.filter((x) => !x.archived_at || planned.has(x.id));
  const categories = [...new Set(visible.map((x) => x.category))];

  const label = t(day === today ? 'Today' : day < today ? 'A past day' : 'A future day');

  return (
    <>
      <div className="page-head">
        <h1>Plan tasks</h1>
        <Link href={withKey('/tasks/manage', k)} className="button">{t('Manage tasks')}</Link>
      </div>
      <p className="hint">{t('Close this browser tab when you finish. Next time the code is asked again.')}</p>

      <div className="plan-day-nav">
        <Link href={withKey(`/tasks/plan?day=${shiftDay(day, -1)}`, k)} className="button">{t('← Day before')}</Link>
        <Link href={withKey(`/tasks/plan?day=${today}`, k)} className="button">{t('Today')}</Link>
        <Link href={withKey(`/tasks/plan?day=${shiftDay(day, 1)}`, k)} className="button">{t('Day after →')}</Link>
        <form method="get">
          <input type="hidden" name="k" value={k} />
          <input type="date" name="day" defaultValue={day} required />
          <button type="submit">{t('Go to this day')}</button>
        </form>
      </div>

      <div className="card">
        <h2>{prettyDay(day, lang)} <span className="hint">· {label}</span></h2>
        {copiedFrom && !saved && (
          <p className="hint">{t('These tasks were copied automatically from {day}. Change them and save if needed.', { day: prettyDay(copiedFrom, lang) })}</p>
        )}
        {day < today && <p className="hint">{t('This day is in the past. Changes here also change the history.')}</p>}
        {saved && <p className="notice ok">{t('Saved. {n} task(s) are planned for this day.', { n: plan.length })}</p>}
        {copied !== undefined && (
          <p className="notice ok">
            {Number(copied) > 0 ? t('Copied {n} task(s).', { n: copied }) : t('Nothing new to copy: those tasks were already on this day.')}
          </p>
        )}
        {formError === 'empty' && <p className="notice">{t('That day has no tasks to copy.')}</p>}
        {formError === 'from' && <p className="notice">{t('Please choose a different day to copy from.')}</p>}

        <form action={copyPlan} className="plan-copy">
          <input type="hidden" name="day" value={day} />
          <input type="hidden" name="k" value={k} />
          <span>{t('Copy the tasks of another day:')}</span>
          <input type="date" name="from" defaultValue={shiftDay(day, -1)} required />
          <button type="submit">{t('Copy tasks')}</button>
        </form>
      </div>

      {visible.length === 0 ? (
        <div className="card">
          <p>{t('Your task list is empty.')}</p>
          <Link href={withKey('/tasks/manage', k)} className="button">{t('Add tasks in Manage tasks')}</Link>
        </div>
      ) : (
        <form action={savePlan}>
          <input type="hidden" name="day" value={day} />
          <input type="hidden" name="k" value={k} />
          {categories.map((cat) => (
            <div key={cat} className="card plan-group">
              <h2>{cat}</h2>
              {visible.filter((x) => x.category === cat).map((x) => (
                <div key={x.id} className="plan-row">
                  <label>
                    {x.mandatory && !x.archived_at && day >= today ? (
                      <>
                        {/* a mandatory task is always on today's and future lists: the box can't be unticked */}
                        <input type="checkbox" checked disabled readOnly />
                        <input type="hidden" name="include" value={x.id} />
                      </>
                    ) : (
                      <input type="checkbox" name="include" value={x.id} defaultChecked={planned.has(x.id)} />
                    )}
                    <span>
                      {x.title}
                      {x.archived_at && <span className="hint"> {t('(removed from the task list)')}</span>}
                      {x.mandatory && <span className="badge mandatory" style={{ marginLeft: 8 }}>{t('Mandatory')}</span>}
                      {x.require_photo && <span className="badge replied" style={{ marginLeft: 8 }}>{t('Photo required')}</span>}
                      {doneCount.get(x.id) > 0 && <span className="hint"> · {t('{n} already done', { n: doneCount.get(x.id) })}</span>}
                      {x.description && (
                        <span className="hint" style={{ display: 'block', whiteSpace: 'pre-line' }}>{x.description}</span>
                      )}
                    </span>
                  </label>
                  <span className="plan-shift">
                    <select name={`shift_${x.id}`} defaultValue={plannedShift.get(x.id) ?? 'day'} aria-label={t('Shift')}>
                      {SHIFTS.map((s) => (
                        <option key={s} value={s}>{t(SHIFT_LABELS[s])}</option>
                      ))}
                    </select>
                  </span>
                  <span className="plan-times">
                    {t('Times')}
                    <input
                      type="number"
                      name={`times_${x.id}`}
                      min={1}
                      max={20}
                      defaultValue={planned.get(x.id) ?? 1}
                    />
                  </span>
                </div>
              ))}
            </div>
          ))}
          <div className="actions">
            <button type="submit" className="primary">{t('Save tasks for this day')}</button>
            <span className="hint">{t('Tick the tasks for this day. "Times" = how many boxes, for example 3 comments.')} {t('Choose Day shift or Night shift for each task.')}</span>
          </div>
        </form>
      )}
    </>
  );
}