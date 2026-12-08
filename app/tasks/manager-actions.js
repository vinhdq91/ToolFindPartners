'use server';

// Unlock and lock the manager pages (Plan tasks, Manage tasks).

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { MANAGER_COOKIE, MANAGER_DAYS, codeIsRight, managerToken } from '../../lib/manager';

// Only go back to a page of the Tasks area
function safeBack(value) {
  const text = String(value ?? '');
  return text.startsWith('/tasks/') && !text.startsWith('//') ? text : '/tasks/plan';
}

export async function unlockManager(formData) {
  const back = safeBack(formData.get('back'));
  if (!codeIsRight(formData.get('code'))) {
    const url = new URL(back, 'http://local');
    url.searchParams.set('wrong', '1');
    redirect(url.pathname + url.search);
  }
  const store = await cookies();
  store.set(MANAGER_COOKIE, managerToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: MANAGER_DAYS * 24 * 60 * 60,
    path: '/',
  });
  const url = new URL(back, 'http://local');
  url.searchParams.delete('wrong');
  redirect(url.pathname + url.search);
}

export async function lockManager() {
  const store = await cookies();
  store.delete(MANAGER_COOKIE);
  redirect('/tasks');
}
