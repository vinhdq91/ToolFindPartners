import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../lib/supabase';
import { vnDay } from '../../lib/tasks';
import {
  CAMPAIGN_KINDS,
  CAMPAIGN_STATUSES,
  STATUS_BADGE,
  durationText,
  daysLeftText,
  dateWarning,
} from '../../lib/campaigns';
import { deleteCampaign } from './actions';
import DeleteButton from '../landing/DeleteButton';
import LinkButtons from '../landing/LinkButtons';

export default async function CampaignsPage({ searchParams }) {
  await connection(); // always show fresh data
  const { status: statusParam = 'all', deleted } = await searchParams;
  const status = Object.hasOwn(CAMPAIGN_STATUSES, statusParam) ? statusParam : 'all';
  const today = vnDay();

  const { data: campaigns, error } = await db()
    .from('campaigns')
    .select('*, landing_pages(id, title, slug, status)')
    .order('start_date', { ascending: false, nullsFirst: true })
    .order('id', { ascending: false });
  if (error) return <p className="notice">Database error: {error.message}</p>;

  const shown = status === 'all' ? campaigns : campaigns.filter((c) => c.status === status);
  const count = (s) => campaigns.filter((c) => c.status === s).length;

  return (
    <>
      <div className="page-head">
        <h1>Campaigns</h1>
        <Link href="/campaigns/new" className="button primary">+ New campaign</Link>
      </div>
      {deleted && <p className="notice ok">Campaign deleted.</p>}

      <div className="filters">
        <Link href="/campaigns" className={`button ${status === 'all' ? 'primary' : ''}`}>
          All ({campaigns.length})
        </Link>
        {Object.entries(CAMPAIGN_STATUSES).map(([value, label]) => (
          <Link
            key={value}
            href={`/campaigns?status=${value}`}
            className={`button ${status === value ? 'primary' : ''}`}
          >
            {label} ({count(value)})
          </Link>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="card">
          <p>{campaigns.length === 0 ? 'No campaigns yet.' : 'No campaigns with this status.'}</p>
          {campaigns.length === 0 && (
            <p className="hint">
              Make a campaign for a sale, a challenge or an event. You can connect a landing page to it.
            </p>
          )}
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Campaign</th>
              <th>Dates</th>
              <th>Status</th>
              <th>Landing page</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => {
              const page = c.landing_pages;
              const warning = dateWarning(c, today);
              const left = daysLeftText(c, today);
              return (
                <tr key={c.id}>
                  <td>
                    <Link href={`/campaigns/${c.id}`}>{c.title}</Link>
                    <div className="hint">{CAMPAIGN_KINDS[c.kind] ?? c.kind}</div>
                    {c.content && (
                      <div className="hint">{c.content.length > 110 ? c.content.slice(0, 110) + '...' : c.content}</div>
                    )}
                  </td>
                  <td>
                    {durationText(c.start_date, c.end_date)}
                    {left && <div className="hint">{left}</div>}
                  </td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[c.status] ?? ''}`}>
                      {CAMPAIGN_STATUSES[c.status] ?? c.status}
                    </span>
                    {warning && <div className="hint" style={{ color: '#b42318' }}>{warning}</div>}
                  </td>
                  <td>
                    {page ? (
                      <>
                        <Link href={`/landing/${page.id}`}>{page.title}</Link>
                        {page.status !== 'published' && (
                          <div className="hint">Still a Draft: partners cannot open it</div>
                        )}
                        <div className="actions" style={{ marginTop: 6 }}>
                          <LinkButtons slug={page.slug} status={page.status} />
                        </div>
                      </>
                    ) : (
                      <span className="muted">None</span>
                    )}
                  </td>
                  <td>
                    <div className="actions">
                      <Link href={`/campaigns/${c.id}`} className="button">Edit</Link>
                      <form action={deleteCampaign}>
                        <input type="hidden" name="id" value={c.id} />
                        <DeleteButton question={`Delete "${c.title}"? This cannot be undone. The landing page is not deleted.`} />
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}