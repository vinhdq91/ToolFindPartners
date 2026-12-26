// One leave request (used on the staff page and the manager page)
import { prettyDay } from '../../lib/tasks';
import { LEAVE_SHIFTS, STATUS_LABEL } from '../../lib/leave';

export default function LeaveCard({ r, t, lang, children, warning }) {
  return (
    <div className={`leave-card is-${r.status}`}>
      <div className="leave-card-main">
        <div className="leave-card-top">
          <strong className="leave-name">{r.staff}</strong>
          <span className={`leave-status is-${r.status}`}>{t(STATUS_LABEL[r.status])}</span>
        </div>
        <div className="leave-day">{prettyDay(r.day, lang)}</div>
        <div className="leave-chips">
          {LEAVE_SHIFTS.filter((s) => r.shifts.includes(s.key)).map((s) => (
            <span key={s.key} className="leave-chip">{t(s.label)} <small>{s.time}</small></span>
          ))}
        </div>
        {r.reason && <p className="leave-text">{t('Reason:')} {r.reason}</p>}
        {r.manager_note && <p className="leave-text leave-note">{t('Manager:')} {r.manager_note}</p>}
        {warning && <p className="leave-warning">{warning}</p>}
      </div>
      {children && <div className="leave-card-actions">{children}</div>}
    </div>
  );
}
