import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { createCampaign } from '../actions';
import CampaignFields from '../CampaignFields';
import { getLang } from '../../../lib/i18n-server';
import { makeT } from '../../../lib/i18n';

const ERRORS = {
  title: 'Please enter a title.',
  dates: 'The end date must be the same day as the start date, or after it.',
};

export default async function NewCampaignPage({ searchParams }) {
  await connection();
  const t = makeT(await getLang());
  const { error } = await searchParams;
  const { data: pages } = await db().from('landing_pages').select('id, title, status').order('title');

  return (
    <>
      <p><Link href="/campaigns">{t('← Back to campaigns')}</Link></p>
      <h1>{t('New campaign')}</h1>
      {error && <p className="notice">{t(ERRORS[error] ?? 'Something went wrong.')}</p>}

      <form action={createCampaign} className="card" style={{ maxWidth: 760 }}>
        <CampaignFields pages={pages ?? []} />
        <button type="submit" className="primary">{t('Create campaign')}</button>
      </form>
    </>
  );
}