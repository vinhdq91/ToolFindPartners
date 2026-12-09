// The form fields shared by "New campaign" and "Edit campaign".
// A campaign can include many landing pages: tick the ones you want.
import Link from 'next/link';
import { CAMPAIGN_KINDS, CAMPAIGN_STATUSES } from '../../lib/campaigns';
import { getT } from '../../lib/i18n-server';

export default async function CampaignFields({ campaign = {}, pages = [], selectedIds = [] }) {
  const t = await getT();
  return (
    <>
      <div className="field">
        <label>{t('Title *')}</label>
        <input name="title" required defaultValue={campaign.title ?? ''} placeholder={t('e.g. Christmas sale, 20% off')} />
      </div>

      <div className="grid2">
        <div className="field">
          <label>{t('Type')}</label>
          <select name="kind" defaultValue={campaign.kind ?? 'sale'}>
            {Object.entries(CAMPAIGN_KINDS).map(([value, label]) => (
              <option key={value} value={value}>{t(label)}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>{t('Status')}</label>
          <select name="status" defaultValue={campaign.status ?? 'draft'}>
            {Object.entries(CAMPAIGN_STATUSES).map(([value, label]) => (
              <option key={value} value={value}>{t(label)}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid2">
        <div className="field">
          <label>{t('Start date')}</label>
          <input name="start_date" type="date" defaultValue={campaign.start_date ?? ''} />
        </div>
        <div className="field">
          <label>{t('End date')}</label>
          <input name="end_date" type="date" defaultValue={campaign.end_date ?? ''} />
        </div>
      </div>

      <div className="field">
        <label>{t('Content')}</label>
        <textarea
          name="content"
          rows={8}
          defaultValue={campaign.content ?? ''}
          placeholder={t('What is this campaign? The offer, the rules, and the message for partners and guests.')}
        />
      </div>

      {/* Not inside "field", so the check boxes keep their normal size */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 13, color: '#59636e', marginBottom: 4 }}>{t('Landing pages (optional, tick as many as you want)')}</div>
        {pages.length === 0 ? (
          <p className="hint">{t('You have no landing pages yet.')}</p>
        ) : (
          <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid #cdd3da', borderRadius: 6, padding: '6px 12px', background: '#fff' }}>
            {pages.map((p) => (
              <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0', cursor: 'pointer', fontSize: 14, color: '#1f2328' }}>
                <input
                  type="checkbox"
                  name="landing_page_ids"
                  value={p.id}
                  defaultChecked={selectedIds.includes(p.id)}
                  style={{ width: 18, height: 18, flex: 'none' }}
                />
                <span>
                  {p.title}
                  {p.status === 'published' ? '' : <span className="hint"> ({t('Draft')})</span>}
                </span>
              </label>
            ))}
          </div>
        )}
        <p className="hint">
          {t('Landing pages are made in the Landing pages tab. A Draft page cannot be opened by partners until you publish it.')}{' '}
          <Link href="/landing/new">{t('Create a new landing page')}</Link>
        </p>
      </div>
    </>
  );
}