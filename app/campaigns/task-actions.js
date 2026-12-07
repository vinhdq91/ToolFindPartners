'use server';

// Server actions for the tasks inside a campaign: add, edit, tick done, remove.

import { revalidatePath } from 'next/cache';
import { db } from '../../lib/supabase';

function refresh(campaignId) {
  revalidatePath('/campaigns');
  revalidatePath(`/campaigns/${campaignId}`);
}

function readTask(formData) {
  const text = (name) => String(formData.get(name) ?? '').trim();
  return { title: text('title'), description: text('description') || null };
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

// Tick or untick a task. The form sends done = "1" or "0".
export async function toggleCampaignTask(formData) {
  const id = Number(formData.get('id'));
  const campaignId = Number(formData.get('campaign_id'));
  const done = String(formData.get('done')) === '1';

  const { error } = await db()
    .from('campaign_tasks')
    .update({ done, done_at: done ? new Date().toISOString() : null })
    .eq('id', id);
  if (error) throw new Error(error.message);
  refresh(campaignId);
}

export async function deleteCampaignTask(formData) {
  const id = Number(formData.get('id'));
  const campaignId = Number(formData.get('campaign_id'));
  const { error } = await db().from('campaign_tasks').delete().eq('id', id);
  if (error) throw new Error(error.message);
  refresh(campaignId);
}