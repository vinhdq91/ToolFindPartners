import Link from 'next/link';
import { db } from '../../../lib/supabase';
import { createLandingPage } from '../actions';
import SettingsFields from '../SettingsFields';
import { getT } from '../../../lib/i18n-server';

export default async function NewLandingPage({ searchParams }) {
  const { error } = await searchParams;
  const t = await getT();
  const { data: partners } = await db().from('partners').select('id, name').order('name');

  return (
    <>
      <p><Link href="/landing">{t('← Back to landing pages')}</Link></p>
      <h1>{t('New landing page')}</h1>
      {error === 'title' && <p className="notice">{t('Please enter a page name.')}</p>}

      <form action={createLandingPage} className="card" style={{ maxWidth: 760 }}>
        <SettingsFields partners={partners ?? []} />
        <p className="hint">
          {t('The new page starts with all sections filled with example text. You can change, hide or move them in the editor.')}
        </p>
        <button type="submit" className="primary">{t('Create page')}</button>
      </form>
    </>
  );
}