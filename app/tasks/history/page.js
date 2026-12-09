import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { vnDay, prettyDay, lastDays } from '../../../lib/tasks';
import { fetchAll, summarizeDays } from '../../../lib/task-plan';
import '../tasks.css';
import { getLang } from '../../../lib/i18n-server';
import { makeT } from '../../../lib/i18n';

const RANGES = [30, 90, 365];

export default async function HistoryPage({ searchParams }) {
  await connection();
  const lang = await getLang();
  const tr = makeT(lang);
  const { days: daysParam } = await searchParams;
  const range = RANGES.includes(Number(daysParam)) ? Number(daysParam) : 30;
  const today = vnDay();
  const from = lastDays(range, today)[0];

  let rows;
  try {
    const supabase = db();
    const [plan, completions] = await Promise.all([
      fetchAll(() => supabase.from('task_plan').select('day, template_id, times').gte('day', from).order('day').order('template_id')),
      fetchAll(() => supabase.from('task_completions').select('id, day, template_id, slot').gte('day', from).order('id')),
    ]);
    rows = summarizeDays(plan, completions);
  } catch (err) {
    return <p className="notice">{tr('Database error:')} {err.message}</p>;
  }

  return (
    <>
      <p><Link href="/tasks">{tr("← Back to today's tasks")}</Link></p>
      <div className="page-head">
        <h1>{tr('History')}</h1>
        <div className="filters" style={{ margin: 0 }}>
          {RANGES.map((n) => (
            <Link key={n} href={`/tasks/history?days=${n}`} className={`button ${n === range ? 'primary' : ''}`}>
              {n === 365 ? tr('1 year') : tr('{n} days', { n })}
            </Link>
          ))}
        </div>
      </div>
      <p className="hint">{tr('Days that had planned tasks, newest first. Days without a plan are not listed.')}</p>

      {rows.length === 0 ? (
        <div className="card">{tr('No planned days in this period.')}</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{tr('Day')}</th>
              <th>{tr('Tasks')}</th>
              <th>{tr('Done')}</th>
              <th></th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const percent = r.expected ? Math.round((r.done / r.expected) * 100) : 0;
              return (
                <tr key={r.day}>
                  <td>
                    <Link href={`/tasks/history/${r.day}`}>{prettyDay(r.day, lang)}</Link>
                    {r.day === today && <span className="badge contacted"> {tr('Today')}</span>}
                    {r.day > today && <span className="badge"> {tr('Planned')}</span>}
                  </td>
                  <td>{r.tasks}</td>
                  <td>
                    {r.day > today ? <span className="muted">{tr('Not yet')}</span> : (
                      <>
                        <strong>{tr('{done} of {total}', { done: r.done, total: r.expected })}</strong> <span className="hint">({percent}%)</span>
                        <div className="day-bar"><span style={{ width: `${percent}%` }} /></div>
                      </>
                    )}
                  </td>
                  <td><Link href={`/tasks/history/${r.day}`} className="button">{tr('Details')}</Link></td>
                  <td><Link href={`/tasks/plan?day=${r.day}`} target="_blank" rel="noopener" className="button">{tr('Edit plan')}</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}