import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { vnDay } from '../../../lib/tasks';
import { getSettings } from '../../../lib/settings';
import {
  CAMPAIGN_KINDS,
  CAMPAIGN_STATUSES,
  STATUS_BADGE,
  durationText,
  daysLeftText,
  dateWarning,
  isOver,
  formatDate,
} from '../../../lib/campaigns';
import { updateCampaign, deleteCampaign, saveReview, endCampaign } from '../actions';
import CampaignFields from '../CampaignFields';
import SuccessInput from '../SuccessInput';
import CampaignTasks from '../CampaignTasks';
import DeleteButton from '../../landing/DeleteButton';
import LinkButtons from '../../landing/LinkButtons';

const ERRORS = {
  title: 'Please enter a title.',
  dates: 'The end date must be the same day as the start date, or after it.',
};

export default async function EditCampaignPage({ params, searchParams }) {
  await connection();
  const { id } = await params;
  const { created, saved, reviewed, ended, error: formError } = await searchParams;
  const supabase = db();

  const { data: campaign, error } = await supabase
    .from('campaigns')
    .select('*, campaign_landing_pages(landing_pages(id, title, slug, status))')
    .eq('id', Number(id))
    .maybeSingle();
  if (error) return <p className="notice">Database error: {error.message}</p>;
  if (!campaign) notFound();

  const { data: allPages } = await supabase.from('landing_pages').select('id, title, status').order('title');
  // If the task table is not made yet, the page still works with an empty list
  const { data: taskRows } = await supabase
    .from('campaign_tasks')
    .select('*')
    .eq('campaign_id', campaign.id)
    .order('sort_order')
    .order('id');
  const settings = await getSettings().catch(() => ({ staffNames: [] }));
  const today = vnDay();
  const pages = (campaign.campaign_landing_pages ?? []).map((x) => x.landing_pages).filter(Boolean);
  const warning = dateWarning(campaign, today);
  const left = daysLeftText(campaign, today);
  const over = isOver(campaign, today);
  const rated = campaign.success_percent !== null && campaign.success_percent !== undefined;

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
            {rated && ` · Success ${campaign.success_percent}%`}
          </p>
        </div>
        <form action={deleteCampaign}>
          <input type="hidden" name="id" value={campaign.id} />
          <DeleteButton question={`Delete "${campaign.title}"? This cannot be undone. The landing pages are not deleted.`} />
        </form>
      </div>

      {created && <p className="notice ok">Campaign created.</p>}
      {saved && <p className="notice ok">Campaign saved.</p>}
      {ended && <p className="notice ok">Campaign ended. You can write the review below.</p>}
      {reviewed && <p className="notice ok">Review saved.</p>}
      {formError && <p className="notice">{ERRORS[formError] ?? 'Something went wrong.'}</p>}
      {warning && <p className="notice">{warning}</p>}

      <div className="grid2">
        <form action={updateCampaign} className="card">
          <input type="hidden" name="id" value={campaign.id} />
          <CampaignFields campaign={campaign} pages={allPages ?? []} selectedIds={pages.map((p) => p.id)} />
          <button type="submit" className="primary">Save campaign</button>
        </form>

        <div className="card">
          <h2>Landing pages ({pages.length})</h2>
          {pages.length === 0 ? (
            <>
              <p className="muted">No landing pages in this campaign.</p>
              <p className="hint">Tick some in the form on the left, or make a new one in the Landing pages tab.</p>
            </>
          ) : (
            pages.map((p) => (
              <div key={p.id} style={{ padding: '10px 0', borderTop: '1px solid #eef0f3' }}>
                <strong>{p.title}</strong>
                <p className="hint" style={{ margin: '2px 0 8px' }}>
                  /p/{p.slug} · {p.status === 'published' ? 'Published' : 'Draft: partners cannot open it yet'}
                </p>
                <div className="actions">
                  <Link href={`/landing/${p.id}`} className="button">Edit page</Link>
                  <LinkButtons slug={p.slug} status={p.status} />
                </div>
              </div>
            ))
          )}
          <div style={{ marginTop: 12 }}>
            <Link href="/landing/new" className="button">+ New landing page</Link>
          </div>
        </div>
      </div>

      <CampaignTasks campaignId={campaign.id} tasks={taskRows ?? []} staffNames={settings.staffNames} />

      <div id="review">
        {over ? (
          <form action={saveReview} className="card">
            <input type="hidden" name="id" value={campaign.id} />
            <h2>Review</h2>
            <p className="hint">
              The campaign is over. Write what happened and what you learned, so the next campaign is better.
            </p>

            <div className="field">
              <label>Results: what happened? (orders, replies, new partners, visits...)</label>
              <textarea name="result_text" rows={5} defaultValue={campaign.result_text ?? ''} />
            </div>
            <div className="field">
              <label>Lessons: what worked, what did not, and what to do next time</label>
              <textarea name="lessons" rows={5} defaultValue={campaign.lessons ?? ''} />
            </div>

            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 13, color: '#59636e', marginBottom: 6 }}>
                How successful was it? 0% = failed, 100% = reached the goal completely.
              </div>
              <SuccessInput defaultValue={campaign.success_percent} />
            </div>

            <div className="actions">
              <button type="submit" className="primary">Save review</button>
              {campaign.reviewed_at && <span className="hint">Last saved {formatDate(campaign.reviewed_at)}</span>}
            </div>
          </form>
        ) : (
          <div className="card">
            <h2>Review</h2>
            <p className="muted">
              The review opens when the campaign ends: when the status is Ended, or after the end date.
            </p>
            <form action={endCampaign}>
              <input type="hidden" name="id" value={campaign.id} />
              <button type="submit">Mark as ended now</button>
            </form>
          </div>
        )}
      </div>
    </>
  );
}