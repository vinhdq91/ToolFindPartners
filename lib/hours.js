// Working hours ("Tính giờ làm"), worked out from the 2 daily check-in tasks:
// "Điểm danh giờ đến" (arrive) and "Điểm danh giờ về" (leave).
//
// Rules for now (fixed pay per shift, no overtime pay):
// - A shift counts when the staff was there for at least half of it.
// - Each counted shift gives a FIXED official time: morning 4h, afternoon 5h, night 4h.
//   Coming late or leaving early is shown, but does not reduce official time.
// - Extra time = time before the first counted shift starts + time after the last one ends.
// - A forgotten check = a day with an arrive check but no leave check, or the other way round.
//   Up to 3 a month is OK; from the 4th the staff is over the limit.
import { TIME_ZONE } from './tasks';

export const SHIFTS = [
  { key: 'morning', label: 'Morning', start: 8 * 60 + 30, end: 12 * 60 + 30, paid: 4 * 60 },
  { key: 'afternoon', label: 'Afternoon', start: 12 * 60 + 30, end: 17 * 60 + 30, paid: 5 * 60 },
  { key: 'night', label: 'Night', start: 17 * 60, end: 21 * 60, paid: 4 * 60 },
];

export const FORGOT_LIMIT = 3;

// Find the 2 check-in tasks by their names (accents and capitals don't matter)
function plain(text) {
  return String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
}
export function findCheckTasks(templates) {
  // the most exact words are tried first; a task still in use wins over a removed one
  const find = (words) => {
    for (const w of words) {
      const matches = templates.filter((t) => plain(t.title).includes(w));
      if (matches.length) return matches.find((t) => !t.archived_at) ?? matches[0];
    }
    return null;
  };
  return {
    arrive: find(['diem danh gio den', 'gio den', 'check in', 'check-in', 'arrive']),
    leave: find(['diem danh gio ve', 'gio ve', 'check out', 'check-out', 'leave work']),
  };
}

// Minutes after midnight, Vietnam time
export function vnMinutes(date) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(date));
  const get = (type) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return (get('hour') % 24) * 60 + get('minute');
}

