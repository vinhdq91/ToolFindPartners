'use client';

// Store page, browser part: the "new item" form and each item in the list.

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useT } from '../LangProvider';
import { prepareStoreUploads, createStoreItem, updateStoreItem, removeStoreFile, deleteStoreItem } from './actions';
import { fileSize, isImage, MAX_FILE_MB, MAX_FILES } from '../../lib/store';

// Send one file straight to Supabase Storage with its one-time upload link (shows progress)
function sendFile(signedUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', signedUrl);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(xhr.responseText || `HTTP ${xhr.status}`)));
    xhr.onerror = () => reject(new Error('Network error'));
    const body = new FormData();
    body.append('cacheControl', '3600');
    body.append('', file);
    xhr.send(body);
  });
}

// Upload all chosen files. Returns [{ name, path, size, type }] or throws a readable error.
async function uploadAll(k, files, setProgress, t) {
  if (!files.length) return [];
  if (files.length > MAX_FILES) throw new Error(t('At most {n} files at a time.', { n: MAX_FILES }));
  const big = files.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
  if (big) throw new Error(t('"{name}" is bigger than {mb} MB.', { name: big.name, mb: MAX_FILE_MB }));

  const res = await prepareStoreUploads(k, files.map((f) => ({ name: f.name, size: f.size, type: f.type })));
  if (res.error) throw new Error(res.error);

  const total = files.reduce((s, f) => s + f.size, 0) || 1;
  const done = files.map(() => 0);
  for (let i = 0; i < files.length; i++) {
    await sendFile(res.uploads[i].signedUrl, files[i], (loaded) => {
      done[i] = loaded;
      setProgress(Math.round((done.reduce((s, n) => s + n, 0) / total) * 100));
    });
    done[i] = files[i].size;
  }
  return res.uploads.map((u, i) => ({ name: files[i].name, path: u.path, size: files[i].size, type: files[i].type }));
}

function FilePicker({ files, setFiles, inputRef }) {
  const t = useT();
  return (
    <div className="store-picker">
      <label className="button">
        📎 {t('Choose files')}
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => setFiles((old) => [...old, ...Array.from(e.target.files ?? [])])}
        />
      </label>
      {files.length > 0 && (
        <ul className="store-chosen">
          {files.map((f, i) => (
            <li key={i}>
              {f.name} <span className="hint">({fileSize(f.size)})</span>
              <button type="button" className="link-button" onClick={() => setFiles((old) => old.filter((_, j) => j !== i))} aria-label={t('Remove')}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function NewItem({ k }) {
  const t = useT();
  const router = useRouter();
  const [note, setNote] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [message, setMessage] = useState(null);
  const inputRef = useRef(null);

  async function save(e) {
    e.preventDefault();
    setMessage(null);
    if (!note.trim() && files.length === 0) {
      setMessage({ error: t('Write a note or choose at least 1 file.') });
      return;
    }
    setBusy(true);
    try {
      const uploaded = await uploadAll(k, files, setProgress, t);
      const res = await createStoreItem(k, note, uploaded);
      if (res.error) throw new Error(res.error);
      setNote('');
      setFiles([]);
      if (inputRef.current) inputRef.current.value = '';
      setMessage({ ok: t('Saved.') });
      router.refresh();
    } catch (err) {
      setMessage({ error: err.message });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <form className="card store-new" onSubmit={save}>
      <h2>{t('New item')}</h2>
      <div className="field">
        <label>{t('Note')}</label>
        <textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Write anything (optional if you upload files)')} />
      </div>
      <div className="field">
        <label>{t('Files (optional, up to {mb} MB each)', { mb: MAX_FILE_MB })}</label>
        <FilePicker files={files} setFiles={setFiles} inputRef={inputRef} />
      </div>
      {message?.error && <p className="notice">{message.error}</p>}
      {message?.ok && <p className="notice ok">{message.ok}</p>}
      <div className="actions">
        <button type="submit" className="primary" disabled={busy}>
          {busy ? (progress != null && files.length ? t('Uploading… {p}%', { p: progress }) : t('Saving…')) : t('Save')}
        </button>
      </div>
    </form>
  );
}

export function StoreItem({ item, k, thumbs, created, updated }) {
  const t = useT();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(item.note ?? '');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const link = (i, view) => `/store/file?id=${item.id}&i=${i}&k=${encodeURIComponent(k)}${view ? '&view=1' : ''}`;

  async function run(fn) {
    setError(null);
    setBusy(true);
    try {
      const res = await fn();
      if (res?.error) throw new Error(res.error);
      router.refresh();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  async function save() {
    const ok = await run(async () => {
      const uploaded = await uploadAll(k, files, setProgress, t);
      return updateStoreItem(k, item.id, note, uploaded);
    });
    if (ok) {
      setFiles([]);
      setEditing(false);
    }
  }

  return (
    <article className="card store-item">
      <div className="store-item-head">
        <span className="store-when">
          🕒 {created}
          {updated && <span className="hint"> · {t('edited {when}', { when: updated })}</span>}
        </span>
        <span className="actions">
          {!editing && <button type="button" onClick={() => setEditing(true)} disabled={busy}>{t('Edit')}</button>}
          <button
            type="button"
            className="danger"
            disabled={busy}
            onClick={() => confirm(t('Delete this item and all its files? This cannot be undone.')) && run(() => deleteStoreItem(k, item.id))}
          >
            {t('Delete')}
          </button>
        </span>
      </div>

      {editing ? (
        <div className="field">
          <textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Note')} />
        </div>
      ) : (
        item.note && <p className="store-note">{item.note}</p>
      )}

      {(item.files ?? []).length > 0 && (
        <ul className="store-files">
          {item.files.map((f, i) => (
            <li key={f.path}>
              {isImage(f) && thumbs[f.path] ? (
                <a href={link(i, true)} target="_blank" rel="noreferrer" className="store-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumbs[f.path]} alt="" loading="lazy" />
                </a>
              ) : (
                <span className="store-icon" aria-hidden="true">📄</span>
              )}
              <span className="store-file-name">
                {f.name} <span className="hint">({fileSize(f.size)})</span>
              </span>
              <a className="button" href={link(i)}>{t('Download')}</a>
              {editing && (
                <button
                  type="button"
                  className="danger"
                  disabled={busy}
                  onClick={() => confirm(t('Delete the file "{name}"?', { name: f.name })) && run(() => removeStoreFile(k, item.id, f.path))}
                >
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <>
          <div className="field">
            <label>{t('Add more files')}</label>
            <FilePicker files={files} setFiles={setFiles} inputRef={inputRef} />
          </div>
          <div className="actions">
            <button type="button" className="primary" onClick={save} disabled={busy}>
              {busy ? (progress != null && files.length ? t('Uploading… {p}%', { p: progress }) : t('Saving…')) : t('Save')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setEditing(false);
                setNote(item.note ?? '');
                setFiles([]);
                setError(null);
              }}
            >
              {t('Cancel')}
            </button>
          </div>
        </>
      )}
      {error && <p className="notice">{error}</p>}
    </article>
  );
}
