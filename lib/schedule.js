// Weekly schedule: shared by the server and the browser.
export const SCHEDULE_BUCKET = 'schedule-images';
export const MAX_SCHEDULE_MB = 20;
export const SCHEDULE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

const asDate = (day) => new Date(day + 'T00:00:00Z');
const iso = (d) => d.toISOString().slice(0, 10);

// Any day -> the Monday of its week ("2026-12-24" -> "2026-12-21")
export function mondayOf(day) {
  const d = asDate(day);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return iso(d);
}

// Today in Vietnam, as "YYYY-MM-DD"
export const todayVN = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

// "21/12 – 27/12/2026"
export function weekLabel(monday) {
  const start = asDate(monday);
  const end = asDate(monday);
  end.setUTCDate(end.getUTCDate() + 6);
  const dm = (d) => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  return `${dm(start)} – ${dm(end)}/${end.getUTCFullYear()}`;
}