export function clock(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

// 510 -> "8h30", 480 -> "8h", 0 -> "0h"
export function hm(minutes) {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}h${String(rest).padStart(2, '0')}` : `${h}h`;
}

// One day for one person: arrive and leave in minutes after midnight
export function workDay(arrive, leave) {
  if (leave <= arrive) return { shifts: [], official: 0, extra: 0, late: 0, early: 0, odd: true };
  const shifts = SHIFTS.filter((s) => {
    const overlap = Math.min(leave, s.end) - Math.max(arrive, s.start);
    return overlap >= (s.end - s.start) / 2;
  });
  if (shifts.length === 0) return { shifts: [], official: 0, extra: leave - arrive, late: 0, early: 0 };
  const start = shifts[0].start;
  const end = shifts[shifts.length - 1].end;
  return {
    shifts: shifts.map((s) => s.key),
    official: shifts.reduce((sum, s) => sum + s.paid, 0),
    extra: Math.max(0, start - arrive) + Math.max(0, leave - end),
    late: Math.max(0, arrive - start),
    early: Math.max(0, end - leave),
  };
}

// The staff's own check-ins, grouped: Map(name -> Map(day -> { arrive, leave })) in minutes.
// If someone ticked twice on a day, the earliest arrive and the latest leave are kept.
export function collectChecks(completions, { arriveId, leaveId }) {
  const byPerson = new Map();
  for (const c of completions) {
    const name = String(c.done_by ?? '').trim();
    if (!name) continue;
    if (!byPerson.has(name)) byPerson.set(name, new Map());
    const days = byPerson.get(name);
    if (!days.has(c.day)) days.set(c.day, { arrive: null, leave: null });
    const d = days.get(c.day);
    const at = vnMinutes(c.done_at);
    if (c.template_id === arriveId) d.arrive = d.arrive === null ? at : Math.min(d.arrive, at);
    if (c.template_id === leaveId) d.leave = d.leave === null ? at : Math.max(d.leave, at);
  }
  return byPerson;
}

// completions: [{ day, template_id, done_at, done_by }] for the 2 tasks in one month
// fixes: manager corrections [{ staff, day, arrive_min, leave_min, reason }] (empty time = keep the staff's own)
// startDay: the first day both tasks existed. Earlier days are left out unless the manager fixed them,
//   because a missing leave check there only means the task was not made yet.
// leaves: approved leave requests [{ staff, day, shifts }]. They are only shown (and checked against the
//   shifts worked); they never change the hours.
// Returns one row per person, sorted by name, each with its days (newest first).
export function summarizeHours(completions, { arriveId, leaveId, today, names = [], startDay = '', fixes = [], leaves = [] }) {
  const checks = collectChecks(completions, { arriveId, leaveId });
  const fixOf = new Map(fixes.map((f) => [`${f.staff}|${f.day}`, f]));
  const byPerson = new Map(names.map((n) => [n, new Map()]));
  const person = (name) => {
    if (!byPerson.has(name)) byPerson.set(name, new Map());
    return byPerson.get(name);
  };
  for (const [name, days] of checks) {
    for (const [day, d] of days) {
      if (day >= startDay || fixOf.has(`${name}|${day}`)) person(name).set(day, { ...d });
    }
  }
  for (const f of fixes) {
    const days = person(f.staff);
    if (!days.has(f.day)) days.set(f.day, { arrive: null, leave: null });
  }
  // approved leave shifts per person and day (several requests on one day are joined)
  const leaveOf = new Map();
  for (const l of leaves) {
    const key = `${l.staff}|${l.day}`;
    leaveOf.set(key, [...new Set([...(leaveOf.get(key) ?? []), ...l.shifts])]);
    const days = person(l.staff);
    if (!days.has(l.day)) {
      // a day with leave but no check-in, so it still shows in the list
      const own = l.day >= startDay ? checks.get(l.staff)?.get(l.day) : null;
      days.set(l.day, own ? { ...own } : { arrive: null, leave: null });
    }
  }
  const order = SHIFTS.map((s) => s.key);

  const rows = [...byPerson.entries()].map(([name, days]) => {
    let official = 0, extra = 0, forgot = 0, worked = 0, late = 0, early = 0, leaveShifts = 0, clashes = 0;
    const list = [...days.entries()]
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([day, own]) => {
        const fix = fixOf.get(`${name}|${day}`);
        const onLeave = order.filter((k) => (leaveOf.get(`${name}|${day}`) ?? []).includes(k));
        leaveShifts += onLeave.length;
        const arrive = fix?.arrive_min ?? own.arrive;
        const leave = fix?.leave_min ?? own.leave;
        const edit = fix
          ? {
              fixed: true,
              reason: fix.reason || '',
              ownArrive: own.arrive,
              ownLeave: own.leave,
              arriveFixed: fix.arrive_min !== null && fix.arrive_min !== undefined && fix.arrive_min !== own.arrive,
              leaveFixed: fix.leave_min !== null && fix.leave_min !== undefined && fix.leave_min !== own.leave,
            }
          : {};
        if (arrive !== null && leave !== null) {
          const w = workDay(arrive, leave);
          official += w.official;
          extra += w.extra;
          if (w.official > 0) worked += 1;
          if (w.late) late += 1;
          if (w.early) early += 1;
          // shifts that were both on approved leave and worked: shown as a warning for the manager
          const clash = w.shifts.filter((s) => onLeave.includes(s));
          if (clash.length) clashes += 1;
          // a check the manager filled in does not count as forgotten
          return { day, arrive, leave, ...w, ...edit, onLeave, clash };
        }
        if (arrive === null && leave === null) {
          // only approved leave that day, no check-in: nothing is missing
          return { day, arrive, leave, shifts: [], official: 0, extra: 0, late: 0, early: 0, ...edit, onLeave, clash: [] };
        }
        // today the leave check may simply not have happened yet
        const working = day === today && arrive !== null && leave === null;
        if (!working) forgot += 1;
        return { day, arrive, leave, shifts: [], official: 0, extra: 0, late: 0, early: 0, missing: arrive === null ? 'arrive' : 'leave', working, ...edit, onLeave, clash: [] };
      });
    return { name, official, extra, forgot, worked, late, early, leaveShifts, clashes, over: forgot > FORGOT_LIMIT, days: list };
  });
  return rows.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

// The days of a month up to today (all days for a past month), newest first
export function daysOfMonth(month, today) {
  const [from, to] = monthRange(month);
  const last = to < today ? to : today;
  const out = [];
  for (let d = new Date(from + 'T12:00:00Z'); d.toISOString().slice(0, 10) <= last; d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out.reverse();
}

// "08:30" -> 510, "" -> null, bad text -> undefined
export function parseClock(text) {
  const v = String(text ?? '').trim();
  if (!v) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(v);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return undefined;
  return Number(m[1]) * 60 + Number(m[2]);
}

// "2026-12" for a day like "2026-12-25"
export function monthOf(day) {
  return day.slice(0, 7);
}

// First and last day of a month, e.g. "2026-12" -> ["2026-12-01", "2026-12-31"]
export function monthRange(month) {
  const [y, m] = month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [`${month}-01`, `${month}-${String(last).padStart(2, '0')}`];
}

// The last `count` months, newest first: ["2026-12", "2026-11", ...]
export function lastMonths(count, today) {
  const [y, m] = today.split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    return d.toISOString().slice(0, 7);
  });
}
