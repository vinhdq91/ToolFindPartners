'use server';

// Server actions for photos on today's tasks: upload (max 10 per task) and delete.

import { revalidatePath } from 'next/cache';
import { db } from '../../lib/supabase';
import { vnDay } from '../../lib/tasks';
import { getT } from '../../lib/i18n-server';

const BUCKET = 'task-photos';
const MAX_PHOTOS = 10;
const MAX_BYTES = 4 * 1024 * 1024; // the browser shrinks photos first, so this is only a safety net

function refresh() {
  revalidatePath('/tasks');
  revalidatePath('/tasks/history');
}

async function countPhotos(supabase, day, templateId) {
  const { count, error } = await supabase
    .from('task_photos')
    .select('id', { count: 'exact', head: true })
    .eq('day', day)
    .eq('template_id', templateId);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

// Returns { photo } or { error, stale }
export async function uploadTaskPhoto(formData) {
  const t = await getT();
  try {
    const day = String(formData.get('day') ?? '');
    const templateId = Number(formData.get('template_id'));
    const file = formData.get('file');

    if (day !== vnDay()) return { error: t('A new day has started. The list is refreshing.'), stale: true };
    if (!templateId) return { error: t('Task not found.') };
    if (!file || typeof file !== 'object' || !file.size) return { error: t('No photo was received.') };
    if (!file.type?.startsWith('image/')) return { error: t('Please choose an image file.') };
    if (file.size > MAX_BYTES) return { error: t('The photo is too large (over 4 MB).') };

    const supabase = db();

    // The task must be on today's plan
    const { data: planned, error: planError } = await supabase
      .from('task_plan')
      .select('times')
      .eq('day', day)
      .eq('template_id', templateId)
      .maybeSingle();
    if (planError) return { error: planError.message };
    if (!planned) return { error: (await getT())("This task is not on today's list any more. The list is refreshing."), stale: true };

    if ((await countPhotos(supabase, day, templateId)) >= MAX_PHOTOS) {
      return { error: t('This task already has {max} photos.', { max: MAX_PHOTOS }) };
    }

    const ext = (file.name?.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = `${day}/${templateId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
    if (uploadError) return { error: t('Upload failed:') + ' ' + uploadError.message };
    const url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

    const { data: photo, error: insertError } = await supabase
      .from('task_photos')
      .insert({ day, template_id: templateId, path, url })
      .select('id, template_id, url')
      .single();
    if (insertError) {
      await supabase.storage.from(BUCKET).remove([path]);
      return { error: insertError.message };
    }

    // Two people can upload at the same moment: check again and keep only 5
    if ((await countPhotos(supabase, day, templateId)) > MAX_PHOTOS) {
      await supabase.from('task_photos').delete().eq('id', photo.id);
      await supabase.storage.from(BUCKET).remove([path]);
      return { error: t('This task already has {max} photos.', { max: MAX_PHOTOS }) };
    }

    refresh();
    return { photo };
  } catch (err) {
    return { error: err.message };
  }
}

// Returns { ok } or { error }
export async function deleteTaskPhoto(photoId) {
  const t = await getT();
  try {
    const supabase = db();
    const id = Number(photoId);
    const { data: photo, error } = await supabase.from('task_photos').select('id, path, day, template_id').eq('id', id).maybeSingle();
    if (error) return { error: error.message };
    if (!photo) {
      refresh();
      return { ok: true }; // it was already deleted
    }
    // A task that needs a photo keeps at least 1 photo while one of its boxes is marked done
    const { data: template } = await supabase
      .from('task_templates')
      .select('require_photo')
      .eq('id', photo.template_id)
      .maybeSingle();
    if (template?.require_photo && (await countPhotos(supabase, photo.day, photo.template_id)) <= 1) {
      const { count: doneBoxes } = await supabase
        .from('task_completions')
        .select('id', { count: 'exact', head: true })
        .eq('day', photo.day)
        .eq('template_id', photo.template_id);
      if (doneBoxes) {
        return { error: t('This task needs at least 1 photo while it is marked done. Add the new photo first, or undo the done box.') };
      }
    }

    const { error: deleteError } = await supabase.from('task_photos').delete().eq('id', id);
    if (deleteError) return { error: deleteError.message };
    await supabase.storage.from(BUCKET).remove([photo.path]);
    refresh();
    return { ok: true };
  } catch (err) {
    return { error: err.message };
  }
}