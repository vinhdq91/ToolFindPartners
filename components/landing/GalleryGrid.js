'use client';

// Gallery photos. Click a photo to see it big (with next / previous).

import { useCallback, useState } from 'react';
import Lightbox from '../Lightbox';

export default function GalleryGrid({ images }) {
  const [index, setIndex] = useState(null);
  const close = useCallback(() => setIndex(null), []);
  const change = useCallback((n) => setIndex(n), []);

  return (
    <>
      <div className="lp-gallery-grid">
        {images.map((src, n) => (
          <button
            type="button"
            key={src}
            className="lp-gallery-item"
            data-reveal
            style={{ '--d': `${(n % 6) * 70}ms` }}
            onClick={() => setIndex(n)}
            aria-label="Open photo"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" />
          </button>
        ))}
      </div>
      <Lightbox images={images} index={index} onClose={close} onChange={change} />
    </>
  );
}
