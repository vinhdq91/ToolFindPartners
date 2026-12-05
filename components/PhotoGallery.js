'use client';

// Photo thumbnails that open in the zoom viewer. Read only (no delete button).

import { useState } from 'react';
import Lightbox from './Lightbox';

export default function PhotoGallery({ images }) {
  const [index, setIndex] = useState(null);

  return (
    <>
      <div className="photo-grid">
        {images.map((url, i) => (
          <div key={url} className="photo-item">
            <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onClick={() => setIndex(i)} />
          </div>
        ))}
      </div>
      <Lightbox images={images} index={index} onClose={() => setIndex(null)} onChange={setIndex} />
    </>
  );
}