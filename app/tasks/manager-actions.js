'use server';

// Check the manager code (popup on Plan tasks / Manage tasks).

import { redirect } from 'next/navigation';
import { codeIsRight, makeManagerKey } from '../../lib/manager';

// Only go back to a page of the Tasks area
function safeBack(value) {
  const text = String(value ?? '');
  return text.startsWith('/tasks/') && !text.startsWith('//') ? text : '/tasks/plan';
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
