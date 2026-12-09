import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getSettings, saveSettings, SETTING_KEYS } from '../../lib/settings';
import { addStaff, renameStaff, deleteStaff } from './staff-actions';
import DeleteButton from '../landing/DeleteButton';
import { getT } from '../../lib/i18n-server';

const STAFF_MESSAGES = {
  added: ['ok', 'Name added.'],
  saved: ['ok', 'Name saved.'],
  deleted: ['ok', 'Name deleted.'],
  empty: ['', 'Please write a name.'],
  exists: ['', 'This name is already in the list.'],
  missing: ['', 'That name was not found. The list is refreshed.'],
};

async function save(formData) {
  'use server';
  const text = (name) => String(formData.get(name) ?? '').trim();
  await saveSettings({
    [SETTING_KEYS.workshopInfo]: text('workshop_info'),
    [SETTING_KEYS.landingUrl]: text('landing_url'),
  });
  revalidatePath('/groups');
  revalidatePath('/tasks');
  revalidatePath('/campaigns', 'layout');
  redirect('/settings?saved=1');
}

export default async function SettingsPage({ searchParams }) {
  const { saved, staff } = await searchParams;
  const staffMessage = STAFF_MESSAGES[staff];
  const settings = await getSettings();
  const t = await getT();

  return (
    <>
      <h1>{t('Settings')}</h1>
      {saved && <p className="notice ok">{t('Settings saved.')}</p>}

      <form action={save} className="card" style={{ maxWidth: 820 }}>
        <div className="field">
          <label>{t('About our workshop (the AI only uses these facts when writing posts)')}</label>
          <textarea
            name="workshop_info"
            rows={14}
            defaultValue={settings.workshopInfo}
            placeholder={`Workshop name: ...
Address: ..., Hoi An
Zalo / phone: ...
What we make: custom photo magnets from guests' own travel photos, ready in ... minutes
Price for guests: ...
For partners: gift orders at ... / referral: we share ...% of each order
Free sample for partners: yes/no`}
          />
          <p className="hint">{t('Write real facts only. If a price or commission is not here, the AI will not mention one.')}</p>
        </div>

        <div className="field">
          <label>{t('Main landing page link (added to posts, with a tag to see which group sent visitors)')}</label>
          <input name="landing_url" defaultValue={settings.landingUrl} placeholder="https://your-app.vercel.app/p/workshop" />
        </div>

        <button type="submit" className="primary">{t('Save settings')}</button>
      </form>

      <div className="card" id="staff" style={{ maxWidth: 820 }}>
        <h2>{t('Staff names ({n})', { n: settings.staffNames.length })}</h2>
        <p className="hint">
          {t('Staff choose their name to mark a task done (only tasks with "Require staff name" ticked). The names are also used for "Posted by" on the Facebook groups page. Changing or deleting a name does not change tasks that were already done.')}
        </p>
        {staffMessage && <p className={`notice ${staffMessage[0]}`}>{t(staffMessage[1])}</p>}

        {settings.staffNames.length === 0 && <p>{t('No staff names yet. Add the first one below.')}</p>}
        {settings.staffNames.map((name) => (
          <div key={name} className="tm-item" style={{ alignItems: 'center' }}>
            <form action={renameStaff} className="actions" style={{ flex: 1 }}>
              <input type="hidden" name="old_name" value={name} />
              <input name="name" required maxLength={60} defaultValue={name} aria-label={t('Name of {name}', { name })} style={{ flex: '1 1 220px' }} />
              <button type="submit">{t('Save')}</button>
            </form>
            <form action={deleteStaff}>
              <input type="hidden" name="old_name" value={name} />
              <DeleteButton label={t('Delete')} question={t('Delete "{name}" from the staff list?', { name })} />
            </form>
          </div>
        ))}

        <form action={addStaff} className="actions" style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #eef0f3' }}>
          <input name="name" required maxLength={60} placeholder={t('New staff name, e.g. Lan')} style={{ flex: '1 1 220px' }} />
          <button type="submit" className="primary">{t('+ Add name')}</button>
        </form>
      </div>
    </>
  );
}