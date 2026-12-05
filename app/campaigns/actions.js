'use server';

// Server actions for campaigns: create, save, delete.

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '../../lib/supabase';
import { CAMPAIGN_KINDS, CAMPAIGN_STATUSES } from '../../lib/campaigns';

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
    landing_page_id: Number(text('landing_page_id')) || null,
  };
}

// Returns the name of the problem, or null
function check(campaign) {
  if (!campaign.title) return 'title';
  if (campaign.start_date && campaign.end_date && campaign.end_date < campaign.start_date) return 'dates';
  return null;
}

export async function createCampaign(formData) {
  const campaign = readForm(formData);
  const problem = check(campaign);
  if (problem) redirect(`/campaigns/new?error=${problem}`);

  const { data, error } = await db().from('campaigns').insert(campaign).select('id').single();
  if (error) throw new Error(error.message);
  revalidatePath('/campaigns');
  redirect(`/campaigns/${data.id}?created=1`);
}

export async function updateCampaign(formData) {
  const id = Number(formData.get('id'));
  const campaign = readForm(formData);
  const problem = check(campaign);
  if (problem) redirect(`/campaigns/${id}?error=${problem}`);

  const { error } = await db()
    .from('campaigns')
    .update({ ...campaign, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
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