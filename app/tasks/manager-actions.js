'use server';

// Check the manager code (popup on Plan tasks / Manage tasks / Store).

import { redirect } from 'next/navigation';
import { codeIsRight, makeManagerKey } from '../../lib/manager';

// Only go back to a page that uses the manager code: the Tasks area, the Store or the schedule upload page
function safeBack(value) {
  const text = String(value ?? '');
  const ok = text.startsWith('/tasks/') || text === '/store' || text.startsWith('/store?') || text === '/schedule/manage' || text === '/leave/manage' || text === '/schedule/hours/edit' || text.startsWith('/schedule/hours/edit?');
  return ok && !text.startsWith('//') ? text : '/tasks/plan';
}

export async function unlockManager(formData) {
  const url = new URL(safeBack(formData.get('back')), 'http://local');
  url.searchParams.delete('wrong');
  url.searchParams.delete('k');
  if (codeIsRight(formData.get('code'))) {
    url.searchParams.set('k', makeManagerKey());
  } else {
    url.searchParams.set('wrong', '1');
  }
  redirect(url.pathname + url.search);
}
