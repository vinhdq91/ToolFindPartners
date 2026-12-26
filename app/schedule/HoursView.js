// Working hours ("Tính giờ làm") for one month, from the 2 check-in tasks. Rules are in lib/hours.js.
import Link from 'next/link';
import { makeT } from '../../lib/i18n';
import { vnDay, shortDay, prettyDay } from '../../lib/tasks';
import { loadHoursMonth } from '../../lib/hours-data';
import { SHIFTS, FORGOT_LIMIT, summarizeHours, monthOf, monthRange, lastMonths, clock, hm } from '../../lib/hours';

export default async function HoursView({ month: monthParam, lang }) {
  const t = makeT(lang);
  const today = vnDay();
  const months = lastMonths(12, today);
  const month = months.includes(monthParam) ? monthParam : monthOf(today);
  const [from] = monthRange(month);
  let rows = null;
  let startDay = '';
  let fixError = '';
  let failed = '';
  let noTasks = false;
  try {
    const data = await loadHoursMonth(month);
    startDay = data.startDay;
    fixError = data.fixError;
    rows = summarizeHours(data.completions, {
      arriveId: data.tasks.arrive.id,
      leaveId: data.tasks.leave.id,
      today,
      names: data.staffNames,
      startDay,
      fixes: data.fixes,
      leaves: data.leaves,
    });
  } catch (err) {
    if (err.message === 'no-tasks') noTasks = true;
    else failed = err.message;
  }
  if (noTasks) {
    return (
      <p className="notice">
        {t('Could not find the 2 check-in tasks. Their names must contain "giờ đến" (arrive) and "giờ về" (leave), like "Điểm danh giờ đến" and "Điểm danh giờ về".')}
      </p>
    );
  }
  if (failed) return <p className="notice">{t('Database error:')} {failed}</p>;

  const shiftName = Object.fromEntries(SHIFTS.map((s) => [s.key, t(s.label)]));
  const monthName = (m) => new Date(m + '-15T12:00:00Z').toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  return (
    <>
      <form className="filters hours-filter" action="/schedule">
        <input type="hidden" name="tab" value="hours" />
        <label>
          {t('Month')}{' '}
          <select name="month" defaultValue={month}>
            {months.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
          </select>
        </label>
        <button type="submit">{t('Show')}</button>
        <Link href={`/schedule/hours/edit?month=${month}`} target="_blank" rel="noopener" className="button hours-edit-btn">✎ {t('Edit check-in times')}</Link>
      </form>
      {/hours_fixes/.test(fixError) && <p className="notice">{t('Please run schema-step20.sql in Supabase first.')}</p>}

      <p className="hint hours-rules">
        {t('Official time is fixed per shift: Morning 8:30–12:30 = 4h, Afternoon 12:30–17:30 = 5h, Night 17:00–21:00 = 4h. A shift counts when the staff was there for at least half of it. Coming late or leaving early is shown but not taken off. Extra time is time before the first shift or after the last one. More than {limit} forgotten checks in a month is over the limit.', { limit: FORGOT_LIMIT })}
      </p>

      {startDay > from && (
        <p className="notice hours-start">{t('Counting starts on {day}, the day both check-in tasks were ready. Earlier days are not counted.', { day: prettyDay(startDay, lang) })}</p>
      )}

      {rows.length === 0 && <p className="hint">{t('No check-ins this month yet.')}</p>}

      <div className="hours-list">
        {rows.map((r) => (
          <details key={r.name} className={`card hours-person${r.over ? ' is-over' : ''}`}>
            <summary>
              <strong className="hours-name">{r.name}</strong>
              <span className="hours-stat"><small>{t('Official time')}</small><b>{hm(r.official)}</b></span>
              <span className="hours-stat"><small>{t('Extra time')}</small><b>{hm(r.extra)}</b></span>
              <span className="hours-stat"><small>{t('Days worked')}</small><b>{r.worked}</b></span>
              <span className={`hours-stat${r.clashes ? ' hours-clash' : ''}`}>
                <small>{t('Leave shifts')}</small>
                <b>{r.leaveShifts}{r.clashes > 0 && <> · ⚠ {r.clashes}</>}</b>
              </span>
              <span className={`hours-stat hours-forgot${r.over ? ' is-over' : r.forgot ? ' is-some' : ''}`}>
                <small>{t('Forgotten checks')}</small>
                <b>{r.forgot}/{FORGOT_LIMIT}{r.over && <> · {t('Over the limit')}</>}</b>
              </span>
            </summary>
            {r.days.length === 0 ? (
              <p className="hint" style={{ margin: '0 18px 14px' }}>{t('No check-ins this month yet.')}</p>
            ) : (
              <div className="hours-table-wrap">
                <table className="hours-table">
                  <thead>
                    <tr>
                      <th>{t('Day')}</th>
                      <th>{t('Arrive')}</th>
                      <th>{t('Leave')}</th>
                      <th>{t('Shifts')}</th>
                      <th>{t('Official')}</th>
                      <th>{t('Extra')}</th>
                      <th>{t('Note')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.days.map((d) => (
                      <tr key={d.day} className={d.missing && !d.working ? 'is-missing' : d.clash?.length ? 'is-clash' : d.onLeave?.length && !d.shifts.length ? 'is-leave' : ''}>
                        <td>{shortDay(d.day, lang)}</td>
                        <td>
                          {d.arrive === null ? '—' : clock(d.arrive)}
                          {d.arriveFixed && <small className="hours-fixed">{t('edited · was {time}', { time: d.ownArrive === null ? '—' : clock(d.ownArrive) })}</small>}
                        </td>
                        <td>
                          {d.leave === null ? '—' : clock(d.leave)}
                          {d.leaveFixed && <small className="hours-fixed">{t('edited · was {time}', { time: d.ownLeave === null ? '—' : clock(d.ownLeave) })}</small>}
                        </td>
                        <td>{d.shifts.map((s) => shiftName[s]).join(' + ') || '—'}</td>
                        <td>{d.official ? hm(d.official) : '—'}</td>
                        <td>{d.extra ? hm(d.extra) : '—'}</td>
                        <td>
                          {d.working && t('Still at work')}
                          {d.missing === 'leave' && !d.working && t('Forgot leave check')}
                          {d.missing === 'arrive' && t('Forgot arrive check')}
                          {d.odd && t('Leave time is before arrive time')}
                          {!d.missing && !d.odd && d.shifts.length === 0 && t('Less than half a shift')}
                          {[d.late > 0 && t('Late {time}', { time: hm(d.late) }), d.early > 0 && t('Left early {time}', { time: hm(d.early) })].filter(Boolean).join(' · ')}
                          {d.onLeave?.length > 0 && <small className="hours-leave">{t('On leave: {shifts}', { shifts: d.onLeave.map((s) => shiftName[s]).join(' + ') })}</small>}
                          {d.clash?.length > 0 && <small className="hours-clash-note">⚠ {t('Approved leave for {shifts} but checked in for it. Please check the times.', { shifts: d.clash.map((s) => shiftName[s]).join(' + ') })}</small>}
                          {d.reason && <small className="hours-reason">{t('Manager: {reason}', { reason: d.reason })}</small>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </details>
        ))}
      </div>
    </>
  );
}
