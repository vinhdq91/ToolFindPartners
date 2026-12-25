'use client';

// Full-screen picture viewer with zoom, for big pictures like the weekly schedule.
// Zoom: + / − buttons, Ctrl + mouse wheel, double-click, or two-finger pinch on phones.
// Move around: drag with the mouse, or swipe with one finger. Esc or ✕ closes it.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useT } from '../app/LangProvider';

const MIN = 1;
const MAX = 6;
const clamp = (z) => Math.min(MAX, Math.max(MIN, Math.round(z * 100) / 100));

export default function ZoomViewer({ src, title, onClose }) {
  const t = useT();
  const boxRef = useRef(null);
  const anchor = useRef(null); // the point (0..1) that should stay in the same place after a zoom
  const drag = useRef(null);
  const pinch = useRef(null);
  const [zoom, setZoomRaw] = useState(1);

  // Change the zoom, keeping the given point (default: the middle of the screen) still
  const setZoom = useCallback((next, at) => {
    const box = boxRef.current;
    if (box) {
      const px = at ? at.x : box.clientWidth / 2;
      const py = at ? at.y : box.clientHeight / 2;
      anchor.current = {
        rx: (box.scrollLeft + px) / box.scrollWidth,
        ry: (box.scrollTop + py) / box.scrollHeight,
        px,
        py,
      };
    }
    setZoomRaw((z) => clamp(typeof next === 'function' ? next(z) : next));
  }, []);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const a = anchor.current;
    if (!box || !a) return;
    box.scrollLeft = a.rx * box.scrollWidth - a.px;
    box.scrollTop = a.ry * box.scrollHeight - a.py;
    anchor.current = null;
  }, [zoom]);

  // Esc closes; the page behind does not scroll
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === '+' || e.key === '=') setZoom((z) => z * 1.25);
      else if (e.key === '-') setZoom((z) => z / 1.25);
    };
    window.addEventListener('keydown', onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = before;
    };
  }, [onClose, setZoom]);

  // Ctrl + wheel and two-finger pinch need listeners that can stop the browser's own zoom
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    const local = (x, y) => {
      const r = box.getBoundingClientRect();
      return { x: x - r.left, y: y - r.top };
    };
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return; // a normal wheel just scrolls
      e.preventDefault();
      setZoom((z) => z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), local(e.clientX, e.clientY));
    };
    const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const onTouchStart = (e) => {
      if (e.touches.length === 2) pinch.current = { d: dist(e.touches[0], e.touches[1]) };
    };
    const onTouchMove = (e) => {
      if (e.touches.length !== 2 || !pinch.current) return;
      e.preventDefault();
      const [a, b] = e.touches;
      const d = dist(a, b);
      const mid = local((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      setZoom((z) => z * (d / pinch.current.d), mid);
      pinch.current.d = d;
    };
    const onTouchEnd = (e) => {
      if (e.touches.length < 2) pinch.current = null;
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    box.addEventListener('touchstart', onTouchStart, { passive: true });
    box.addEventListener('touchmove', onTouchMove, { passive: false });
    box.addEventListener('touchend', onTouchEnd);
    return () => {
      box.removeEventListener('wheel', onWheel);
      box.removeEventListener('touchstart', onTouchStart);
      box.removeEventListener('touchmove', onTouchMove);
      box.removeEventListener('touchend', onTouchEnd);
    };
  }, [setZoom]);

  // Phones: a wide picture at "fit" is too small to read, so start at its real size (top-left corner)
  const onLoad = (e) => {
    const box = boxRef.current;
    if (!box || box.clientWidth >= 760) return;
    const real = e.currentTarget.naturalWidth / box.clientWidth;
    if (real > 1.2) {
      setZoomRaw(clamp(real));
      requestAnimationFrame(() => box.scrollTo(0, 0));
    }
  };

  // Drag with the mouse to move around a zoomed picture
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const box = boxRef.current;
    drag.current = { x: e.clientX, y: e.clientY, left: box.scrollLeft, top: box.scrollTop, moved: false };
    box.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const box = boxRef.current;
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) d.moved = true;
    box.scrollLeft = d.left - (e.clientX - d.x);
    box.scrollTop = d.top - (e.clientY - d.y);
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onDoubleClick = (e) => {
    const r = boxRef.current.getBoundingClientRect();
    setZoom((z) => (z > 1.2 ? 1 : 2.5), { x: e.clientX - r.left, y: e.clientY - r.top });
  };

  return (
    <div className="zv" role="dialog" aria-modal="true" aria-label={title || t('Photo viewer')}>
      <div className="zv-bar">
        <span className="zv-title">{title}</span>
        <div className="zv-tools">
          <button type="button" onClick={() => setZoom((z) => z / 1.25)} disabled={zoom <= MIN} aria-label={t('Zoom out')}>−</button>
          <span className="zv-pct">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => z * 1.25)} disabled={zoom >= MAX} aria-label={t('Zoom in')}>+</button>
          <button type="button" onClick={() => setZoom(1)} disabled={zoom === 1}>{t('Fit to screen')}</button>
          <a className="button" href={src} target="_blank" rel="noreferrer">{t('Open original')}</a>
          <button type="button" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
      </div>
      <div
        ref={boxRef}
        className={`zv-box ${zoom > 1 ? 'is-zoomed' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={title || ''} draggable={false} onLoad={onLoad} style={{ width: `${zoom * 100}%` }} />
      </div>
      <p className="zv-help">{t('Pinch or use + / − to zoom. Drag to move. Double-click to zoom in or out.')}</p>
    </div>
  );
}
