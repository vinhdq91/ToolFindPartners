// Helpers for planning tasks per day.

// Is this text a real date like "2026-12-02"?
export function isDay(value) {
  const text = String(value ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text + 'T12:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

// shiftDay("2026-12-02", 1) -> "2026-12-03"
export function shiftDay(day, amount) {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

// A number of times between 1 and 20
export function clampTimes(value) {
  return Math.min(20, Math.max(1, Math.round(Number(value)) || 1));
}

// Supabase gives at most 1000 rows per request, so read page by page.
// makeQuery must return a new, ordered query each time.
export async function fetchAll(makeQuery, pageSize = 1000) {
  const rows = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await makeQuery().range(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    rows.push(...data);
    if (data.length < pageSize) break;
  }
  return rows;
}

// One row for each planned day: how many tasks, how many boxes, how many are done. Newest day first.
// Done boxes only count when the task was planned for that day.
export function summarizeDays(plan, completions) {
  const times = new Map(plan.map((p) => [`${p.day}:${p.template_id}`, p.times]));
  const days = new Map();
  for (const p of plan) {
    const row = days.get(p.day) ?? { day: p.day, tasks: 0, expected: 0, done: 0 };
    row.tasks += 1;
    row.expected += p.times;
    days.set(p.day, row);
  }
  for (const c of completions) {
    const planned = times.get(`${c.day}:${c.template_id}`);
    if (planned !== undefined && c.slot <= planned) days.get(c.day).done += 1;
  }
  return [...days.values()].sort((a, b) => (a.day < b.day ? 1 : -1));
}