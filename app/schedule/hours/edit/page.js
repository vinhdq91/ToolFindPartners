// Edit check-in times for working hours (manager code). Opens in a new tab from "Tính giờ làm".
// The manager picks a staff member and a month, then can correct the arrive / leave time of each day.
// Only times can be changed; the hours are worked out again from them by the same rules.
import Link from 'next/link';
import { connection } from 'next/server';
import { keyIsValid, withKey } from '../../../../lib/manager';
import { getT, getLang } from '../../../../lib/i18n-server';
import { vnDay, shortDay } from '../../../../lib/tasks';
import { loadHoursMonth } from '../../../../lib/hours-data';
import { SHIFTS, collectChecks, workDay, daysOfMonth, lastMonths, monthOf, clock, hm } from '../../../../lib/hours';
import CodeGate from '../../../tasks/CodeGate';
import EditRow from './EditRow';

export default async function EditHoursPage({ searchParams }) {
  await connection();
  const t = await getT();
  const lang = await getLang();
  const { wrong, expired, k, staff: staffParam, month: monthParam } = await searchParams;
  const today = vnDay();
  const months = lastMonths(12, today);
  const month = months.includes(monthParam) ? monthParam : monthOf(today);

  if (!keyIsValid(k)) {
    return (
      <CodeGate
        back={`/schedule/hours/edit?month=${month}`}
        wrong={wrong === '1'}
        expired={expired === '1' || Boolean(k)}
        title={t('Edit check-in times')}
        home="/schedule?tab=hours"
        homeLabel={t('← Back to working hours')}
      />
    );
  }

  let data;
  let failed = '';
  try {
    data = await loadHoursMonth(month);
  } catch (err) {
    failed = err.message === 'no-tasks'
      ? t('Could not find the 2 check-in tasks. Their names must contain "giờ đến" (arrive) and "giờ về" (leave), like "Điểm danh giờ đến" and "Điểm danh giờ về".')
      : t('Database error:') + ' ' + err.message;
  }

  const monthName = (m) => new Date(m + '-15T12:00:00Z').toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const checks = data ? collectChecks(data.completions, { arriveId: data.tasks.arrive.id, leaveId: data.tasks.leave.id }) : new Map();
  const names = [...new Set([...(data?.staffNames ?? []), ...checks.keys(), ...(data?.fixes ?? []).map((f) => f.staff)])].sort((a, b) => a.localeCompare(b, 'vi'));
  const staff = names.includes(staffParam) ? staffParam : '';
  const shiftName = Object.fromEntries(SHIFTS.map((s) => [s.key, t(s.label)]));

  const rows = staff
    ? daysOfMonth(month, today).map((day) => {
        const own = checks.get(staff)?.get(day) ?? { arrive: null, leave: null };
        const fix = data.fixes.find((f) => f.staff === staff && f.day === day) ?? null;
        const arrive = fix?.arrive_min ?? own.arrive;
        const leave = fix?.leave_min ?? own.leave;
        const onLeave = SHIFTS.map((s) => s.key).filter((key) => data.leaves.some((l) => l.staff === staff && l.day === day && l.shifts.includes(key)));
        let result = '';
        if (day < data.startDay && !fix) result = own.arrive === null && own.leave === null ? '' : t('Not counted (before the check-in tasks were ready)');
        else if (arrive !== null && leave !== null) {
          const w = workDay(arrive, leave);
          result = w.odd
            ? t('Leave time is before arrive time')
            : `${w.shifts.map((s) => shiftName[s]).join(' + ') || t('Less than half a shift')} · ${t('Official')} ${hm(w.official)} · ${t('Extra')} ${hm(w.extra)}`;
          const clash = w.shifts.filter((s) => onLeave.includes(s));
          if (clash.length) result += ` · ⚠ ${t('Approved leave for {shifts} but checked in for it. Please check the times.', { shifts: clash.map((s) => shiftName[s]).join(' + ') })}`;
        } else if (arrive !== null || leave !== null) {
          result = day === today && leave === null ? t('Still at work') : arrive === null ? t('Forgot arrive check') : t('Forgot leave check');
        }
        if (onLeave.length) result = [t('On leave: {shifts}', { shifts: onLeave.map((s) => shiftName[s]).join(' + ') }), result].filter(Boolean).join(' · ');
        return {
          day,
          label: shortDay(day, lang),
          ownArrive: own.arrive === null ? '' : clock(own.arrive),
          ownLeave: own.leave === null ? '' : clock(own.leave),
          arrive: arrive === null ? '' : clock(arrive),
          leave: leave === null ? '' : clock(leave),
          reason: fix?.reason ?? '',
          fixed: Boolean(fix),
          result,
        };
      })
    : [];

  return (
    <>
      <div className="page-head">
        <h1>{t('Edit check-in times')}</h1>
        <Link href={`/schedule?tab=hours&month=${month}`} className="button">{t('See working hours')}</Link>
      </div>
      <p className="hint">
        {t('Only the arrive and leave times can be changed. The hours are worked out again from them by the same rules. The staff’s own check-ins are kept, and edited times are marked "edited" on the working hours page.')}
      </p>
      {failed && <p className="notice">{failed}</p>}
      {/hours_fixes/.test(data?.fixError ?? '') && <p className="notice">{t('Please run schema-step20.sql in Supabase first.')}</p>}

      {data && (
        <form className="filters hours-filter" action="/schedule/hours/edit">
          <input type="hidden" name="k" value={k} />
          <label>
            {t('Staff')}{' '}
            <select name="staff" defaultValue={staff} required>
              <option value="" disabled>{t('Choose a staff member')}</option>
              {names.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label>
            {t('Month')}{' '}
            <select name="month" defaultValue={month}>
              {months.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
          </label>
          <button type="submit" className="primary">{t('Show')}</button>
        </form>
      )}

      {data && !staff && <p className="hint">{t('Choose a staff member and a month, then click Show.')}</p>}

      {staff && (
        <>
          <h2 className="hours-edit-title">{staff} · {monthName(month)}</h2>
          <div className="hours-edit-list">
            <div className="hours-edit-head" aria-hidden="true">
              <span>{t('Day')}</span>
              <span>{t('Arrive')}</span>
              <span>{t('Leave')}</span>
              <span>{t('Reason (optional)')}</span>
              <span />
            </div>
            {rows.map((r) => <EditRow key={`${staff}-${r.day}`} k={k} staff={staff} row={r} />)}
          </div>
          <p style={{ marginTop: 18 }}>
            <Link href={withKey(`/schedule/hours/edit?month=${month}`, k)}>{t('← Choose another staff member')}</Link>
          </p>
        </>
      )}
    </>
  );
}
