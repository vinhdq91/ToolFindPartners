'use server';

// Save a new idea or feedback (Ideas & Feedback page).
// Feedback is always anonymous: no name is saved, and the database also refuses a name on feedback.
// Nothing else about the sender (computer, address, browser) is saved.

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '../../lib/supabase';
import { getSettings } from '../../lib/settings';

const MAX_TEXT = 3000; // the same limit is in page.js and in the database

export async function addPost(formData) {
  const kind = formData.get('kind') === 'feedback' ? 'feedback' : 'idea';
  const tab = kind === 'feedback' ? 'feedback' : 'ideas';
  const body = String(formData.get('body') ?? '').trim().slice(0, MAX_TEXT);
  if (!body) redirect(`/ideas?tab=${tab}&error=empty`);

  let author = null;
  if (kind === 'idea') {
    const picked = String(formData.get('author') ?? '').trim();
    // Only a name from the staff list (Settings). Empty = anonymous.
    if (picked) {
      const { staffNames } = await getSettings().catch(() => ({ staffNames: [] }));
      author = staffNames.includes(picked) ? picked : null;
    }
  }

  const { error } = await db().from('staff_posts').insert({ kind, body, author });
  if (error) redirect(`/ideas?tab=${tab}&error=db`);
  revalidatePath('/ideas');
  redirect(`/ideas?tab=${tab}&sent=1`);
}
