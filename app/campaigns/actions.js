'use server';

// Server actions for campaigns: create, save, delete, review, end.

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '../../lib/supabase';
import { CAMPAIGN_KINDS, CAMPAIGN_STATUSES, clampPercent } from '../../lib/campaigns';

function readForm(formData) {
  const text = (name) => String(formData.get(name) ?? '').trim();
  const date = (name) => (/^\d{4}-\d{2}-\d{2}$/.test(text(name)) ? text(name) : null);
  const kind = text('kind');
  const status = text('status');
  return {
    title: text('title'),
    kind: Object.hasOwn(CAMPAIGN_KINDS, kind) ? kind : 'other',
    content: text('content') || null,
    start_date: date('start_date'),
    end_date: date('end_date'),
    status: Object.hasOwn(CAMPAIGN_STATUSES, status) ? status : 'draft',
  };
}

// The landing pages that were ticked
function readPageIds(formData) {
  return [...new Set(formData.getAll('landing_page_ids').map(Number).filter(Boolean))];
}

// Returns the name of the problem, or null
function check(campaign) {
  if (!campaign.title) return 'title';
  if (campaign.start_date && campaign.end_date && campaign.end_date < campaign.start_date) return 'dates';
  return null;
}

// Make the landing pages of a campaign exactly the ticked ones
async function savePages(supabase, campaignId, ids) {
  if (ids.length) {
    const rows = ids.map((id) => ({ campaign_id: campaignId, landing_page_id: id }));
    const { error } = await supabase
      .from('campaign_landing_pages')
      .upsert(rows, { onConflict: 'campaign_id,landing_page_id', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  }
  let remove = supabase.from('campaign_landing_pages').delete().eq('campaign_id', campaignId);
  if (ids.length) remove = remove.not('landing_page_id', 'in', `(${ids.join(',')})`);
  const { error } = await remove;
  if (error) throw new Error(error.message);
}

export async function createCampaign(formData) {
  const campaign = readForm(formData);
  const problem = check(campaign);
  if (problem) redirect(`/campaigns/new?error=${problem}`);

  const supabase = db();
  const { data, error } = await supabase.from('campaigns').insert(campaign).select('id').single();
  if (error) throw new Error(error.message);
  await savePages(supabase, data.id, readPageIds(formData));
  revalidatePath('/campaigns');
  redirect(`/campaigns/${data.id}?created=1`);
}

export async function updateCampaign(formData) {
  const id = Number(formData.get('id'));
  const campaign = readForm(formData);
  const problem = check(campaign);
  if (problem) redirect(`/campaigns/${id}?error=${problem}`);

  const supabase = db();
  const { error } = await supabase
    .from('campaigns')
    .update({ ...campaign, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
  await savePages(supabase, id, readPageIds(formData));
  revalidatePath('/campaigns');
  revalidatePath(`/campaigns/${id}`);
  redirect(`/campaigns/${id}?saved=1`);
}

export async function deleteCampaign(formData) {
  const id = Number(formData.get('id'));
  const { error } = await db().from('campaigns').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/campaigns');
  redirect('/campaigns?deleted=1');
}

// Save the review: results, lessons and the success percent
export async function saveReview(formData) {
  const id = Number(formData.get('id'));
  const text = (name) => String(formData.get(name) ?? '').trim() || null;
  const review = {
    result_text: text('result_text'),
    lessons: text('lessons'),
    success_percent: clampPercent(formData.get('success_percent')),
  };
  const hasContent = review.result_text || review.lessons || review.success_percent !== null;

  const { error } = await db()
    .from('campaigns')
    .update({ ...review, reviewed_at: hasContent ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/campaigns');
  revalidatePath(`/campaigns/${id}`);
  redirect(`/campaigns/${id}?reviewed=1`);
}

// A shortcut: set the status to Ended, so the review box opens
export async function endCampaign(formData) {
  const id = Number(formData.get('id'));
  const { error } = await db()
    .from('campaigns')
    .update({ status: 'ended', updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/campaigns');
  revalidatePath(`/campaigns/${id}`);
  redirect(`/campaigns/${id}?ended=1`);
}