'use client';

// One day on the "Edit check-in times" page: arrive / leave time, optional reason, Save and Undo.

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useT } from '../../../LangProvider';
import { saveHoursFix, clearHoursFix } from '../actions';

export default function EditRow({ k, staff, row }) {
  const t = useT();
  const router = useRouter();
  const [arrive, setArrive] = useState(row.arrive);
  const [leave, setLeave] = useState(row.leave);
  const [reason, setReason] = useState(row.reason);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const changed = arrive !== row.arrive || leave !== row.leave || reason !== row.reason;

  async function run(action) {
    setBusy(true);
    setMessage(null);
    const res = await action();
    setBusy(false);
    if (res.error) setMessage({ error: true, text: res.error });
    else {
      setMessage({ text: res.nothing ? t('Same as the staff’s own check-ins, nothing to save.') : t('Saved.') });
      router.refresh();
    }
  }
  const save = () => run(() => saveHoursFix(k, staff, row.day, arrive, leave, reason));
  const undo = () => {
    if (!confirm(t('Undo the edit for {day}? The staff’s own check-ins will count again.', { day: row.label }))) return;
    run(async () => {
      const res = await clearHoursFix(k, staff, row.day);
      if (!res.error) {
        setArrive(row.ownArrive);
        setLeave(row.ownLeave);
        setReason('');
      }
      return res;
    });
  };

  return (
    <div className={`hours-edit-row${row.fixed ? ' is-fixed' : ''}`}>
      <div className="hours-edit-day">
        <strong>{row.label}</strong>
        {row.fixed && <span className="hours-fixed">{t('edited')}</span>}
      </div>
      <label className="hours-edit-time">
        <span className="hours-edit-label">{t('Arrive')}</span>
        <input type="time" value={arrive} onChange={(e) => setArrive(e.target.value)} />
        <small>{t('Own check: {time}', { time: row.ownArrive || '—' })}</small>
      </label>
      <label className="hours-edit-time">
        <span className="hours-edit-label">{t('Leave')}</span>
        <input type="time" value={leave} onChange={(e) => setLeave(e.target.value)} />
        <small>{t('Own check: {time}', { time: row.ownLeave || '—' })}</small>
      </label>
      <label className="hours-edit-reason">
        <span className="hours-edit-label">{t('Reason (optional)')}</span>
        <input type="text" value={reason} maxLength={300} placeholder={t('e.g. forgot to check out, left at 18:00')} onChange={(e) => setReason(e.target.value)} />
      </label>
      <div className="hours-edit-actions">
        <button type="button" className="primary" onClick={save} disabled={busy || !changed}>{busy ? t('Saving…') : t('Save')}</button>
        {row.fixed && <button type="button" onClick={undo} disabled={busy}>{t('Undo edit')}</button>}
      </div>
      {(row.result || message) && (
        <div className="hours-edit-result">
          {row.result && <span>{row.result}</span>}
          {message && <span className={message.error ? 'hours-edit-error' : 'hours-edit-ok'}>{message.text}</span>}
        </div>
      )}
    </div>
  );
}
