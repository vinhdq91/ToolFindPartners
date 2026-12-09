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
  isOver,
} from '../../lib/campaigns';
import { deleteCampaign } from './actions';
import DeleteButton from '../landing/DeleteButton';
import { getLang } from '../../lib/i18n-server';
import { makeT } from '../../lib/i18n';

export default async function CampaignsPage({ searchParams }) {
  await connection(); // always show fresh data
  const lang = await getLang();
  const t = makeT(lang);
  const { status: statusParam = 'all', deleted } = await searchParams;
  const status = Object.hasOwn(CAMPAIGN_STATUSES, statusParam) ? statusParam : 'all';
  const today = vnDay();

  const { data: campaigns, error } = await db()
    .from('campaigns')
    .select('*, campaign_landing_pages(landing_pages(id, title, slug, status))')
    .order('start_date', { ascending: false, nullsFirst: true })
    .order('id', { ascending: false });
  if (error) return <p className="notice">{t('Database error:')} {error.message}</p>;

  // Task progress of each campaign (if the task table is not made yet, this stays empty)
  const { data: taskRows } = await db().from('campaign_tasks').select('campaign_id, done');
  const taskStats = new Map();
  for (const row of taskRows ?? []) {
    const stat = taskStats.get(row.campaign_id) ?? { total: 0, done: 0 };
    stat.total += 1;
    if (row.done) stat.done += 1;
    taskStats.set(row.campaign_id, stat);
  }

  const shown = status === 'all' ? campaigns : campaigns.filter((c) => c.status === status);
  const count = (s) => campaigns.filter((c) => c.status === s).length;

  return (
    <>
      <div className="page-head">
        <h1>{t('Campaigns')}</h1>
        <Link href="/campaigns/new" className="button primary">{t('+ New campaign')}</Link>
      </div>
      {deleted && <p className="notice ok">{t('Campaign deleted.')}</p>}

      <div className="filters">
        <Link href="/campaigns" className={`button ${status === 'all' ? 'primary' : ''}`}>
          {t('All ({n})', { n: campaigns.length })}
        </Link>
        {Object.entries(CAMPAIGN_STATUSES).map(([value, label]) => (
          <Link
            key={value}
            href={`/campaigns?status=${value}`}
            className={`button ${status === value ? 'primary' : ''}`}
          >
            {t(label)} ({count(value)})
          </Link>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="card">
          <p>{campaigns.length === 0 ? t('No campaigns yet.') : t('No campaigns with this status.')}</p>
          {campaigns.length === 0 && (
            <p className="hint">
              {t('Make a campaign for a sale, a challenge or an event. You can add landing pages to it, and write a review when it ends.')}
            </p>
          )}
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{t('Campaign')}</th>
              <th>{t('Dates')}</th>
              <th>{t('Status')}</th>
              <th>{t('Landing pages')}</th>
              <th>{t('Success')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => {
              const pages = (c.campaign_landing_pages ?? []).map((x) => x.landing_pages).filter(Boolean);
              const warning = dateWarning(c, today, lang);
              const left = daysLeftText(c, today, lang);
              const rated = c.success_percent !== null && c.success_percent !== undefined;
              return (
                <tr key={c.id}>
                  <td>
                    <Link href={`/campaigns/${c.id}`}>{c.title}</Link>
                    <div className="hint">{CAMPAIGN_KINDS[c.kind] ? t(CAMPAIGN_KINDS[c.kind]) : c.kind}</div>
                    {taskStats.get(c.id) && (
                      <div className="hint">{t('Tasks: {done} of {total} done', { done: taskStats.get(c.id).done, total: taskStats.get(c.id).total })}</div>
                    )}
                    {c.content && (
                      <div className="hint">{c.content.length > 110 ? c.content.slice(0, 110) + '...' : c.content}</div>
                    )}
                  </td>
                  <td>
                    {durationText(c.start_date, c.end_date, lang)}
                    {left && <div className="hint">{left}</div>}
                  </td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[c.status] ?? ''}`}>
                      {CAMPAIGN_STATUSES[c.status] ? t(CAMPAIGN_STATUSES[c.status]) : c.status}
                    </span>
                    {warning && <div className="hint" style={{ color: '#b42318' }}>{warning}</div>}
                  </td>
                  <td>
                    {pages.length === 0 ? (
                      <span className="muted">{t('None')}</span>
                    ) : (
                      pages.map((p) => (
                        <div key={p.id}>
                          <Link href={`/landing/${p.id}`}>{p.title}</Link>
                          {p.status !== 'published' && <span className="hint"> ({t('Draft')})</span>}
                        </div>
                      ))
                    )}
                  </td>
                  <td>
                    {rated ? (
                      <>
                        <strong>{c.success_percent}%</strong>
                        <div style={{ width: 110, height: 8, background: '#eef0f3', borderRadius: 999, overflow: 'hidden', marginTop: 4 }}>
                          <div style={{ width: `${c.success_percent}%`, height: '100%', background: '#1a7f37' }} />
                        </div>
                      </>
                    ) : isOver(c, today) ? (
                      <Link href={`/campaigns/${c.id}#review`} style={{ color: '#9a6700' }}>{t('Write the review')}</Link>
                    ) : (
                      <span className="muted">-</span>
                    )}
                  </td>
                  <td>
                    <div className="actions">
                      <Link href={`/campaigns/${c.id}`} className="button">{t('Edit')}</Link>
                      <form action={deleteCampaign}>
                        <input type="hidden" name="id" value={c.id} />
                        <DeleteButton question={t('Delete "{title}"? This cannot be undone. The landing pages are not deleted.', { title: c.title })} />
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