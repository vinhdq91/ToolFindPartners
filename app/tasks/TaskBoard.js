'use client';

// Today's shared task board. Everyone sees the same list. When someone marks a box done
// or attaches a photo, the others see it within a few seconds. Tasks with "Require staff name"
// show a list of names; other tasks show a normal "Mark done" button.

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { completeTask, undoTask } from './actions';
import { uploadTaskPhoto, deleteTaskPhoto } from './photo-actions';
import { compressImage, tooBig } from '../../lib/compress';
import Lightbox from '../../components/Lightbox';
import DoneSelect from '../../components/DoneSelect';
import { SHIFTS, SHIFT_LABELS } from '../../lib/tasks';
import { useT } from '../LangProvider';

const REFRESH_SECONDS = 15;
const MAX_PHOTOS = 10;
// Task photos are made a bit smaller than website photos, to save storage space
const PHOTO_SIZE = { maxSide: 1400, quality: 0.78, skipBelow: 350 * 1024 };

function timeOf(iso) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
}

export default function TaskBoard({ day, items, completions, photos: initialPhotos = [], staffNames = [] }) {
  const router = useRouter();
  const tr = useT();
  const [done, setDone] = useState(completions);
  const [photos, setPhotos] = useState(initialPhotos);
  const [hiddenIds, setHiddenIds] = useState(() => new Set()); // tasks whose photos are hidden (none by default)
  const [uploadingId, setUploadingId] = useState(null);
  const [viewer, setViewer] = useState(null); // { templateId, index }
  const [message, setMessage] = useState('');
  const [busyKey, setBusyKey] = useState(null);
  const [, startRefresh] = useTransition();

  // New data from the server (auto refresh) replaces what we show
  useEffect(() => setDone(completions), [completions]);
  useEffect(() => setPhotos(initialPhotos), [initialPhotos]);

  // Auto refresh, so everyone sees what others did
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') startRefresh(() => router.refresh());
    }, REFRESH_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [router]);

  const doneMap = useMemo(() => {
    const map = new Map();
    for (const c of done) map.set(`${c.template_id}:${c.slot}`, c);
    return map;
  }, [done]);

  const photosByTask = useMemo(() => {
    const map = new Map();
    for (const p of photos) map.set(p.template_id, [...(map.get(p.template_id) ?? []), p]);
    return map;
  }, [photos]);

  const totalSlots = items.reduce((sum, t) => sum + t.times, 0);
  const doneSlots = items.reduce(
    (sum, t) => sum + Array.from({ length: t.times }, (_, i) => doneMap.has(`${t.id}:${i + 1}`)).filter(Boolean).length,
    0
  );
  const percent = totalSlots ? Math.round((doneSlots / totalSlots) * 100) : 0;

  // ---------- Boxes ----------

  async function mark(t, slot, name) {
    const key = `${t.id}:${slot}`;
    setBusyKey(key);
    setMessage('');
    // Show it as done straight away
    setDone((d) => [...d, { template_id: t.id, slot, done_at: new Date().toISOString(), done_by: name }]);
    const result = await completeTask(day, t.id, slot, name);
    setBusyKey(null);
    if (result?.already) {
      setMessage(tr('"{title}" was just done by someone else. No need to do it again.', { title: t.title }));
    } else if (result?.error) {
      setDone((d) => d.filter((x) => !(x.template_id === t.id && x.slot === slot)));
      setMessage(result.error);
    }
    startRefresh(() => router.refresh());
  }

  async function undo(t, slot) {
    if (!confirm(tr('Undo "{title}"?', { title: t.title }))) return;
    setDone((d) => d.filter((x) => !(x.template_id === t.id && x.slot === slot)));
    const result = await undoTask(day, t.id, slot);
    if (result?.error) setMessage(result.error);
    startRefresh(() => router.refresh());
  }

  // ---------- Photos ----------

  async function attach(t, event) {
    const files = [...event.target.files];
    event.target.value = ''; // so the same photo can be chosen again later
    if (!files.length) return;

    const room = MAX_PHOTOS - (photosByTask.get(t.id)?.length ?? 0);
    if (room <= 0) {
      setMessage(tr('"{title}" already has {max} photos. Delete one to add another.', { title: t.title, max: MAX_PHOTOS }));
      return;
    }
    const problems = [];
    if (files.length > room) {
      problems.push(tr('Only {max} photos for each task: {n} photo(s) were skipped.', { max: MAX_PHOTOS, n: files.length - room }));
    }

    setUploadingId(t.id);
    setMessage('');
    for (const original of files.slice(0, room)) {
      try {
        const file = await compressImage(original, PHOTO_SIZE);
        if (tooBig(file)) {
          problems.push(tr('"{name}" is too large (over 4 MB).', { name: original.name }));
          continue;
        }
        const form = new FormData();
        form.append('day', day);
        form.append('template_id', t.id);
        form.append('file', file);
        const result = await uploadTaskPhoto(form);
        if (result?.error) problems.push(result.error);
        else setPhotos((list) => [...list, result.photo]);
      } catch (err) {
        problems.push(`"${original.name}": ${err.message}`);
      }
    }
    setUploadingId(null);
    if (problems.length) setMessage(problems.join(' '));
    startRefresh(() => router.refresh());
  }

  async function removePhoto(photo) {
    if (!confirm(tr('Delete this photo?'))) return;
    setPhotos((list) => list.filter((p) => p.id !== photo.id));
    const result = await deleteTaskPhoto(photo.id);
    if (result?.error) setMessage(result.error);
    startRefresh(() => router.refresh());
  }

  function toggleHidden(templateId) {
    setHiddenIds((set) => {
      const next = new Set(set);
      if (next.has(templateId)) next.delete(templateId);
      else next.add(templateId);
      return next;
    });
  }

  const closeViewer = useCallback(() => setViewer(null), []);
  const changeViewer = useCallback((index) => setViewer((v) => (v ? { ...v, index } : v)), []);
  const viewerImages = viewer ? (photosByTask.get(viewer.templateId) ?? []).map((p) => p.url) : [];

  return (
    <>
      <div className="card task-top">
        <div className="task-progress">
          <div className="task-progress-text">
            <strong>{tr('{done} of {total}', { done: doneSlots, total: totalSlots })}</strong> {tr('tasks done today')} · {percent}%
          </div>
          <div className="task-progress-bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>
      {message && <p className="notice">{message}</p>}
      {staffNames.length === 0 && items.some((t) => t.requireName) && (
        <p className="notice">
          {tr('To mark a task done, staff choose their name. Add the staff names in Settings first.')} <a href="/settings">{tr('Settings')}</a>
        </p>
      )}

      {SHIFTS.map((shift) => {
        // A task without a shift (an old page.js) counts as Day shift, so tasks never disappear
        const shiftItems = items.filter((t) => (t.shift === 'night' ? 'night' : 'day') === shift);
        const shiftTotal = shiftItems.reduce((sum, t) => sum + t.times, 0);
        const shiftDone = shiftItems.reduce(
          (sum, t) => sum + Array.from({ length: t.times }, (_, i) => doneMap.has(`${t.id}:${i + 1}`)).filter(Boolean).length,
          0
        );
        // Each shift has its own categories
        const categories = [...new Set(shiftItems.map((t) => t.category))];
        return (
          <section key={shift} className={`shift-block shift-${shift}`}>
            <div className="shift-head">
              <h2>{shift === 'day' ? '☀️' : '🌙'} {tr(SHIFT_LABELS[shift])}</h2>
              <span className="hint">{tr('{done} of {total}', { done: shiftDone, total: shiftTotal })}</span>
            </div>
            {shiftItems.length === 0 && <p className="hint shift-empty">{tr('No tasks in this shift.')}</p>}
            {categories.map((cat) => (
        <div key={cat} className="card task-group">
          <h3>{cat}</h3>
          {shiftItems.filter((t) => t.category === cat).map((t) => {
            const list = photosByTask.get(t.id) ?? [];
            const full = list.length >= MAX_PHOTOS;
            const uploading = uploadingId === t.id;
            const hidden = hiddenIds.has(t.id);
            const needsPhoto = Boolean(t.requirePhoto) && list.length === 0; // cannot be marked done yet
            return (
              <div key={t.id} className="task-row">
                <div className="task-title" style={{ flex: '1 1 260px' }}>
                  {t.title}
                  {t.times > 1 && <span className="hint"> · {tr('{n} times', { n: t.times })}</span>}
                  {t.requirePhoto && <span className="badge replied" style={{ marginLeft: 8 }}>{tr('Photo required')}</span>}
                  {t.description && (
                    <div className="hint" style={{ whiteSpace: 'pre-line', fontWeight: 400, marginTop: 2 }}>{t.description}</div>
                  )}
                </div>
                <div className="task-slots">
                  {Array.from({ length: t.times }, (_, i) => {
                    const slot = i + 1;
                    const c = doneMap.get(`${t.id}:${slot}`);
                    return (
                      <DoneSelect
                        key={slot}
                        needName={t.requireName}
                        names={staffNames}
                        prefix={t.times > 1 ? `#${slot} ` : ''}
                        done={c ? { by: c.done_by, time: timeOf(c.done_at) } : null}
                        disabled={!c && (needsPhoto || busyKey === `${t.id}:${slot}`)}
                        title={needsPhoto ? tr('Attach at least 1 photo first') : undefined}
                        onPick={(name) => mark(t, slot, name)}
                        onUndo={() => undo(t, slot)}
                      />
                    );
                  })}
                </div>

                <div className="photo-section">
                  <div className="photo-bar">
                    <label className={`button ${full || uploading ? 'is-disabled' : ''}`}>
                      {uploading ? tr('Uploading...') : tr('+ Attach photo')}
                      <input type="file" accept="image/*" multiple hidden disabled={full || uploading} onChange={(e) => attach(t, e)} />
                    </label>
                    <span className="hint">{tr('{n} of {max} photos', { n: list.length, max: MAX_PHOTOS })}</span>
                    {needsPhoto && (
                      <span style={{ color: '#9a6700', fontSize: 13 }}>{tr('Attach at least 1 photo to mark this task done.')}</span>
                    )}
                    {list.length > 0 && (
                      <button type="button" className="link-button" onClick={() => toggleHidden(t.id)}>
                        {hidden ? tr('Show photos') : tr('Hide photos')}
                      </button>
                    )}
                  </div>
                  {list.length > 0 && !hidden && (
                    <div className="photo-grid">
                      {list.map((p, index) => (
                        <div key={p.id} className="photo-item">
                          <img
                            src={p.url}
                            alt=""
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            title={tr('Click to zoom in')}
                            onClick={() => setViewer({ templateId: t.id, index })}
                          />
                          <button type="button" className="photo-del" onClick={() => removePhoto(p)} title={tr('Delete this photo')} aria-label={tr('Delete this photo')}>✕</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
            ))}
          </section>
        );
      })}
      <p className="hint">{tr('The list updates by itself every {n} seconds. A new day starts at midnight (Vietnam time).', { n: REFRESH_SECONDS })}</p>

      <Lightbox images={viewerImages} index={viewer ? viewer.index : null} onClose={closeViewer} onChange={changeViewer} />
    </>
  );
}