import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { vnDay } from '../../../lib/tasks';
import { CAMPAIGN_KINDS, CAMPAIGN_STATUSES, STATUS_BADGE, durationText, daysLeftText, dateWarning } from '../../../lib/campaigns';
import { updateCampaign, deleteCampaign } from '../actions';
import CampaignFields from '../CampaignFields';
import DeleteButton from '../../landing/DeleteButton';
import LinkButtons from '../../landing/LinkButtons';

const ERRORS = {
  title: 'Please enter a title.',
  dates: 'The end date must be the same day as the start date, or after it.',
};

export default async function EditCampaignPage({ params, searchParams }) {
  await connection();
  const { id } = await params;
  const { created, saved, error: formError } = await searchParams;
  const supabase = db();

  const { data: campaign, error } = await supabase
    .from('campaigns')
    .select('*, landing_pages(id, title, slug, status)')
    .eq('id', Number(id))
    .maybeSingle();
  if (error) return <p className="notice">Database error: {error.message}</p>;
  if (!campaign) notFound();

  const { data: pages } = await supabase.from('landing_pages').select('id, title, status').order('title');
  const today = vnDay();
  const page = campaign.landing_pages;
  const warning = dateWarning(campaign, today);
  const left = daysLeftText(campaign, today);

  return (
    <>
      <p><Link href="/campaigns">← Back to campaigns</Link></p>
      <div className="page-head">
        <div>
          <h1>{campaign.title}</h1>
          <p className="hint" style={{ margin: 0 }}>
            {CAMPAIGN_KINDS[campaign.kind] ?? campaign.kind} · {durationText(campaign.start_date, campaign.end_date)}
            {left && ` · ${left}`} ·{' '}
            <span className={`badge ${STATUS_BADGE[campaign.status] ?? ''}`}>
              {CAMPAIGN_STATUSES[campaign.status] ?? campaign.status}
            </span>
          </p>
        </div>
        <form action={deleteCampaign}>
          <input type="hidden" name="id" value={campaign.id} />
          <DeleteButton question={`Delete "${campaign.title}"? This cannot be undone. The landing page is not deleted.`} />
        </form>
      </div>

      {created && <p className="notice ok">Campaign created.</p>}
      {saved && <p className="notice ok">Campaign saved.</p>}
      {formError && <p className="notice">{ERRORS[formError] ?? 'Something went wrong.'}</p>}
      {warning && <p className="notice">{warning}</p>}

      <div className="grid2">
        <form action={updateCampaign} className="card">
          <input type="hidden" name="id" value={campaign.id} />
          <CampaignFields campaign={campaign} pages={pages ?? []} />
          <button type="submit" className="primary">Save campaign</button>
        </form>

        <div className="card">
          <h2>Landing page</h2>
          {page ? (
            <>
              <p><strong>{page.title}</strong></p>
              <p className="hint">
                /p/{page.slug} · {page.status === 'published' ? 'Published' : 'Draft: partners cannot open it yet'}
              </p>
              <div className="actions">
                <Link href={`/landing/${page.id}`} className="button">Edit landing page</Link>
                <LinkButtons slug={page.slug} status={page.status} />
              </div>
            </>
          ) : (
            <>
              <p className="muted">No landing page is connected.</p>
              <p className="hint">Choose one in the form, or make a new one in the Landing pages tab.</p>
              <Link href="/landing/new" className="button">+ New landing page</Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}