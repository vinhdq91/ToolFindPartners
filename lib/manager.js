// Manager code for the Plan tasks and Manage tasks pages.
// The code is "hoian123". To change it without changing code, set MANAGER_CODE in Vercel settings (and .env.local).
// After the right code is entered, the browser keeps a cookie for 30 days (or until "Lock" is clicked).
// Server code only.

import { cookies } from 'next/headers';
import { createHash, timingSafeEqual } from 'node:crypto';

export const MANAGER_COOKIE = 'manager_access';
export const MANAGER_DAYS = 30;

function managerCode() {
  return process.env.MANAGER_CODE || 'hoian123';
}

// The cookie holds a fingerprint of the code, not the code itself. A new code makes old cookies stop working.
export function managerToken() {
  return createHash('sha256').update('partner-outreach-manager:' + managerCode()).digest('hex');
}

export function codeIsRight(code) {
  const a = createHash('sha256').update(String(code ?? '').trim()).digest();
  const b = createHash('sha256').update(managerCode()).digest();
  return timingSafeEqual(a, b);
}

export async function isManager() {
  const store = await cookies();
  return store.get(MANAGER_COOKIE)?.value === managerToken();
}
