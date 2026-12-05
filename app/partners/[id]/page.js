import Link from 'next/link';
import { db } from '../../../lib/supabase';
import { vnDay, shortDay, lastDays } from '../../../lib/tasks';
import { fetchAll } from '../../../lib/task-plan';
import { computeReport } from '../../../lib/task-report';
import { ColumnChart, BarList, StatTile, pct } from '../../../components/Charts';

const RANGES = [7, 14, 30, 90];

function DataTable({ head, rows }) {
  return (
    <details className="chart-table">
      <summary className="hint">Show as table</summary>
      <table>
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </details>
  );
}

export default async function TaskReport({ searchParams }) {
  const { days: daysParam } = await searchParams;
  const dayCount = RANGES.includes(Number(daysParam)) ? Number(daysParam) : 7;
  const today = vnDay();
  const from = lastDays(dayCount, today)[0];

  let templates, plan, completions;
  try {
    const supabase = db();
    const { data, error } = await supabase.from('task_templates').select('id, title, category');
    if (error) throw new Error(error.message);
    templates = data;
    [plan, completions] = await Promise.all([
      fetchAll(() => supabase.from('task_plan').select('day, template_id, times').gte('day', from).lte('day', today).order('day').order('template_id')),
      fetchAll(() => supabase.from('task_completions').select('id, day, template_id, slot, done_at').gte('day', from).lte('day', today).order('id')),
    ]);
  } catch (err) {
    return <p className="notice">Database error: {err.message}</p>;
  }

  const r = computeReport(templates, plan, completions, dayCount, today);
  const t = r.totals;
  const hours = r.byHour.filter((h) => h.hour >= 6 && h.hour <= 22);
  const labelEvery = dayCount <= 14 ? 1 : dayCount <= 30 ? 5 : 15;

  return (
    <>
      <p><Link href="/tasks">← Back to today&apos;s tasks</Link></p>
      <div className="page-head">
        <h1>Task report</h1>
        <div className="filters" style={{ margin: 0 }}>
          {RANGES.map((n) => (
            <Link key={n} href={`/tasks/report?days=${n}`} className={`button ${n === dayCount ? 'primary' : ''}`}>
              {n} days
            </Link>
          ))}
        </div>
      </div>
      <p className="hint">The report only counts the tasks you planned for each day. Days without a plan are skipped.</p>

      <div className="stats">
        <StatTile value={pct(t.today?.rate)} label="Done today" sub={`${t.today?.done ?? 0} of ${t.today?.expected ?? 0}`} />
        <StatTile value={pct(t.rate)} label={`Average, last ${dayCount} days`} sub={`${t.done} of ${t.expected} tasks`} />
        <StatTile value={t.fullDays} label="Days with everything done" sub={`out of ${t.plannedDays} planned days`} />
        <StatTile value={t.done} label="Tasks done" sub={`in the last ${dayCount} days`} />
      </div>

      <div className="card">
        <h2>How much of the plan was done each day</h2>
        <ColumnChart
          ariaLabel="Daily completion rate"
          max={1}
          format={(v) => `${Math.round(v * 100)}%`}
          labelEvery={labelEvery}
          items={r.daily.map((d) => ({
            key: d.day,
            label: shortDay(d.day),
            value: d.rate === null ? null : Math.min(1, d.rate),
            tip: d.expected ? `${shortDay(d.day)}: ${d.done} of ${d.expected} done (${pct(d.rate)})` : `${shortDay(d.day)}: no tasks planned`,
          }))}
        />
        <DataTable head={['Day', 'Done', 'Planned', 'Rate']} rows={r.daily.map((d) => [shortDay(d.day), d.done, d.expected, pct(d.rate)])} />
      </div>

      <div className="card">
        <h2>Weakest tasks first</h2>
        <p className="hint">Tasks often left undone are at the top: these are the ones to improve.</p>
        {r.byTask.length === 0 ? <p className="muted">No data yet.</p> : (
          <BarList
            ariaLabel="Completion rate per task"
            max={1}
            items={r.byTask.map((x) => ({
              key: x.id,
              label: x.title,
              value: x.rate,
              text: pct(x.rate),
              tip: `${x.title}: ${x.done} of ${x.expected} done`,
            }))}
          />
        )}
        <DataTable head={['Task', 'Group', 'Done', 'Planned', 'Rate']} rows={r.byTask.map((x) => [x.title, x.category, x.done, x.expected, pct(x.rate)])} />
      </div>

      <div className="card">
        <h2>When tasks get done (hour of the day)</h2>
        <p className="hint">Shows the team&apos;s working rhythm. Many tasks late in the day can mean they are being left until the end.</p>
        <ColumnChart
          ariaLabel="Tasks done per hour of the day"
          height={140}
          labelEvery={2}
          items={hours.map((h) => ({
            key: h.hour,
            label: `${h.hour}h`,
            value: h.count,
            tip: `${h.hour}:00–${h.hour}:59: ${h.count} tasks`,
          }))}
        />
        <DataTable head={['Hour', 'Tasks done']} rows={hours.map((h) => [`${h.hour}:00`, h.count])} />
      </div>
    </>
  );
}