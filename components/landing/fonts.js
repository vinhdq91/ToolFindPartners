// Fonts for the "Playful" landing page style. next/font downloads them at build time and
// serves them from this site, so visitors' browsers never contact Google.
// Both fonts include Vietnamese letters.
import { Baloo_2, Be_Vietnam_Pro } from 'next/font/google';

export const headFont = Baloo_2({
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700', '800'],
  variable: '--lp-f-head',
  display: 'swap',
});

export const bodyFont = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '700'],
  variable: '--lp-f-body',
  display: 'swap',
});
