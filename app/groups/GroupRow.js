'use client';

// One Facebook group: Generate a post with AI, then Copy & open the group.

import { useEffect, useState } from 'react';
import { generatePost, markPosted, updateGroup, deleteGroup } from './actions';
import { GROUP_KINDS, GROUP_KIND_LABELS } from '../../lib/constants';
import { GOAL_LABELS, TONES, LENGTHS } from '../../lib/gemini-options';
import { useT } from '../LangProvider';

const WAIT_DAYS = 7;

function daysAgo(iso) {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

export default function GroupRow({ group, staffNames }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState({ goal: 'partner_both', tone: 'friendly', length: 'medium', language: 'auto', poster: 'page', posterName: '', extra: '' });
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [askPosted, setAskPosted] = useState(false);
  const [message, setMessage] = useState('');

  // Remember who is using this computer
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('poster') || 'null');
      if (saved) setOptions((o) => ({ ...o, ...saved }));
    } catch {}
  }, []);
  function setOption(key, value) {
    setOptions((o) => {
      const next = { ...o, [key]: value };
      if (key === 'poster' || key === 'posterName') {
        try {
          localStorage.setItem('poster', JSON.stringify({ poster: next.poster, posterName: next.posterName }));
        } catch {}
      }
      return next;
    });
  }

  const ago = daysAgo(group.last_posted_at);
  const tooSoon = ago !== null && ago < WAIT_DAYS;
  const postedBy = options.poster === 'page' ? 'Workshop Page' : options.posterName || 'Staff';

  async function generate() {
    setBusy(true);
    setError('');
    setMessage('');
    const result = await generatePost(group.id, options);
    setBusy(false);
    if (result?.error) setError(result.error);
    else setText(result.text);
  }

  async function copyAndOpen() {
    if (!text.trim()) return;
    if (tooSoon && !confirm(t('This group got a post {n} day(s) ago by {name}. Posting again so soon can look like spam. Continue?', { n: ago, name: group.last_posted_by ?? t('someone') }))) return;
    // Copy first (the page must still have focus), then open the group in a new tab
    try {
      await navigator.clipboard.writeText(text);
      setMessage(t('Copied. In the group: click "Write something...", press Ctrl+V, then Post.'));
    } catch {
      setMessage(t('Could not copy automatically. Select the text and copy it by hand.'));
    }
    window.open(group.url, '_blank', 'noopener');
    setAskPosted(true);
  }

  async function confirmPosted() {
    const result = await markPosted(group.id, text, options, postedBy);
    if (result?.error) setError(result.error);
    else {
      setAskPosted(false);
      setText('');
      setMessage(t('Marked as posted. Thank you!'));
    }
  }

  return (
    <div className={`group-row ${open ? 'is-open' : ''}`}>
      <div className="group-head">
        <div className="group-title">
          <a href={group.url} target="_blank" rel="noreferrer">{group.name}</a>
          <div className="hint">
            <span className={`badge kind-${group.kind}`}>{GROUP_KIND_LABELS[group.kind] ? t(GROUP_KIND_LABELS[group.kind]) : group.kind}</span>{' '}
            {group.language === 'en' ? 'English' : 'Tiếng Việt'}
            {group.members ? ` · ${t('{n} members', { n: group.members.toLocaleString() })}` : ''}
            {group.promo_rule ? ` · ${t('Rule:')} ${group.promo_rule}` : ''}
          </div>
        </div>
        <div className={`group-last ${tooSoon ? 'too-soon' : ''}`}>
          {ago === null ? t('Never posted') : ago === 0 ? t('Last post today') : t('Last post {n} day(s) ago', { n: ago })}
          {group.last_posted_by && <div className="hint">{t('by {name} · {n} total', { name: group.last_posted_by, n: group.post_count })}</div>}
        </div>
        <div className="actions">
          <button type="button" className="primary" onClick={() => { setOpen(true); generate(); }} disabled={busy}>
            {busy ? t('Writing...') : text ? t('Generate again') : t('Generate')}
          </button>
          <button type="button" onClick={copyAndOpen} disabled={!text.trim() || busy}>{t('Copy & open group')}</button>
          <button type="button" className="link-button" onClick={() => setOpen(!open)}>{open ? t('Close') : t('Options')}</button>
        </div>
      </div>

      {open && (
        <div className="group-body">
          {group.kind === 'job' && (
            <p className="notice">{t('Job groups often ban ads. Check the group rules before posting, or use this group to find businesses that are hiring.')}</p>
          )}
          <div className="group-options">
            <label>{t('Goal')}
              <select value={options.goal} onChange={(e) => setOption('goal', e.target.value)}>
                {Object.entries(GOAL_LABELS).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
              </select>
            </label>
            <label>{t('Tone')}
              <select value={options.tone} onChange={(e) => setOption('tone', e.target.value)}>
                {Object.entries(TONES).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
              </select>
            </label>
            <label>{t('Length')}
              <select value={options.length} onChange={(e) => setOption('length', e.target.value)}>
                {Object.entries(LENGTHS).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
              </select>
            </label>
            <label>{t('Language')}
              <select value={options.language} onChange={(e) => setOption('language', e.target.value)}>
                <option value="auto">{t('Same as group')}</option>
                <option value="vi">Tiếng Việt</option>
                <option value="en">English</option>
              </select>
            </label>
            <label>{t('Posted by')}
              <select
                value={options.poster === 'page' ? 'page' : `staff:${options.posterName}`}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === 'page') setOption('poster', 'page');
                  else {
                    setOption('poster', 'staff');
                    setOption('posterName', v.slice(6));
                  }
                }}
              >
                <option value="page">{t('Workshop Page')}</option>
                {staffNames.map((n) => <option key={n} value={`staff:${n}`}>{n} ({t('staff')})</option>)}
              </select>
            </label>
          </div>
          <div className="field">
            <label>{t('Extra instructions (optional)')}</label>
            <input value={options.extra} onChange={(e) => setOption('extra', e.target.value)} placeholder={t('e.g. mention our Christmas magnet designs')} />
          </div>

          {error && <p className="ed-error">{error}</p>}
          <div className="field">
            <label>{t('Post text (you can edit it)')}</label>
            <textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('Click Generate to write a post with AI.')} />
          </div>
          {message && <p className="ed-ok">{message}</p>}
          {askPosted && (
            <div className="notice">
              {t('Did you post it in the group?')}{' '}
              <button type="button" className="primary" onClick={confirmPosted}>{t('Yes, mark as posted')}</button>{' '}
              <button type="button" onClick={() => setAskPosted(false)}>{t('Not yet')}</button>
            </div>
          )}

          <details className="group-settings">
            <summary className="hint">{t('Group settings')}</summary>
            <form action={updateGroup} className="group-options" style={{ marginTop: 10 }}>
              <input type="hidden" name="id" value={group.id} />
              <label>{t('Name')} <input name="name" defaultValue={group.name} /></label>
              <label>{t('Type')}
                <select name="kind" defaultValue={group.kind}>
                  {GROUP_KINDS.map((k) => <option key={k} value={k}>{t(GROUP_KIND_LABELS[k])}</option>)}
                </select>
              </label>
              <label>{t('Language')}
                <select name="language" defaultValue={group.language}>
                  <option value="vi">Tiếng Việt</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label>{t('Members')} <input name="members" type="number" defaultValue={group.members ?? ''} /></label>
              <label>{t('Ads rule')} <input name="promo_rule" defaultValue={group.promo_rule ?? ''} placeholder={t('e.g. Only on Monday')} /></label>
              <label>{t('Notes')} <input name="notes" defaultValue={group.notes ?? ''} /></label>
              <div className="actions">
                <button type="submit">{t('Save group')}</button>
              </div>
            </form>
            <form action={deleteGroup} style={{ marginTop: 8 }}>
              <input type="hidden" name="id" value={group.id} />
              <button
                type="submit"
                className="danger"
                onClick={(e) => { if (!confirm(t('Remove "{name}" from the list?', { name: group.name }))) e.preventDefault(); }}
              >
                {t('Remove group')}
              </button>
            </form>
          </details>
        </div>
      )}
    </div>
  );
}