'use client';

// Upload form and Delete button for the weekly schedule (manager page).

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useT } from '../../LangProvider';
import { prepareScheduleUpload, saveSchedule, deleteSchedule } from '../actions';
import { sendFile } from '../../../lib/upload';
import { mondayOf, weekLabel, MAX_SCHEDULE_MB, SCHEDULE_TYPES } from '../../../lib/schedule';

export function UploadForm({ k, defaultWeek, usedWeeks }) {
  const t = useT();
  const router = useRouter();
  const [day, setDay] = useState(defaultWeek);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [message, setMessage] = useState(null);
  const inputRef = useRef(null);
  const monday = mondayOf(day);
  const replacing = monday && usedWeeks.includes(monday);

  function choose(f) {
    setMessage(null);
    if (preview) URL.revokeObjectURL(preview);
    setFile(f ?? null);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function upload(e) {
    e.preventDefault();
    setMessage(null);
    if (!monday) return setMessage({ error: t('Please choose the week.') });
    if (!file) return setMessage({ error: t('Please choose the schedule picture.') });
    if (!SCHEDULE_TYPES.includes(file.type)) return setMessage({ error: t('Please choose a picture (PNG, JPG, WEBP or GIF).') });
    if (file.size > MAX_SCHEDULE_MB * 1024 * 1024) return setMessage({ error: t('The picture is bigger than {mb} MB.', { mb: MAX_SCHEDULE_MB }) });
    if (replacing && !confirm(t('Week {week} already has a schedule. Replace it with the new picture?', { week: weekLabel(monday) }))) return;
    setBusy(true);
    try {
      const prep = await prepareScheduleUpload(k, monday, { name: file.name, size: file.size, type: file.type });
      if (prep.error) throw new Error(prep.error);
      await sendFile(prep.signedUrl, file, (sent) => setProgress(Math.round((sent / file.size) * 100)));
      const res = await saveSchedule(k, monday, prep.path, note);
      if (res.error) throw new Error(res.error);
      choose(null);
      setNote('');
      if (inputRef.current) inputRef.current.value = '';
      setMessage({ ok: t('Uploaded. Everyone can see the schedule for week {week} now.', { week: weekLabel(monday) }) });
      router.refresh();
    } catch (err) {
      setMessage({ error: err.message });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <form className="card" onSubmit={upload}>
      <div className="grid2">
        <div className="field">
          <label>{t('Week (choose any day of the week)')}</label>
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} required />
          {monday && (
            <p className="hint">
              {t('Week {week}', { week: weekLabel(monday) })}
              {replacing && <> · <strong>{t('already uploaded: the new picture will replace it')}</strong></>}
            </p>
          )}
        </div>
        <div className="field">
          <label>{t('Note (optional)')}</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('e.g. Vi works 13:30 - 17:30 on Tuesday')} />
        </div>
      </div>
      <div className="field">
        <label>{t('Schedule picture (PNG or JPG, up to {mb} MB)', { mb: MAX_SCHEDULE_MB })}</label>
        <input ref={inputRef} type="file" accept={SCHEDULE_TYPES.join(',')} onChange={(e) => choose(e.target.files?.[0])} />
        <p className="hint">{t('Tip: a screenshot of the Excel table works well. The picture is kept at full size, so small text stays sharp.')}</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview && <img src={preview} alt="" className="sch-preview" />}
      {message?.error && <p className="notice">{message.error}</p>}
      {message?.ok && <p className="notice ok">{message.ok}</p>}
      <div className="actions">
        <button type="submit" className="primary" disabled={busy}>
          {busy ? (progress != null ? t('Uploading… {p}%', { p: progress }) : t('Saving…')) : replacing ? t('Replace schedule') : t('Upload')}
        </button>
      </div>
    </form>
  );
}

export function DeleteWeek({ k, id, label }) {
  const t = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (!confirm(t('Delete the schedule for week {week}?', { week: label }))) return;
    setBusy(true);
    const res = await deleteSchedule(k, id);
    setBusy(false);
    if (res.error) alert(res.error);
    else router.refresh();
  }
  return (
    <button type="button" className="danger" onClick={remove} disabled={busy}>
      {t('Delete')}
    </button>
  );
}
