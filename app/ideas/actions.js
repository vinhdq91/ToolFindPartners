'use server';

// Save a new idea or feedback (Ideas & Feedback page).
// Feedback is always anonymous: no name is saved, and the database also refuses a name on feedback.
// Nothing else about the sender (computer, address, browser) is saved.

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '../../lib/supabase';
import { getSettings } from '../../lib/settings';
import { getT } from '../../lib/i18n-server';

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

// Delete one idea or feedback. Anyone can do it (this page is only for encouragement, no code needed).
// Used with useActionState (app/ideas/PostItem.js). Returns { error } or { ok }.
export async function deletePost(_previous, formData) {
  const id = Number(formData.get('id'));
  if (!id) return { error: (await getT())('Not found.') };
  const { error } = await db().from('staff_posts').delete().eq('id', id);
  if (error) return { error: (await getT())('It could not be deleted. Please try again.') };
  revalidatePath('/ideas');
  return { ok: true };
}

// Edit one idea or feedback. Anyone can do it. Ideas can also change the name (empty = anonymous);
// feedback always stays without a name. Returns { error } or { ok }.
export async function editPost(_previous, formData) {
  const id = Number(formData.get('id'));
  const body = String(formData.get('body') ?? '').trim().slice(0, MAX_TEXT);
  if (!id) return { error: (await getT())('Not found.') };
  if (!body) return { error: (await getT())('Please write something.') };

  const supabase = db();
  const { data: post, error: readError } = await supabase.from('staff_posts').select('kind').eq('id', id).maybeSingle();
  if (readError || !post) return { error: (await getT())('Not found.') };

  const change = { body };
  if (post.kind === 'idea') {
    const picked = String(formData.get('author') ?? '').trim();
    const { staffNames } = picked ? await getSettings().catch(() => ({ staffNames: [] })) : { staffNames: [] };
    change.author = staffNames.includes(picked) ? picked : null;
  }
  const { error } = await supabase.from('staff_posts').update(change).eq('id', id);
  if (error) return { error: (await getT())('It could not be saved. Please try again.') };
  revalidatePath('/ideas');
  return { ok: true };
}
