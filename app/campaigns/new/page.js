import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { createCampaign } from '../actions';
import CampaignFields from '../CampaignFields';

const ERRORS = {
  title: 'Please enter a title.',
  dates: 'The end date must be the same day as the start date, or after it.',
};

export default async function NewCampaignPage({ searchParams }) {
  await connection();
  const { error } = await searchParams;
  const { data: pages } = await db().from('landing_pages').select('id, title, status').order('title');

  return (
    <>
      <p><Link href="/campaigns">← Back to campaigns</Link></p>
      <h1>New campaign</h1>
      {error && <p className="notice">{ERRORS[error] ?? 'Something went wrong.'}</p>}

      <form action={createCampaign} className="card" style={{ maxWidth: 760 }}>
        <CampaignFields pages={pages ?? []} />
        <button type="submit" className="primary">Create campaign</button>
      </form>
    </>
  );
}