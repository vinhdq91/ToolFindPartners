// Manager code for the Plan tasks and Manage tasks pages.
// The code is "hoian123". To change it without changing code, set MANAGER_CODE in Vercel settings (and .env.local).
//
// How it works: Plan tasks / Manage tasks open in a new browser tab and always ask for the code.
// After the right code, the server makes a "key" that is put in that tab's address (?k=...).
// Links and save buttons inside the tab carry the key, so the manager is not asked again while working.
// A new click on Plan tasks / Manage tasks has no key, so the code is asked again.
// A key stops working after KEY_HOURS, or at once when the code is changed.
// Server code only.

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const KEY_HOURS = 4;

function managerCode() {
  return process.env.MANAGER_CODE || 'hoian123';
}

// The key is signed with the code plus a server secret, so nobody can make a key without the code.
function sign(text) {
  const secret = 'partner-outreach-manager:' + managerCode() + ':' + (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '');
  return createHmac('sha256', secret).update(text).digest('hex').slice(0, 32);
}

function sameText(a, b) {
  const x = createHash('sha256').update(String(a ?? '')).digest();
  const y = createHash('sha256').update(String(b ?? '')).digest();
  return timingSafeEqual(x, y);
}

export function codeIsRight(code) {
  return sameText(String(code ?? '').trim(), managerCode());
}

export function makeManagerKey() {
  const expires = String(Date.now() + KEY_HOURS * 60 * 60 * 1000);
  return `${expires}.${sign(expires)}`;
}

export function keyIsValid(key) {
  const [expires, signature] = String(key ?? '').split('.');
  if (!/^\d+$/.test(expires ?? '') || !signature) return false;
  if (Number(expires) < Date.now()) return false;
  return sameText(signature, sign(expires));
}

// Add the key to a link inside the manager pages
export function withKey(path, key) {
  return path + (path.includes('?') ? '&' : '?') + 'k=' + encodeURIComponent(key);
}
