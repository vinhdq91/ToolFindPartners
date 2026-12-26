// Approve / reject leave requests. Manager code needed (opens in a new tab from "Xin nghỉ").
import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { keyIsValid } from '../../../lib/manager';
import { getT, getLang } from '../../../lib/i18n-server';
import { vnDay } from '../../../lib/tasks';
import { shiftDay } from '../../../lib/task-plan';
import { LEAVE_SHIFTS, STATUS_LABEL } from '../../../lib/leave';
import CodeGate from '../../tasks/CodeGate';
import LeaveCard from '../LeaveCard';
import { DecideLeave } from '../LeaveClient';

export default async function ManageLeave({ searchParams }) {
  await connection();
  const t = await getT();
  const lang = await getLang();
  const { wrong, expired, k } = await searchParams;
  if (!keyIsValid(k)) {
    return (
      <CodeGate
        back="/leave/manage"
        wrong={wrong === '1'}
        expired={expired === '1' || Boolean(k)}
        title={t('Approve leave requests')}
        home="/leave"
        homeLabel={t('← Back to leave requests')}
      />
    );
  }

  const today = vnDay();
  // every waiting request, plus decided ones from the last 30 days and the future
  const { data, error } = await db().from('leave_requests').select('*').or(`status.eq.pending,day.gte.${shiftDay(today, -30)}`).order('day').order('created_at');
  const rows = data ?? [];
  const pending = rows.filter((r) => r.status === 'pending');
  const decided = rows.filter((r) => r.status !== 'pending');
  const shiftName = Object.fromEntries(LEAVE_SHIFTS.map((s) => [s.key, t(s.label)]));

  // Who else is off on the same shift that day (approved or waiting)
  const overlap = (r) => {
    const others = rows.filter((o) => o.id !== r.id && o.day === r.day && o.status !== 'rejected' && o.shifts.some((s) => r.shifts.includes(s)));
    if (!others.length) return null;
    const list = others.map((o) => `${o.staff} (${o.shifts.filter((s) => r.shifts.includes(s)).map((s) => shiftName[s]).join(', ')} · ${t(STATUS_LABEL[o.status])})`);
    return t('Also off on the same shift: {list}', { list: list.join('; ') });
  };

  return (
    <>
      <div className="page-head">
        <h1>{t('Approve leave requests')}</h1>
        <Link href="/leave" className="button">{t('See leave requests')}</Link>
      </div>
      <p className="hint">{t('Close this browser tab when you finish. Next time the code is asked again.')}</p>
      {error && (
        <p className="notice">
          {t('Database error:')} {error.message}
          {/leave_requests/.test(error.message) && <> · {t('Please run schema-step22.sql in Supabase first.')}</>}
        </p>
      )}

      <h2 className="leave-section">{t('Waiting for approval ({n})', { n: pending.length })}</h2>
      {pending.length === 0 && <p className="hint">{t('No requests are waiting.')}</p>}
      <div className="leave-list">
        {pending.map((r) => (
          <LeaveCard key={r.id} r={r} t={t} lang={lang} warning={overlap(r)}>
            <DecideLeave k={k} id={r.id} status={r.status} note={r.manager_note} />
          </LeaveCard>
        ))}
      </div>

      <h2 className="leave-section">{t('Already decided ({n})', { n: decided.length })}</h2>
      {decided.length === 0 && <p className="hint">{t('Nothing decided in the last 30 days.')}</p>}
      <div className="leave-list">
        {decided.map((r) => (
          <LeaveCard key={r.id} r={r} t={t} lang={lang}>
            <DecideLeave k={k} id={r.id} status={r.status} note={r.manager_note} />
          </LeaveCard>
        ))}
      </div>
    </>
  );
}
