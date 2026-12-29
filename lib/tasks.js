import { dateLocale } from './i18n';

// Helpers for daily team tasks. All dates use Vietnam time, so a new day starts at midnight in Hoi An.

export const TIME_ZONE = 'Asia/Ho_Chi_Minh';

// The two shifts of a day. The value is saved in task_plan.shift.
export const SHIFTS = ['day', 'night'];
export const SHIFT_LABELS = { day: 'Day shift', night: 'Night shift' };
export const cleanShift = (value) => (value === 'night' ? 'night' : 'day');

// "2026-12-02" for a date in Vietnam time
export function vnDay(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(date));
}

// Hour 0-23 in Vietnam time
export function vnHour(date) {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', hour12: false }).format(new Date(date))) % 24;
}

export function vnTime(date) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' }).format(new Date(date));
}

export function prettyDay(day, lang = 'en') {
  return new Date(day + 'T12:00:00Z').toLocaleDateString(dateLocale(lang), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}

export function shortDay(day, lang = 'en') {
  return new Date(day + 'T12:00:00Z').toLocaleDateString(dateLocale(lang), { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

// List of days from (today - count + 1) to today, oldest first
export function lastDays(count, today = vnDay()) {
  const end = new Date(today + 'T12:00:00Z');
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - (count - 1 - i));
    return d.toISOString().slice(0, 10);
  });
}

// Was this task on the list on this day? (created before the day ended, not removed before it started)
export function taskActiveOn(template, day) {
  const created = vnDay(template.created_at);
  const archived = template.archived_at ? vnDay(template.archived_at) : null;
  return created <= day && (!archived || archived > day);
}