// Campaigns: types, statuses and small helpers.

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
const fmt = (day) =>
  asDate(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// "2 Dec 2026 – 25 Dec 2026 · 24 days"
export function durationText(start, end) {
  if (!start && !end) return 'No dates yet';
  if (start && !end) return `From ${fmt(start)}`;
  if (!start && end) return `Until ${fmt(end)}`;
  const days = Math.round((asDate(end) - asDate(start)) / DAY) + 1;
  return `${fmt(start)} – ${fmt(end)} · ${days} day${days === 1 ? '' : 's'}`;
}

// For active campaigns: "5 days left", "Last day today"
export function daysLeftText(campaign, today) {
  if (campaign.status !== 'active' || !campaign.end_date || campaign.end_date < today) return null;
  const left = Math.round((asDate(campaign.end_date) - asDate(today)) / DAY);
  if (left === 0) return 'Last day today';
  return `${left} day${left === 1 ? '' : 's'} left`;
}

// A warning when the status does not match the dates (or null)
export function dateWarning(campaign, today) {
  if (campaign.status === 'active' && campaign.end_date && campaign.end_date < today) {
    return 'The end date has passed. Change the status to Ended?';
  }
  if (campaign.status === 'active' && campaign.start_date && campaign.start_date > today) {
    return 'This campaign has not started yet.';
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

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });
}