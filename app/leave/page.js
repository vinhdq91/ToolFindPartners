// "Xin nghỉ" (leave requests): staff ask for leave by shift; everyone sees the list.
// The manager approves / rejects on /leave/manage (manager code, new tab).
import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../lib/supabase';
import { getT, getLang } from '../../lib/i18n-server';
import { vnDay } from '../../lib/tasks';
import { shiftDay } from '../../lib/task-plan';
import { getSettings } from '../../lib/settings';
import LeaveCard from './LeaveCard';
import { LeaveForm, CancelLeave } from './LeaveClient';

export default async function LeavePage() {
  await connection();
  const t = await getT();
  const lang = await getLang();
  const today = vnDay();
  const [{ data, error }, settings] = await Promise.all([
    db().from('leave_requests').select('*').gte('day', shiftDay(today, -30)).order('day').order('created_at'),
    getSettings(),
  ]);
  const rows = data ?? [];
  const upcoming = rows.filter((r) => r.day >= today);
  const past = rows.filter((r) => r.day < today).reverse();

  return (
    <>
      <div className="page-head">
        <h1>{t('Leave requests')}</h1>
        <Link href="/leave/manage" target="_blank" rel="noopener" className="button">{t('Approve requests (manager)')}</Link>
      </div>
      {error && (
        <p className="notice">
          {t('Database error:')} {error.message}
          {/leave_requests/.test(error.message) && <> · {t('Please run schema-step22.sql in Supabase first.')}</>}
        </p>
      )}
      {settings.staffNames.length === 0 ? (
        <p className="notice">{t('Add the staff names in Settings first, so staff can choose their name.')} <a href="/settings">{t('Settings')}</a></p>
      ) : (
        <LeaveForm names={settings.staffNames} today={today} />
      )}

      <h2 className="leave-section">{t('Upcoming leave ({n})', { n: upcoming.length })}</h2>
      {upcoming.length === 0 && <p className="hint">{t('No leave requests from today on.')}</p>}
      <div className="leave-list">
        {upcoming.map((r) => (
          <LeaveCard key={r.id} r={r} t={t} lang={lang}>
            {r.status === 'pending' && <CancelLeave id={r.id} />}
          </LeaveCard>
        ))}
      </div>

      {past.length > 0 && (
        <details className="leave-past">
          <summary>{t('Last 30 days ({n})', { n: past.length })}</summary>
          <div className="leave-list">
            {past.map((r) => <LeaveCard key={r.id} r={r} t={t} lang={lang} />)}
          </div>
        </details>
      )}
    </>
  );
}
