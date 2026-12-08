import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { vnDay, prettyDay, lastDays } from '../../../lib/tasks';
import { fetchAll, summarizeDays } from '../../../lib/task-plan';
import '../tasks.css';

const RANGES = [30, 90, 365];

export default async function HistoryPage({ searchParams }) {
  await connection();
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
    return <p className="notice">Database error: {err.message}</p>;
  }

  return (
    <>
      <p><Link href="/tasks">← Back to today&apos;s tasks</Link></p>
      <div className="page-head">
        <h1>History</h1>
        <div className="filters" style={{ margin: 0 }}>
          {RANGES.map((n) => (
            <Link key={n} href={`/tasks/history?days=${n}`} className={`button ${n === range ? 'primary' : ''}`}>
              {n === 365 ? '1 year' : `${n} days`}
            </Link>
          ))}
        </div>
      </div>
      <p className="hint">Days that had planned tasks, newest first. Days without a plan are not listed.</p>

      {rows.length === 0 ? (
        <div className="card">No planned days in this period.</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Day</th>
              <th>Tasks</th>
              <th>Done</th>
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
                    <Link href={`/tasks/history/${r.day}`}>{prettyDay(r.day)}</Link>
                    {r.day === today && <span className="badge contacted"> Today</span>}
                    {r.day > today && <span className="badge"> Planned</span>}
                  </td>
                  <td>{r.tasks}</td>
                  <td>
                    {r.day > today ? <span className="muted">Not yet</span> : (
                      <>
                        <strong>{r.done} of {r.expected}</strong> <span className="hint">({percent}%)</span>
                        <div className="day-bar"><span style={{ width: `${percent}%` }} /></div>
                      </>
                    )}
                  </td>
                  <td><Link href={`/tasks/history/${r.day}`} className="button">Details</Link></td>
                  <td><Link href={`/tasks/plan?day=${r.day}`} target="_blank" rel="noopener" className="button">Edit plan</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}