import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '../../../lib/supabase';
import { saveLandingSettings, duplicateLandingPage, deleteLandingPage, deleteSignup } from '../actions';
import { vnDay, vnTime, shortDay } from '../../../lib/tasks';
import SettingsFields from '../SettingsFields';
import DeleteButton from '../DeleteButton';
import Editor from './Editor';
import LinkButtons from '../LinkButtons';
import { getLang } from '../../../lib/i18n-server';
import { makeT } from '../../../lib/i18n';

export default async function EditLandingPage({ params, searchParams }) {
  const { id } = await params;
  const { created, saved, error: formError } = await searchParams;
  const supabase = db();
  const lang = await getLang();
  const t = makeT(lang);

  const { data: page, error } = await supabase.from('landing_pages').select('*').eq('id', Number(id)).maybeSingle();
  if (error) return <p className="notice">{t('Database error:')} {error.message}</p>;
  if (!page) notFound();
  const { data: partners } = await supabase.from('partners').select('id, name').order('name');
  const partnerName = partners?.find((p) => p.id === page.partner_id)?.name ?? null;
  // If the sign-up table is not made yet, the page still works without the list
  const { data: signups, error: signupError } = await supabase
    .from('landing_signups')
    .select('*')
    .eq('page_id', page.id)
    .order('created_at', { ascending: false })
    .limit(500);
  const hasSignupSection = (page.blocks ?? []).some((b) => b.type === 'signup');

  return (
    <>
      <p><Link href="/landing">{t('← Back to landing pages')}</Link></p>
      <div className="page-head">
        <div>
          <h1>{page.title}</h1>
          <p className="hint" style={{ margin: 0 }}>
            /p/{page.slug} · {page.language === 'vi' ? 'Tiếng Việt' : 'English'}{page.theme?.alt_lang ? ` + ${page.theme.alt_lang === 'vi' ? 'Tiếng Việt' : 'English'}` : ''} ·{' '}
            {page.status === 'published' ? t('Published') : t('Draft')} · {t('{n} views', { n: page.view_count })}
          </p>
        </div>
        <div className="actions">
          <LinkButtons slug={page.slug} status={page.status} />
          <form action={duplicateLandingPage}>
            <input type="hidden" name="id" value={page.id} />
            <button type="submit">{t('Duplicate')}</button>
          </form>
          <form action={deleteLandingPage}>
            <input type="hidden" name="id" value={page.id} />
            <DeleteButton question={t('Delete "{title}"? This cannot be undone.', { title: page.title })} />
          </form>
        </div>
      </div>

      {created && <p className="notice ok">{t('Page created. Open a section below to change its text and photos.')}</p>}
      {page.status !== 'published' && !created && (
        <p className="notice">
          {t("This page is a Draft. Partners can't open its link yet. When it's ready, set Status to Published in Page settings. (Save your section changes first.)")}
        </p>
      )}
      {saved && <p className="notice ok">{t('Settings saved.')}</p>}
      {formError === 'title' && <p className="notice">{t('Please enter a page name.')}</p>}

      <details className="card" open={Boolean(saved || formError)}>
        <summary className="settings-summary">{t('Page settings (name, link, color, font, status)')}</summary>
        <form action={saveLandingSettings} style={{ marginTop: 16 }}>
          <input type="hidden" name="id" value={page.id} />
          <input type="hidden" name="language" value={page.language} />
          <SettingsFields page={page} partners={partners ?? []} showStatus showLanguage={false} />
          <p className="hint">
            {t('Save your section changes first: saving settings reloads the page.')}
          </p>
          <button type="submit" className="primary">{t('Save settings')}</button>
        </form>
      </details>

      {(hasSignupSection || signups?.length > 0) && (
        <details className="card" open={signups?.length > 0}>
          <summary className="settings-summary">{t('Sign-ups')} ({signupError ? '?' : signups.length})</summary>
          {signupError ? (
            <p className="notice" style={{ marginTop: 12 }}>{t('The sign-up list is not ready yet: run schema-step17.sql in Supabase.')}</p>
          ) : signups.length === 0 ? (
            <p className="hint" style={{ marginTop: 12 }}>{t('No sign-ups yet. They show here when customers fill in the form on the published page.')}</p>
          ) : (
            <>
              <p style={{ marginTop: 12 }}>
                <a href={`/landing/${page.id}/signups`} className="button">{t('⤓ Download for Excel (CSV)')}</a>
              </p>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr><th>{t('Date')}</th><th>{t('Event')}</th><th>{t('Name')}</th><th>{t('Phone')}</th><th>{t('Email')}</th><th>{t('People')}</th><th>{t('Note')}</th><th></th></tr>
                  </thead>
                  <tbody>
                    {signups.map((r) => (
                      <tr key={r.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>{shortDay(vnDay(r.created_at), lang)}, {vnTime(r.created_at)}</td>
                        <td>{r.event}</td>
                        <td>{r.name}</td>
                        <td><a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`}>{r.phone}</a></td>
                        <td>{r.email && <a href={`mailto:${r.email}`}>{r.email}</a>}</td>
                        <td>{r.people}</td>
                        <td style={{ whiteSpace: 'pre-line', maxWidth: 260 }}>{r.note}</td>
                        <td>
                          <form action={deleteSignup}>
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="page_id" value={page.id} />
                            <DeleteButton label={t('Delete')} question={t('Delete the sign-up of {name}?', { name: r.name })} />
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </details>
      )}

      <Editor page={page} partnerName={partnerName} />
    </>
  );
}