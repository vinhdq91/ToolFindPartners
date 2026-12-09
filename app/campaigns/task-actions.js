'use server';

// Server actions for the tasks inside a campaign: add, edit, tick done, remove.

import { revalidatePath } from 'next/cache';
import { db } from '../../lib/supabase';
import { getT } from '../../lib/i18n-server';

function refresh(campaignId) {
  revalidatePath('/campaigns');
  revalidatePath(`/campaigns/${campaignId}`);
}

function readTask(formData) {
  const text = (name) => String(formData.get(name) ?? '').trim();
  return {
    title: text('title'),
    description: text('description') || null,
    require_name: formData.get('require_name') !== null, // a ticked check box is sent, an empty one is not
  };
}

export async function addCampaignTask(formData) {
  const campaignId = Number(formData.get('campaign_id'));
  const task = readTask(formData);
  if (!campaignId || !task.title) return;

  // New tasks go to the end of the list
  const supabase = db();
  const { data: last, error: lastError } = await supabase
    .from('campaign_tasks')
    .select('sort_order')
    .eq('campaign_id', campaignId)
    .order('sort_order', { ascending: false })
    .limit(1);
  if (lastError) throw new Error(lastError.message);
  const sortOrder = (last?.[0]?.sort_order ?? 0) + 10;

  const { error } = await supabase.from('campaign_tasks').insert({ ...task, campaign_id: campaignId, sort_order: sortOrder });
  if (error) throw new Error(error.message);
  refresh(campaignId);
}

export async function updateCampaignTask(formData) {
  const id = Number(formData.get('id'));
  const campaignId = Number(formData.get('campaign_id'));
  const task = readTask(formData);
  if (!id || !task.title) return;

  const { error } = await db()
    .from('campaign_tasks')
    .update({ ...task, sort_order: Number(formData.get('sort_order')) || 0 })
    .eq('id', id);
  if (error) throw new Error(error.message);
  refresh(campaignId);
}

// Mark a task done (done = true) or un-mark it (done = false).
// name = the staff name, needed only when the task has "Require staff name".
// Called by app/campaigns/CampaignTaskDone.js. Returns { ok } or { error }.
export async function setCampaignTaskDone(id, campaignId, done, name = null) {
  const supabase = db();
  const doneBy = done ? String(name ?? '').trim().slice(0, 60) || null : null;
  if (done) {
    const { data: task, error: readError } = await supabase.from('campaign_tasks').select('*').eq('id', Number(id)).maybeSingle();
    if (readError) return { error: readError.message };
    if (task?.require_name && !doneBy) return { error: (await getT())('Please choose your name.') };
  }

  const { error } = await supabase
    .from('campaign_tasks')
    .update({ done: Boolean(done), done_by: doneBy, done_at: done ? new Date().toISOString() : null })
    .eq('id', Number(id));
  if (error) return { error: error.message };
  refresh(Number(campaignId));
  return { ok: true };
}

export async function deleteCampaignTask(formData) {
  const id = Number(formData.get('id'));
  const campaignId = Number(formData.get('campaign_id'));
  const { error } = await db().from('campaign_tasks').delete().eq('id', id);
  if (error) throw new Error(error.message);
  refresh(campaignId);
}