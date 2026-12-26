'use server';

// "Clean old photos" for tasks that are both Mandatory and Photo required (Manage tasks, manager code).
// Photos from 2 weeks ago and before are removed to save storage. Example: on 26/12 it removes photos of 12/12 and before.
// A day on which the task was marked done keeps its FIRST photo, because a photo-required task needs
// at least 1 photo while it is done. A day with no done box loses all its old photos.

import { revalidatePath } from 'next/cache';
import { db } from '../../lib/supabase';
import { keyIsValid } from '../../lib/manager';
import { getT } from '../../lib/i18n-server';
import { vnDay } from '../../lib/tasks';
import { shiftDay } from '../../lib/task-plan';

const BUCKET = 'task-photos';
const KEEP_DAYS = 14;

// Work out which photos go and which stay. Returns { cutoff, remove: [{id, path}], kept, days } or { error }
async function plan(k, templateId) {
  const t = await getT();
  if (!keyIsValid(k)) return { error: t('The manager code has run out (4 hours). Please reload the page and enter the code again.') };
  const id = Number(templateId);
  const supabase = db();
  const { data: task, error } = await supabase.from('task_templates').select('*').eq('id', id).maybeSingle();
  if (error) return { error: t('Database error:') + ' ' + error.message };
  if (!task?.mandatory || !task?.require_photo) return { error: t('Only tasks that are Mandatory and Photo required can be cleaned.') };

  const cutoff = shiftDay(vnDay(), -KEEP_DAYS);
  const [photos, done] = await Promise.all([
    supabase.from('task_photos').select('id, day, path').eq('template_id', id).lte('day', cutoff).order('day').order('id').limit(5000),
    supabase.from('task_completions').select('day').eq('template_id', id).lte('day', cutoff).limit(10000),
  ]);
  if (photos.error || done.error) return { error: t('Database error:') + ' ' + (photos.error ?? done.error).message };

  const doneDays = new Set((done.data ?? []).map((r) => r.day));
  const seen = new Set();
  const remove = [];
  let kept = 0;
  for (const p of photos.data ?? []) {
    // photos are sorted by day, then oldest first: the first photo of a done day stays
    if (doneDays.has(p.day) && !seen.has(p.day)) {
      seen.add(p.day);
      kept += 1;
      continue;
    }
    remove.push({ id: p.id, path: p.path });
  }
  return { cutoff, remove, kept, days: new Set((photos.data ?? []).map((p) => p.day)).size, title: task.title };
}

// Step 1: how many photos would be removed (nothing is deleted)
export async function countOldPhotos(k, templateId) {
  const res = await plan(k, templateId);
  if (res.error) return res;
  return { cutoff: res.cutoff, remove: res.remove.length, kept: res.kept, days: res.days };
}

// Step 2: remove them
export async function cleanOldPhotos(k, templateId) {
  const res = await plan(k, templateId);
  if (res.error) return res;
  const t = await getT();
  const supabase = db();
  let removed = 0;
  for (let i = 0; i < res.remove.length; i += 100) {
    const chunk = res.remove.slice(i, i + 100);
    const paths = chunk.map((p) => p.path).filter(Boolean);
    if (paths.length) {
      const { error } = await supabase.storage.from(BUCKET).remove(paths);
      if (error) return { error: t('Could not remove the files: {msg}', { msg: error.message }), removed };
    }
    const { error } = await supabase.from('task_photos').delete().in('id', chunk.map((p) => p.id));
    if (error) return { error: t('Database error:') + ' ' + error.message, removed };
    removed += chunk.length;
  }
  for (const path of ['/tasks', '/tasks/history', '/tasks/manage']) revalidatePath(path);
  return { ok: true, removed, kept: res.kept, cutoff: res.cutoff };
}
