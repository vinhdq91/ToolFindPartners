'use client';

// Hero background: one photo, or several photos that fade from one to the next every few seconds.
// Each photo also zooms in slowly (CSS, see .lp-hero-slide in app/landing.css).

import { useEffect, useState } from 'react';

const SECONDS = 5;

export default function HeroSlides({ images }) {
  const [current, setCurrent] = useState(0);
  const count = images.length;

  useEffect(() => {
    if (count < 2) return undefined;
    const timer = setInterval(() => setCurrent((n) => (n + 1) % count), SECONDS * 1000);
    return () => clearInterval(timer);
  }, [count]);

  return images.map((src, n) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={src}
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      className={`lp-hero-bg lp-hero-slide ${n === current % Math.max(count, 1) ? 'is-on' : ''}`}
    />
  ));
}
