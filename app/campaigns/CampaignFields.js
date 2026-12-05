// The form fields shared by "New campaign" and "Edit campaign".
import Link from 'next/link';
import { CAMPAIGN_KINDS, CAMPAIGN_STATUSES } from '../../lib/campaigns';

export default function CampaignFields({ campaign = {}, pages = [] }) {
  return (
    <>
      <div className="field">
        <label>Title *</label>
        <input name="title" required defaultValue={campaign.title ?? ''} placeholder="e.g. Christmas sale, 20% off" />
      </div>

      <div className="grid2">
        <div className="field">
          <label>Type</label>
          <select name="kind" defaultValue={campaign.kind ?? 'sale'}>
            {Object.entries(CAMPAIGN_KINDS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Status</label>
          <select name="status" defaultValue={campaign.status ?? 'draft'}>
            {Object.entries(CAMPAIGN_STATUSES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid2">
        <div className="field">
          <label>Start date</label>
          <input name="start_date" type="date" defaultValue={campaign.start_date ?? ''} />
        </div>
        <div className="field">
          <label>End date</label>
          <input name="end_date" type="date" defaultValue={campaign.end_date ?? ''} />
        </div>
      </div>

      <div className="field">
        <label>Content</label>
        <textarea
          name="content"
          rows={8}
          defaultValue={campaign.content ?? ''}
          placeholder="What is this campaign? The offer, the rules, and the message for partners and guests."
        />
      </div>

      <div className="field">
        <label>Landing page (optional)</label>
        <select name="landing_page_id" defaultValue={campaign.landing_page_id ?? ''}>
          <option value="">No landing page</option>
          {pages.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}{p.status === 'published' ? '' : ' (Draft)'}
            </option>
          ))}
        </select>
        <p className="hint">
          Landing pages are made in the Landing pages tab. A Draft page cannot be opened by partners until you publish it.{' '}
          <Link href="/landing/new">Create a new landing page</Link>
        </p>
      </div>
    </>
  );
}