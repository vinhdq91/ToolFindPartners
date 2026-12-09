import Link from 'next/link';
import { db } from '../../lib/supabase';
import { duplicateLandingPage, deleteLandingPage } from './actions';
import DeleteButton from './DeleteButton';
import LinkButtons from './LinkButtons';
import { getLang } from '../../lib/i18n-server';
import { makeT, dateLocale } from '../../lib/i18n';

function formatDate(value, lang) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString(dateLocale(lang), { day: 'numeric', month: 'short', year: 'numeric' });
}

export default async function LandingList({ searchParams }) {
  const { deleted } = await searchParams;
  const lang = await getLang();
  const t = makeT(lang);
  const { data: pages, error } = await db()
    .from('landing_pages')
    .select('id, title, slug, language, status, view_count, last_viewed_at, updated_at, theme, partners(name)')
    .order('updated_at', { ascending: false });
  if (error) return <p className="notice">{t('Database error:')} {error.message}</p>;

  return (
    <>
      <div className="page-head">
        <h1>{t('Landing pages')}</h1>
        <Link href="/landing/new" className="button primary">{t('+ New landing page')}</Link>
      </div>
      {deleted && <p className="notice ok">{t('Page deleted.')}</p>}

      {pages.length === 0 ? (
        <div className="card">
          <p>{t('No landing pages yet.')}</p>
          <p className="hint">{t('Make one page about the workshop first. Later you can duplicate it for a single partner.')}</p>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{t('Page')}</th>
              <th>{t('Link')}</th>
              <th>{t('Language')}</th>
              <th>{t('Status')}</th>
              <th>{t('Views')}</th>
              <th>{t('Updated')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {pages.map((p) => (
              <tr key={p.id}>
                <td>
                  <span className="color-dot" style={{ background: p.theme?.color }} />
                  <Link href={`/landing/${p.id}`}>{p.title}</Link>
                  {p.partners?.name && <div className="hint">{t('For:')} {p.partners.name}</div>}
                </td>
                <td><code>/p/{p.slug}</code></td>
                <td>{p.language === 'vi' ? 'Tiếng Việt' : 'English'}</td>
                <td><span className={`badge ${p.status === 'published' ? 'partner' : ''}`}>{p.status === 'published' ? t('Published') : t('Draft')}</span></td>
                <td>
                  {p.view_count}
                  {p.last_viewed_at && <div className="hint">{t('Last:')} {formatDate(p.last_viewed_at, lang)}</div>}
                </td>
                <td>{formatDate(p.updated_at, lang)}</td>
                <td>
                  <div className="actions">
                    <Link href={`/landing/${p.id}`} className="button">{t('Edit')}</Link>
                    <LinkButtons slug={p.slug} status={p.status} />
                    <form action={duplicateLandingPage}>
                      <input type="hidden" name="id" value={p.id} />
                      <button type="submit">{t('Duplicate')}</button>
                    </form>
                    <form action={deleteLandingPage}>
                      <input type="hidden" name="id" value={p.id} />
                      <DeleteButton question={t('Delete "{title}"? This cannot be undone.', { title: p.title })} />
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}