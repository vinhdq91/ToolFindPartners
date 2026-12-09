'use client';

// Scroll animation for the public landing page: parts marked with data-reveal fade in and slide up
// when they come into view. Without JavaScript, or when the visitor's phone asks for less motion,
// everything is simply shown.

import { useEffect } from 'react';

export default function Motion() {
  useEffect(() => {
    const root = document.querySelector('.lp');
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    const items = root.querySelectorAll('[data-reveal]');
    items.forEach((el) => observer.observe(el));
    root.classList.add('lp-motion');

    // Before printing (PDF), show everything at once
    const showAll = () => items.forEach((el) => el.classList.add('is-in'));
    window.addEventListener('beforeprint', showAll);
    return () => {
      observer.disconnect();
      window.removeEventListener('beforeprint', showAll);
    };
  }, []);
  return null;
}
