// Campaigns: types, statuses and small helpers.
// Labels stay in English here; pages show them with t(label). Helpers take the staff language.
import { makeT, dateLocale } from './i18n';

export const CAMPAIGN_KINDS = {
  sale: 'Sale / discount',
  challenge: 'Challenge',
  event: 'Event',
  other: 'Other',
};

export const CAMPAIGN_STATUSES = {
  draft: 'Draft',
  active: 'Active',
  ended: 'Ended',
};

// Badge colors that already exist in globals.css
export const STATUS_BADGE = { draft: '', active: 'partner', ended: 'not_interested' };

const DAY = 86400000;
const asDate = (day) => new Date(day + 'T12:00:00Z');
const fmt = (day, lang) =>
  asDate(day).toLocaleDateString(dateLocale(lang), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// "2 Dec 2026 – 25 Dec 2026 · 24 days"
export function durationText(start, end, lang = 'en') {
  const t = makeT(lang);
  if (!start && !end) return t('No dates yet');
  if (start && !end) return t('From {day}', { day: fmt(start, lang) });
  if (!start && end) return t('Until {day}', { day: fmt(end, lang) });
  const days = Math.round((asDate(end) - asDate(start)) / DAY) + 1;
  return `${fmt(start, lang)} – ${fmt(end, lang)} · ${t(days === 1 ? '{n} day' : '{n} days', { n: days })}`;
}

// For active campaigns: "5 days left", "Last day today"
export function daysLeftText(campaign, today, lang = 'en') {
  const t = makeT(lang);
  if (campaign.status !== 'active' || !campaign.end_date || campaign.end_date < today) return null;
  const left = Math.round((asDate(campaign.end_date) - asDate(today)) / DAY);
  if (left === 0) return t('Last day today');
  return t(left === 1 ? '{n} day left' : '{n} days left', { n: left });
}

// A warning when the status does not match the dates (or null)
export function dateWarning(campaign, today, lang = 'en') {
  const t = makeT(lang);
  if (campaign.status === 'active' && campaign.end_date && campaign.end_date < today) {
    return t('The end date has passed. Change the status to Ended?');
  }
  if (campaign.status === 'active' && campaign.start_date && campaign.start_date > today) {
    return t('This campaign has not started yet.');
  }
  return null;
}

// The campaign is over: status Ended, or the end date has passed. The review box opens then.
export function isOver(campaign, today) {
  return campaign.status === 'ended' || Boolean(campaign.end_date && campaign.end_date < today);
}

// "80" -> 80, "" -> null, "150" -> 100, "-5" -> 0, "abc" -> null
export function clampPercent(value) {
  const text = String(value ?? '').trim();
  if (!text) return null;
  const number = Math.round(Number(text));
  if (Number.isNaN(number)) return null;
  return Math.min(100, Math.max(0, number));
}

export function formatDate(iso, lang = 'en') {
  return new Date(iso).toLocaleDateString(dateLocale(lang), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });
}