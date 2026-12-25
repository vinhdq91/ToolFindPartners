'use server';

// Weekly schedule: upload / delete, only with the manager code (key ?k= from the code popup).
// The image goes straight from the browser to Supabase Storage with a one-time upload link,
// so the full-size picture is kept (small text in the table stays sharp).

import { revalidatePath } from 'next/cache';
import { randomBytes } from 'node:crypto';
import { db } from '../../lib/supabase';
import { keyIsValid } from '../../lib/manager';
import { getT } from '../../lib/i18n-server';
import { safeName } from '../../lib/upload';
import { SCHEDULE_BUCKET, MAX_SCHEDULE_MB, SCHEDULE_TYPES, mondayOf } from '../../lib/schedule';

async function check(k) {
  if (keyIsValid(k)) return null;
  const t = await getT();
  return t('The manager code has run out (4 hours). Please reload the page and enter the code again.');
}

const ownPath = (p) => typeof p === 'string' && /^weeks\/\d{4}-\d{2}-\d{2}-[a-f0-9]{8}-[A-Za-z0-9._-]+$/.test(p);

// Step 1: a one-time upload link for the image
export async function prepareScheduleUpload(k, week, file) {
  const bad = await check(k);
  if (bad) return { error: bad };
  const t = await getT();
  const monday = mondayOf(String(week ?? ''));
  if (!monday) return { error: t('Please choose the week.') };
  if (!SCHEDULE_TYPES.includes(file?.type)) return { error: t('Please choose a picture (PNG, JPG, WEBP or GIF).') };
  if (Number(file?.size) > MAX_SCHEDULE_MB * 1024 * 1024) return { error: t('The picture is bigger than {mb} MB.', { mb: MAX_SCHEDULE_MB }) };
  const path = `weeks/${monday}-${randomBytes(4).toString('hex')}-${safeName(file.name)}`;
  const { data, error } = await db().storage.from(SCHEDULE_BUCKET).createSignedUploadUrl(path);
  if (error) return { error: t('Could not prepare the upload: {msg}', { msg: error.message }) };
  return { path, signedUrl: data.signedUrl };
}

// Step 2: save it. A week that already has a schedule gets the new picture (the old one is removed).
export async function saveSchedule(k, week, path, note) {
  const bad = await check(k);
  if (bad) return { error: bad };
  const t = await getT();
  const monday = mondayOf(String(week ?? ''));
  if (!monday || !ownPath(path)) return { error: t('Please choose the week.') };
  const supabase = db();
  const { data: old } = await supabase.from('week_schedules').select('id, image_path').eq('week_start', monday).maybeSingle();
  const row = { week_start: monday, image_path: path, note: String(note ?? '').trim() || null, updated_at: new Date().toISOString() };
  const { error } = old
    ? await supabase.from('week_schedules').update(row).eq('id', old.id)
    : await supabase.from('week_schedules').insert(row);
  if (error) return { error: t('Database error:') + ' ' + error.message };
  if (old && old.image_path !== path && ownPath(old.image_path)) {
    await supabase.storage.from(SCHEDULE_BUCKET).remove([old.image_path]);
  }
  revalidatePath('/schedule');
  revalidatePath('/schedule/manage');
  return { ok: true, replaced: Boolean(old) };
}

export async function deleteSchedule(k, id) {
  const bad = await check(k);
  if (bad) return { error: bad };
  const t = await getT();
  const supabase = db();
  const { data: old } = await supabase.from('week_schedules').select('image_path').eq('id', id).maybeSingle();
  const { error } = await supabase.from('week_schedules').delete().eq('id', id);
  if (error) return { error: t('Database error:') + ' ' + error.message };
  if (old && ownPath(old.image_path)) await supabase.storage.from(SCHEDULE_BUCKET).remove([old.image_path]);
  revalidatePath('/schedule');
  revalidatePath('/schedule/manage');
  return { ok: true };
}
