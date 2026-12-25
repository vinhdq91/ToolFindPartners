'use client';

// The weekly schedule pictures. The newest week is shown big at the top, older weeks below.
// Click a picture to open it in the zoom viewer.

import { useState } from 'react';
import ZoomViewer from '../../components/ZoomViewer';
import { useT } from '../LangProvider';

export default function ScheduleView({ weeks }) {
  const t = useT();
  const [open, setOpen] = useState(null); // index of the week in the viewer
  const [wide, setWide] = useState({}); // pictures much wider than tall (like the Excel table)
  const [latest, ...older] = weeks;
  // The picture may finish loading before the page is ready, so this is checked on load and on mount
  const checkWide = (img, i) => {
    if (img.naturalWidth > img.naturalHeight * 3 && !wide[i]) setWide((o) => ({ ...o, [i]: true }));
  };

  const picture = (w, i, first) => (
    <button type="button" className={`sch-pic ${first ? 'is-first' : ''} ${wide[i] ? 'is-wide' : ''}`} onClick={() => setOpen(i)} title={t('Click to zoom')}>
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
      <section className="sch-week">
        <h2>
          {t('Week {week}', { week: latest.label })}
          {latest.current && <span className="sch-badge">{t('This week')}</span>}
        </h2>
        {latest.note && <p className="sch-note">{latest.note}</p>}
        {picture(latest, 0, true)}
        {wide[0] && <p className="hint sch-swipe">{t('Swipe sideways to see the whole week, or tap to zoom.')}</p>}
      </section>

      {older.length > 0 && (
        <>
          <h2 className="sch-older-title">{t('Earlier weeks')}</h2>
          <div className="sch-older">
            {older.map((w, n) => (
              <section key={w.id} className="sch-week is-small">
                <h3>
                  {t('Week {week}', { week: w.label })}
                  {w.current && <span className="sch-badge">{t('This week')}</span>}
                </h3>
                {w.note && <p className="sch-note">{w.note}</p>}
                {picture(w, n + 1, false)}
              </section>
            ))}
          </div>
        </>
      )}

      {open !== null && weeks[open] && (
        <ZoomViewer src={weeks[open].url} title={t('Week {week}', { week: weeks[open].label })} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
