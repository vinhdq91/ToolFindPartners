import Link from 'next/link';
import { db } from '../../../lib/supabase';
import { vnDay, shortDay, lastDays } from '../../../lib/tasks';
import { fetchAll } from '../../../lib/task-plan';
import { computeReport } from '../../../lib/task-report';
import { ColumnChart, BarList, StatTile, pct } from '../../../components/Charts';
import { getLang } from '../../../lib/i18n-server';
import { makeT } from '../../../lib/i18n';

const RANGES = [7, 14, 30, 90];

function DataTable({ head, rows, tr }) {
  return (
    <details className="chart-table">
      <summary className="hint">{tr('Show as table')}</summary>
      <table>
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </details>
  );
}

export default async function TaskReport({ searchParams }) {
  const lang = await getLang();
  const tr = makeT(lang);
  const sd = (day) => shortDay(day, lang);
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
    return <p className="notice">{tr('Database error:')} {err.message}</p>;
  }

  const r = computeReport(templates, plan, completions, dayCount, today);
  const t = r.totals;
  const hours = r.byHour.filter((h) => h.hour >= 6 && h.hour <= 22);
  const labelEvery = dayCount <= 14 ? 1 : dayCount <= 30 ? 5 : 15;

  return (
    <>
      <p><Link href="/tasks">{tr("← Back to today's tasks")}</Link></p>
      <div className="page-head">
        <h1>{tr('Task report')}</h1>
        <div className="filters" style={{ margin: 0 }}>
          {RANGES.map((n) => (
            <Link key={n} href={`/tasks/report?days=${n}`} className={`button ${n === dayCount ? 'primary' : ''}`}>
              {tr('{n} days', { n })}
            </Link>
          ))}
        </div>
      </div>
      <p className="hint">{tr('The report only counts the tasks you planned for each day. Days without a plan are skipped.')}</p>

      <div className="stats">
        <StatTile value={pct(t.today?.rate)} label={tr('Done today')} sub={tr('{done} of {total}', { done: t.today?.done ?? 0, total: t.today?.expected ?? 0 })} />
        <StatTile value={pct(t.rate)} label={tr('Average, last {n} days', { n: dayCount })} sub={tr('{done} of {total} tasks', { done: t.done, total: t.expected })} />
        <StatTile value={t.fullDays} label={tr('Days with everything done')} sub={tr('out of {n} planned days', { n: t.plannedDays })} />
        <StatTile value={t.done} label={tr('Tasks done')} sub={tr('in the last {n} days', { n: dayCount })} />
      </div>

      <div className="card">
        <h2>{tr('How much of the plan was done each day')}</h2>
        <ColumnChart
          ariaLabel={tr('Daily completion rate')}
          max={1}
          format={(v) => `${Math.round(v * 100)}%`}
          labelEvery={labelEvery}
          items={r.daily.map((d) => ({
            key: d.day,
            label: sd(d.day),
            value: d.rate === null ? null : Math.min(1, d.rate),
            tip: d.expected ? `${sd(d.day)}: ${tr('{done} of {total} done', { done: d.done, total: d.expected })} (${pct(d.rate)})` : `${sd(d.day)}: ${tr('no tasks planned')}`,
          }))}
        />
        <DataTable tr={tr} head={[tr('Day'), tr('Done'), tr('Planned'), tr('Rate')]} rows={r.daily.map((d) => [sd(d.day), d.done, d.expected, pct(d.rate)])} />
      </div>

      <div className="card">
        <h2>{tr('Weakest tasks first')}</h2>
        <p className="hint">{tr('Tasks often left undone are at the top: these are the ones to improve.')}</p>
        {r.byTask.length === 0 ? <p className="muted">{tr('No data yet.')}</p> : (
          <BarList
            ariaLabel={tr('Completion rate per task')}
            max={1}
            items={r.byTask.map((x) => ({
              key: x.id,
              label: x.title,
              value: x.rate,
              text: pct(x.rate),
              tip: `${x.title}: ${tr('{done} of {total} done', { done: x.done, total: x.expected })}`,
            }))}
          />
        )}
        <DataTable tr={tr} head={[tr('Task'), tr('Group'), tr('Done'), tr('Planned'), tr('Rate')]} rows={r.byTask.map((x) => [x.title, x.category, x.done, x.expected, pct(x.rate)])} />
      </div>

      <div className="card">
        <h2>{tr('When tasks get done (hour of the day)')}</h2>
        <p className="hint">{tr("Shows the team's working rhythm. Many tasks late in the day can mean they are being left until the end.")}</p>
        <ColumnChart
          ariaLabel={tr('Tasks done per hour of the day')}
          height={140}
          labelEvery={2}
          items={hours.map((h) => ({
            key: h.hour,
            label: `${h.hour}h`,
            value: h.count,
            tip: `${h.hour}:00–${h.hour}:59: ${tr('{n} tasks', { n: h.count })}`,
          }))}
        />
        <DataTable tr={tr} head={[tr('Hour'), tr('Tasks done')]} rows={hours.map((h) => [`${h.hour}:00`, h.count])} />
      </div>
    </>
  );
}