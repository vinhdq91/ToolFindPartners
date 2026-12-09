'use client';

// Full-screen photo viewer.
// - Click the photo (or "Zoom in") to zoom. Scroll to move around the zoomed photo.
// - Arrow buttons or the left/right keys show the other photos. Esc or the dark area closes it.

import { useEffect, useState } from 'react';
import './photos.css';
import { useT } from '../app/LangProvider';

export default function Lightbox({ images, index, onClose, onChange }) {
  const t = useT();
  const [zoomed, setZoomed] = useState(false);
  const count = images.length;
  const open = index !== null && index !== undefined && Boolean(images[index]);

  // Back to "fit to screen" when the photo changes
  useEffect(() => setZoomed(false), [index]);

  useEffect(() => {
    if (!open) return undefined;
    function onKey(event) {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft' && count > 1) onChange((index - 1 + count) % count);
      else if (event.key === 'ArrowRight' && count > 1) onChange((index + 1) % count);
    }
    window.addEventListener('keydown', onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // the page behind does not scroll
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = before;
    };
  }, [open, index, count, onClose, onChange]);

  if (!open) return null;

  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label={t('Photo viewer')}>
      <div className="lb-bar">
        <span>{index + 1} / {count}</span>
        <div className="lb-actions">
          <button type="button" onClick={() => setZoomed((z) => !z)}>{zoomed ? t('Fit to screen') : t('Zoom in')}</button>
          <button type="button" onClick={onClose} aria-label={t('Close')}>✕ {t('Close')}</button>
        </div>
      </div>

      <div
        className={`lb-stage ${zoomed ? 'is-zoomed' : ''}`}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose(); // click on the dark area
        }}
      >
        <img
          src={images[index]}
          alt=""
          className={`lb-img ${zoomed ? 'is-zoomed' : ''}`}
          referrerPolicy="no-referrer"
          onClick={() => setZoomed((z) => !z)}
        />
      </div>

      {count > 1 && (
        <>
          <button type="button" className="lb-nav left" onClick={() => onChange((index - 1 + count) % count)} aria-label={t('Previous photo')}>‹</button>
          <button type="button" className="lb-nav right" onClick={() => onChange((index + 1) % count)} aria-label={t('Next photo')}>›</button>
        </>
      )}
    </div>
  );
}