'use client';

// The weekly schedule pictures, newest week first, all the same size.
// Click a picture to open it in the zoom viewer.

import { useState } from 'react';
import ZoomViewer from '../../components/ZoomViewer';
import { useT } from '../LangProvider';

export default function ScheduleView({ weeks }) {
  const t = useT();
  const [open, setOpen] = useState(null); // index of the week in the viewer
  const [wide, setWide] = useState({}); // pictures much wider than tall (like the Excel table)
  // The picture may finish loading before the page is ready, so this is checked on load and on mount
  const checkWide = (img, i) => {
    if (img.naturalWidth > img.naturalHeight * 3 && !wide[i]) setWide((o) => ({ ...o, [i]: true }));
  };

  const picture = (w, i, first) => (
    <button type="button" className={`sch-pic ${wide[i] ? 'is-wide' : ''}`} onClick={() => setOpen(i)} title={t('Click to zoom')}>
      {/* The newest week loads at once; older ones load when you scroll to them */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={w.url} alt={t('Weekly schedule {week}', { week: w.label })} loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'}
        onLoad={(e) => checkWide(e.currentTarget, i)}
        ref={(el) => el?.complete && checkWide(el, i)} />
      <span className="sch-zoom" aria-hidden="true">🔍</span>
    </button>
  );

  return (
    <>
      {/* Every week looks the same, newest first */}
      <div className="sch-list">
        {weeks.map((w, i) => (
          <section key={w.id} className="sch-week">
            <h2>
              {t('Week {week}', { week: w.label })}
              {w.current && <span className="sch-badge">{t('This week')}</span>}
            </h2>
            {w.note && <p className="sch-note">{w.note}</p>}
            {picture(w, i, i === 0)}
            {wide[i] && <p className="hint sch-swipe">{t('Swipe sideways to see the whole week, or tap to zoom.')}</p>}
          </section>
        ))}
      </div>

      {open !== null && weeks[open] && (
        <ZoomViewer src={weeks[open].url} title={t('Week {week}', { week: weeks[open].label })} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
