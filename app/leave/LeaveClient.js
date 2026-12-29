'use client';

// Leave requests: the staff form, the Cancel button, and the manager's Approve / Reject box.

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useT } from '../LangProvider';
import { LEAVE_SHIFTS } from '../../lib/leave';
import { createLeave, cancelLeave, decideLeave, deleteLeave } from './actions';
import { LEAVE_CHANGED } from '../Shell';

const tellMenu = () => window.dispatchEvent(new Event(LEAVE_CHANGED));

export function LeaveForm({ names, today }) {
  const t = useT();
  const router = useRouter();
  const [staff, setStaff] = useState('');
  const [day, setDay] = useState(today);
  const [shifts, setShifts] = useState([]);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const toggle = (key) => setShifts((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const res = await createLeave(staff, day, shifts, reason);
    setBusy(false);
    if (res.error) setMessage({ error: true, text: res.error });
    else {
      setMessage({ text: t('Sent. The manager will approve or reject it.') });
      setShifts([]);
      setReason('');
      tellMenu();
      router.refresh();
    }
  }

  return (
    <form className="card leave-form" onSubmit={submit}>
      <h2>{t('New leave request')}</h2>
      <div className="leave-form-row">
        <label>
          {t('Your name')}
          <select value={staff} onChange={(e) => setStaff(e.target.value)} required>
            <option value="" disabled>{t('Choose your name')}</option>
            {names.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label>
          {t('Day')}
          <input type="date" value={day} min={today} onChange={(e) => setDay(e.target.value)} required />
        </label>
      </div>
      <fieldset className="leave-shifts">
        <legend>{t('Shifts you want off')}</legend>
        {LEAVE_SHIFTS.map((s) => (
          <label key={s.key} className={`leave-shift${shifts.includes(s.key) ? ' is-on' : ''}`}>
            <input type="checkbox" checked={shifts.includes(s.key)} onChange={() => toggle(s.key)} />
            <span>
              <strong>{t(s.label)}</strong>
              <small>{s.time}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="leave-reason">
        {t('Reason (optional)')}
        <textarea rows={2} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} placeholder={t('e.g. family event, feeling sick')} />
      </label>
      <div className="actions">
        <button type="submit" className="primary" disabled={busy || !staff || shifts.length === 0}>{busy ? t('Sending…') : t('Send request')}</button>
        {message && <span className={message.error ? 'leave-error' : 'leave-ok'}>{message.text}</span>}
      </div>
    </form>
  );
}

export function CancelLeave({ id }) {
  const t = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function cancel() {
    if (!confirm(t('Cancel this leave request?'))) return;
    setBusy(true);
    const res = await cancelLeave(id);
    setBusy(false);
    if (res.error) alert(res.error);
    tellMenu();
    router.refresh();
  }
  return <button type="button" className="leave-small" onClick={cancel} disabled={busy}>{t('Cancel request')}</button>;
}

export function DecideLeave({ k, id, status, note }) {
  const t = useT();
  const router = useRouter();
  const [text, setText] = useState(note ?? '');
  const [busy, setBusy] = useState(false);
  async function run(action) {
    setBusy(true);
    const res = await action();
    setBusy(false);
    if (res.error) alert(res.error);
    else {
      tellMenu();
      router.refresh();
    }
  }
  const decide = (next) => run(() => decideLeave(k, id, next, text));
  const remove = () => {
    if (confirm(t('Delete this request completely?'))) run(() => deleteLeave(k, id));
  };
  return (
    <div className="leave-decide">
      <input type="text" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder={t('Note to the staff (optional)')} />
      <div className="leave-decide-buttons">
        {status !== 'approved' && <button type="button" className="primary" onClick={() => decide('approved')} disabled={busy}>✓ {t('Approve')}</button>}
        {status !== 'rejected' && <button type="button" className="danger" onClick={() => decide('rejected')} disabled={busy}>✕ {t('Reject')}</button>}
        {status !== 'pending' && <button type="button" onClick={() => decide('pending')} disabled={busy}>{t('Back to waiting')}</button>}
        <button type="button" className="leave-small" onClick={remove} disabled={busy}>{t('Delete')}</button>
      </div>
    </div>
  );
}
