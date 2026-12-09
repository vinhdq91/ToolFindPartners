'use client';

// The landing page editor: sections on the left, live preview on the right.

import { useEffect, useState, useTransition } from 'react';
import LandingRender from '../../../components/LandingRender';
import { BLOCK_LABELS, BLOCK_FIELDS, ADDABLE_BLOCKS, newBlock, textFields, localizeBlock, LANG_NAMES } from '../../../lib/landing';
import { saveLandingBlocks, uploadLandingImage } from '../actions';
import { compressImage, tooBig } from '../../../lib/compress';
import { useT } from '../../LangProvider';

// ---------- Small field components ----------

function TextField({ label, value, onChange, placeholder }) {
  const t = useT();
  return (
    <div className="field">
      <label>{t(label)}</label>
      <input value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function AreaField({ label, value, onChange, rows = 3, placeholder }) {
  const t = useT();
  return (
    <div className="field">
      <label>{t(label)}</label>
      <textarea rows={rows} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function CheckField({ label, value, onChange }) {
  const t = useT();
  return (
    <label className="ed-check">
      <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
      {t(label)}
    </label>
  );
}

function ChoiceField({ label, value, options, onChange }) {
  const t = useT();
  return (
    <div className="field">
      <label>{t(label)}</label>
      <select value={value ?? options[0]?.value ?? ''} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
      </select>
    </div>
  );
}

function useUpload(pageId) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function upload(files) {
    setBusy(true);
    setError('');
    const urls = [];
    for (const original of files) {
      const file = await compressImage(original);
      if (tooBig(file)) {
        setError(t('"{name}" is too large. Please use a photo under 4 MB.', { name: original.name }));
        continue;
      }
      const fd = new FormData();
      fd.append('page_id', pageId);
      fd.append('file', file);
      const result = await uploadLandingImage(fd);
      if (result?.error) setError(result.error);
      else if (result?.url) urls.push(result.url);
    }
    setBusy(false);
    return urls;
  }
  return { upload, busy, error };
}

function ImageField({ label, value, onChange, pageId }) {
  const t = useT();
  const { upload, busy, error } = useUpload(pageId);
  return (
    <div className="field">
      <label>{t(label)}</label>
      {value ? (
        <div className="ed-image">
          <img src={value} alt="" referrerPolicy="no-referrer" />
          <button type="button" onClick={() => onChange('')}>{t('Remove')}</button>
        </div>
      ) : null}
      <input
        type="file"
        accept="image/*"
        disabled={busy}
        onChange={async (e) => {
          const [url] = await upload([...e.target.files]);
          e.target.value = '';
          if (url) onChange(url);
        }}
      />
      {busy && <p className="hint">{t('Uploading...')}</p>}
      {error && <p className="ed-error">{error}</p>}
    </div>
  );
}

function ImagesField({ label, value, onChange, pageId }) {
  const t = useT();
  const images = value ?? [];
  const { upload, busy, error } = useUpload(pageId);
  const move = (i, step) => {
    const j = i + step;
    if (j < 0 || j >= images.length) return;
    const copy = [...images];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    onChange(copy);
  };
  return (
    <div className="field">
      <label>{t(label)} ({images.length})</label>
      {images.length > 0 && (
        <div className="ed-images">
          {images.map((src, i) => (
            <div key={src} className="ed-images-item">
              <img src={src} alt="" referrerPolicy="no-referrer" />
              <div className="ed-mini-actions">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('Move left')}>←</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label={t('Move right')}>→</button>
                <button type="button" onClick={() => onChange(images.filter((x) => x !== src))} aria-label={t('Remove')}>✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <input
        type="file"
        accept="image/*"
        multiple
        disabled={busy}
        onChange={async (e) => {
          const urls = await upload([...e.target.files]);
          e.target.value = '';
          if (urls.length) onChange([...images, ...urls]);
        }}
      />
      {busy && <p className="hint">{t('Uploading...')}</p>}
      {error && <p className="ed-error">{error}</p>}
    </div>
  );
}

function ListField({ field, value, onChange, onMove, onRemove, pageId }) {
  const t = useT();
  const items = value ?? [];
  const setItem = (i, key, v) => onChange(items.map((it, n) => (n === i ? { ...it, [key]: v } : it)));
  const move = (i, step) => {
    const j = i + step;
    if (j < 0 || j >= items.length) return;
    onMove(i, j);
  };
  const empty = Object.fromEntries(field.fields.map((f) => [f.key, '']));

  return (
    <div className="field">
      <label>{t(field.label)}</label>
      {items.map((item, i) => (
        <div key={i} className="ed-list-item">
          <div className="ed-list-head">
            <strong>{t(field.itemLabel)} {i + 1}</strong>
            <div className="ed-mini-actions">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('Move up')}>↑</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={t('Move down')}>↓</button>
              <button type="button" onClick={() => onRemove(i)} aria-label={t('Remove')}>✕</button>
            </div>
          </div>
          {field.fields.map((f) => {
            const onItem = (v) => setItem(i, f.key, v);
            if (f.type === 'textarea') return <AreaField key={f.key} label={f.label} rows={f.rows} value={item[f.key]} onChange={onItem} />;
            if (f.type === 'image') return <ImageField key={f.key} label={f.label} value={item[f.key]} onChange={onItem} pageId={pageId} />;
            return <TextField key={f.key} label={f.label} value={item[f.key]} onChange={onItem} />;
          })}
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, { ...empty }])}>{t('+ Add {item}', { item: t(field.itemLabel).toLowerCase() })}</button>
    </div>
  );
}

// A list in the second-language tab: the items and their order come from the main language
function AltListField({ field, items, alt, onChange }) {
  const t = useT();
  if (!items?.length) return null;
  return (
    <div className="field">
      <label>{t(field.label)}</label>
      {items.map((item, i) => (
        <div key={i} className="ed-list-item">
          <div className="ed-list-head"><strong>{t(field.itemLabel)} {i + 1}</strong></div>
          {field.fields.map((f) => {
            const props = { label: f.label, value: alt?.[i]?.[f.key], placeholder: item[f.key] ?? '', onChange: (v) => onChange(i, f.key, v) };
            return f.type === 'textarea' ? <AreaField key={f.key} {...props} rows={f.rows} /> : <TextField key={f.key} {...props} />;
          })}
        </div>
      ))}
    </div>
  );
}

// ---------- The editor ----------

export default function Editor({ page, partnerName }) {
  const [blocks, setBlocks] = useState(page.blocks ?? []);
  const [openId, setOpenId] = useState(page.blocks?.[0]?.id ?? null);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState('');
  const [saving, startSaving] = useTransition();
  const t = useT();
  // Second language (Page settings > Two languages)
  const mainLang = page.language === 'vi' ? 'vi' : 'en';
  const altLang = page.theme?.alt_lang && page.theme.alt_lang !== mainLang ? page.theme.alt_lang : null;
  const [editLang, setEditLang] = useState(mainLang);
  const editingAlt = Boolean(altLang) && editLang === altLang;

  // Warn before leaving the page with unsaved changes
  useEffect(() => {
    const warn = (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function changeBlocks(updater) {
    setBlocks(updater);
    setDirty(true);
    setMessage('');
  }
  const setField = (id, key, value) =>
    changeBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, data: { ...b.data, [key]: value } } : b)));
  // A translated text of the second language
  const setAlt = (id, key, value) =>
    changeBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, alt: { ...b.alt, [editLang]: { ...b.alt?.[editLang], [key]: value } } } : b)));
  const setAltItem = (id, key, i, sub, value) =>
    changeBlocks((bs) => bs.map((b) => {
      if (b.id !== id) return b;
      const list = [...(b.alt?.[editLang]?.[key] ?? [])];
      while (list.length <= i) list.push({});
      list[i] = { ...list[i], [sub]: value };
      return { ...b, alt: { ...b.alt, [editLang]: { ...b.alt?.[editLang], [key]: list } } };
    }));
  // Moving or removing a list item does the same to its translations, so they stay together
  const changeList = (id, key, change) =>
    changeBlocks((bs) => bs.map((b) => {
      if (b.id !== id) return b;
      const out = { ...b, data: { ...b.data, [key]: change([...(b.data?.[key] ?? [])]) } };
      if (b.alt) {
        out.alt = Object.fromEntries(Object.entries(b.alt).map(([lang, a]) => {
          if (!Array.isArray(a?.[key])) return [lang, a];
          const list = [...a[key]];
          while (list.length < (b.data?.[key]?.length ?? 0)) list.push({});
          return [lang, { ...a, [key]: change(list) }];
        }));
      }
      return out;
    }));
  const swap = (i, j) => (list) => {
    [list[i], list[j]] = [list[j], list[i]];
    return list;
  };
  const removeBlock = (b) => {
    if (!confirm(t('Remove the section "{name}" and its text and photos? (Hide keeps it for later.)', { name: BLOCK_LABELS[b.type] ? t(BLOCK_LABELS[b.type]) : b.type }))) return;
    changeBlocks((bs) => bs.filter((x) => x.id !== b.id));
  };
  const addBlock = (type) => {
    const block = newBlock(type, page.language);
    changeBlocks((bs) => [...bs, block]);
    setOpenId(block.id);
  };
  const toggleVisible = (id) => changeBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, visible: !b.visible } : b)));
  const moveBlock = (i, step) =>
    changeBlocks((bs) => {
      const j = i + step;
      if (j < 0 || j >= bs.length) return bs;
      const copy = [...bs];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  function save() {
    startSaving(async () => {
      const result = await saveLandingBlocks(page.id, blocks);
      if (result?.error) setMessage(t('Not saved:') + ' ' + result.error);
      else {
        setDirty(false);
        setMessage('Saved');
      }
    });
  }

  return (
    <div className="ed-layout">
      <div className="ed-panel">
        <div className="ed-savebar">
          <button type="button" className="primary" onClick={save} disabled={saving || !dirty}>
            {saving ? t('Saving...') : dirty ? t('Save changes') : t('All saved')}
          </button>
          {message && <span className={message === 'Saved' ? 'ed-ok' : 'ed-error'}>{message === 'Saved' ? t('Saved') : message}</span>}
          {dirty && !message && <span className="hint">{t('You have unsaved changes')}</span>}
        </div>

        {altLang && (
          <div className="ed-langs" role="tablist">
            {[mainLang, altLang].map((l) => (
              <button key={l} type="button" role="tab" aria-selected={l === editLang} className={l === editLang ? 'is-on' : ''} onClick={() => setEditLang(l)}>
                {LANG_NAMES[l]}{l === mainLang ? ` (${t('main')})` : ''}
              </button>
            ))}
          </div>
        )}
        {editingAlt && (
          <p className="hint ed-langs-hint">
            {t('You are writing the {lang} texts. Empty boxes show the main text (in grey). Photos, the order of items and the other settings are changed in the {main} tab.', { lang: LANG_NAMES[altLang], main: LANG_NAMES[mainLang] })}
          </p>
        )}

        {blocks.map((b, i) => {
          const open = openId === b.id;
          const fields = BLOCK_FIELDS[b.type] ?? [];
          return (
            <div key={b.id} className={`ed-block ${b.visible ? '' : 'is-hidden'} ${open ? 'is-open' : ''}`}>
              <div className="ed-block-head">
                <button type="button" className="ed-block-title" onClick={() => setOpenId(open ? null : b.id)}>
                  <span>{open ? '▾' : '▸'}</span> {BLOCK_LABELS[b.type] ? t(BLOCK_LABELS[b.type]) : b.type}
                  {!b.visible && <span className="hint">{t(' (hidden)')}</span>}
                </button>
                <div className="ed-mini-actions">
                  <button type="button" onClick={() => moveBlock(i, -1)} disabled={i === 0} aria-label={t('Move section up')}>↑</button>
                  <button type="button" onClick={() => moveBlock(i, 1)} disabled={i === blocks.length - 1} aria-label={t('Move section down')}>↓</button>
                  <button type="button" onClick={() => toggleVisible(b.id)}>{b.visible ? t('Hide') : t('Show')}</button>
                  <button type="button" onClick={() => removeBlock(b)} aria-label={t('Remove section')} title={t('Remove section')}>✕</button>
                </div>
              </div>

              {open && editingAlt && (
                <div className="ed-block-body">
                  {textFields(b.type).length === 0 && <p className="hint">{t('This section has no text to translate.')}</p>}
                  {textFields(b.type).map((f) => {
                    if (f.showIf) {
                      const other = fields.find((x) => x.key === f.showIf.key);
                      const current = b.data?.[f.showIf.key] ?? other?.options?.[0]?.value;
                      if (current !== f.showIf.is) return null;
                    }
                    const alt = b.alt?.[editLang] ?? {};
                    if (f.type === 'list') {
                      return <AltListField key={f.key} field={f} items={b.data?.[f.key]} alt={alt[f.key]} onChange={(i, sub, v) => setAltItem(b.id, f.key, i, sub, v)} />;
                    }
                    const props = { label: f.label, value: alt[f.key], placeholder: b.data?.[f.key] ?? '', onChange: (v) => setAlt(b.id, f.key, v) };
                    return f.type === 'textarea' ? <AreaField key={f.key} {...props} rows={f.rows} /> : <TextField key={f.key} {...props} />;
                  })}
                </div>
              )}

              {open && !editingAlt && (
                <div className="ed-block-body">
                  {fields.map((f) => {
                    if (f.showIf) {
                      const other = fields.find((x) => x.key === f.showIf.key);
                      const current = b.data?.[f.showIf.key] ?? other?.options?.[0]?.value;
                      if (current !== f.showIf.is) return null;
                    }
                    const value = b.data?.[f.key];
                    const onChange = (v) => setField(b.id, f.key, v);
                    switch (f.type) {
                      case 'textarea': return <AreaField key={f.key} label={f.label} rows={f.rows} value={value} onChange={onChange} />;
                      case 'image': return <ImageField key={f.key} label={f.label} value={value} onChange={onChange} pageId={page.id} />;
                      case 'images': return <ImagesField key={f.key} label={f.label} value={value} onChange={onChange} pageId={page.id} />;
                      case 'check': return <CheckField key={f.key} label={f.label} value={value} onChange={onChange} />;
                      case 'choice': return <ChoiceField key={f.key} label={f.label} value={value} options={f.options} onChange={onChange} />;
                      case 'list': return <ListField key={f.key} field={f} value={value} onChange={onChange} onMove={(i, j) => changeList(b.id, f.key, swap(i, j))} onRemove={(i) => changeList(b.id, f.key, (list) => list.filter((_, n) => n !== i))} pageId={page.id} />;
                      default: return <TextField key={f.key} label={f.label} value={value} onChange={onChange} />;
                    }
                  })}
                </div>
              )}
            </div>
          );
        })}

        <div className="ed-add">
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) addBlock(e.target.value);
            }}
            aria-label={t('Add a section')}
          >
            <option value="">{t('+ Add section...')}</option>
            {ADDABLE_BLOCKS.map((type) => <option key={type} value={type}>{t(BLOCK_LABELS[type])}</option>)}
          </select>
          <span className="hint">{t('New sections are added at the end. Use ↑ ↓ to move them.')}</span>
        </div>
      </div>

      <div className="ed-preview">
        <div className="ed-preview-bar">{t('Live preview')}</div>
        <div className="ed-preview-frame">
          <LandingRender blocks={editingAlt ? blocks.map((b) => localizeBlock(b, editLang)) : blocks} theme={page.theme} language={editLang} partnerName={partnerName} preview />
        </div>
      </div>
    </div>
  );
}