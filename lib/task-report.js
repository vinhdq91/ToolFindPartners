// Turns the daily plans + completed boxes into report numbers. Pure function, easy to test.
import { lastDays, vnHour } from './tasks.js';

// templates: [{ id, title, category }]
// plan:      [{ day, template_id, times }]
// completions: [{ day, template_id, slot, done_at }]
export function computeReport(templates, plan, completions, dayCount, today) {
  const days = lastDays(dayCount, today);
  const inRange = new Set(days);
  const planRows = plan.filter((p) => inRange.has(p.day));

  // A done box only counts when that task was planned for that day
  const planned = new Map(planRows.map((p) => [`${p.day}:${p.template_id}`, p.times]));
  const done = completions.filter((c) => {
    const times = planned.get(`${c.day}:${c.template_id}`);
    return times !== undefined && c.slot <= times;
  });

  // Per day
  const daily = days.map((day) => {
    const expected = planRows.filter((p) => p.day === day).reduce((sum, p) => sum + p.times, 0);
    const count = done.filter((c) => c.day === day).length;
    return { day, expected, done: count, rate: expected ? count / expected : null };
  });

  // Per task: weakest first, so the team sees what to improve
  const info = new Map(templates.map((t) => [t.id, t]));
  const tasks = new Map();
  for (const p of planRows) {
    const t = info.get(p.template_id);
    if (!t) continue;
    const row = tasks.get(t.id) ?? { id: t.id, title: t.title, category: t.category, expected: 0, done: 0 };
    row.expected += p.times;
    tasks.set(t.id, row);
  }
  for (const c of done) {
    const row = tasks.get(c.template_id);
    if (row) row.done += 1;
  }
  const byTask = [...tasks.values()]
    .map((row) => ({ ...row, rate: row.expected ? row.done / row.expected : null }))
    .sort((a, b) => a.rate - b.rate || a.title.localeCompare(b.title));

  // Per hour of the day (Vietnam time)
  const byHour = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  for (const c of done) byHour[vnHour(c.done_at)].count += 1;

  const planned_days = daily.filter((d) => d.expected > 0);
  const totalExpected = daily.reduce((sum, d) => sum + d.expected, 0);
  const totalDone = daily.reduce((sum, d) => sum + d.done, 0);

  return {
    days,
    daily,
    byTask,
    byHour,
    totals: {
      done: totalDone,
      expected: totalExpected,
      rate: totalExpected ? totalDone / totalExpected : null,
      plannedDays: planned_days.length,
      fullDays: planned_days.filter((d) => d.done >= d.expected).length,
      today: daily[daily.length - 1],
    },
  };
}