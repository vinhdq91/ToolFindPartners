'use server';

// Store page: notes and files, only with the manager code.
// Every action checks the key (?k=) that the code popup gave this tab.
//
// Files do not pass through our server: the server gives the browser a one-time upload link,
// and the browser sends the file straight to Supabase Storage. That way big files work too
// (Vercel only lets about 4.5 MB through a server action).

import { revalidatePath } from 'next/cache';
import { randomBytes } from 'node:crypto';
import { db } from '../../lib/supabase';
import { keyIsValid } from '../../lib/manager';
import { getT } from '../../lib/i18n-server';
import { STORE_BUCKET, MAX_FILE_MB, MAX_FILES } from '../../lib/store';

async function check(k) {
  if (!keyIsValid(k)) {
    const t = await getT();
    return t('The manager code has run out (4 hours). Please reload the page and enter the code again.');
  }
  return null;
}

// "Bảng giá 2026 (final).pdf" -> "Bang-gia-2026-final-.pdf" (Storage only allows simple names)
function safeName(name) {
  const clean = String(name ?? 'file')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+/, '');
  return (clean || 'file').slice(-80);
}

// Only paths we made ourselves are accepted back from the browser
const ownPath = (p) => typeof p === 'string' && /^items\/\d{4}-\d{2}\/[a-f0-9]{12}-[A-Za-z0-9._-]+$/.test(p);

function cleanFiles(files) {
  if (!Array.isArray(files)) return [];
  return files
    .filter((f) => f && ownPath(f.path))
    .map((f) => ({
      name: String(f.name ?? '').slice(0, 200) || 'file',
      path: f.path,
      size: Number(f.size) || 0,
      type: String(f.type ?? '').slice(0, 100),
    }));
}

// Step 1 of an upload: one upload link per file
export async function prepareStoreUploads(k, files) {
  const bad = await check(k);
  if (bad) return { error: bad };
  const t = await getT();
  const list = Array.isArray(files) ? files.slice(0, MAX_FILES) : [];
  for (const f of list) {
    if (Number(f.size) > MAX_FILE_MB * 1024 * 1024) {
      return { error: t('"{name}" is bigger than {mb} MB.', { name: f.name, mb: MAX_FILE_MB }) };
    }
  }
  const month = new Date().toISOString().slice(0, 7);
  const storage = db().storage.from(STORE_BUCKET);
  const out = [];
  for (const f of list) {
    const path = `items/${month}/${randomBytes(6).toString('hex')}-${safeName(f.name)}`;
    const { data, error } = await storage.createSignedUploadUrl(path);
    if (error) return { error: t('Could not prepare the upload: {msg}', { msg: error.message }) };
    out.push({ path, signedUrl: data.signedUrl, name: f.name, size: f.size, type: f.type });
  }
  return { uploads: out };
}

// Step 2: save the item (new) after the files are uploaded
export async function createStoreItem(k, note, files) {
  const bad = await check(k);
  if (bad) return { error: bad };
  const t = await getT();
  const text = String(note ?? '').trim();
  const list = cleanFiles(files);
  if (!text && list.length === 0) return { error: t('Write a note or choose at least 1 file.') };
  const { error } = await db().from('store_items').insert({ note: text || null, files: list });
  if (error) return { error: t('Database error:') + ' ' + error.message };
  revalidatePath('/store');
  return { ok: true };
}

async function getItem(id) {
  const { data, error } = await db().from('store_items').select('*').eq('id', id).single();
  if (error) throw new Error(error.message);
  return data;
}

// Change the note, and add the newly uploaded files to the item
export async function updateStoreItem(k, id, note, newFiles = []) {
  const bad = await check(k);
  if (bad) return { error: bad };
  const t = await getT();
  try {
    const item = await getItem(id);
    const files = [...(item.files ?? []), ...cleanFiles(newFiles)];
    const text = String(note ?? '').trim();
    if (!text && files.length === 0) return { error: t('Write a note or choose at least 1 file.') };
    const { error } = await db()
      .from('store_items')
      .update({ note: text || null, files, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw new Error(error.message);
  } catch (e) {
    return { error: t('Database error:') + ' ' + e.message };
  }
  revalidatePath('/store');
  return { ok: true };
}

// Remove one file from an item (and from Storage)
export async function removeStoreFile(k, id, path) {
  const bad = await check(k);
  if (bad) return { error: bad };
  const t = await getT();
  try {
    const item = await getItem(id);
    const files = (item.files ?? []).filter((f) => f.path !== path);
    if (!item.note && files.length === 0) {
      return { error: t('This is the last thing in the item. Delete the whole item instead.') };
    }
    const { error } = await db().from('store_items').update({ files, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw new Error(error.message);
    if (ownPath(path)) await db().storage.from(STORE_BUCKET).remove([path]);
  } catch (e) {
    return { error: t('Database error:') + ' ' + e.message };
  }
  revalidatePath('/store');
  return { ok: true };
}

// Delete an item and all its files
export async function deleteStoreItem(k, id) {
  const bad = await check(k);
  if (bad) return { error: bad };
  const t = await getT();
  try {
    const item = await getItem(id);
    const paths = (item.files ?? []).map((f) => f.path).filter(ownPath);
    const { error } = await db().from('store_items').delete().eq('id', id);
    if (error) throw new Error(error.message);
    if (paths.length) await db().storage.from(STORE_BUCKET).remove(paths);
  } catch (e) {
    return { error: t('Database error:') + ' ' + e.message };
  }
  revalidatePath('/store');
  return { ok: true };
}
