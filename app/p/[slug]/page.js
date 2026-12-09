// The public landing page that partners open: /p/<link-name>
//
// - Only "Published" pages are shown to everyone.
// - Add ?preview=1 to see a Draft page (used by the buttons in the app). Preview visits are not counted.
// - Add &print=1 to open the print window at once (the "PDF" button in the app).
// - Pages with two languages show a VI / EN switch. ?lang=en or ?lang=vi picks the language;
//   without it the page shows in its main language.

import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { db } from '../../../lib/supabase';
import { localizeBlock, shownLanguage } from '../../../lib/landing';
import { getT } from '../../../lib/i18n-server';
import LandingRender from '../../../components/LandingRender';
import PageTools from './PageTools';
import Motion from '../../../components/landing/Motion';

async function loadPage(slug) {
  const { data, error } = await db()
    .from('landing_pages')
    .select('id, title, slug, language, theme, blocks, status, view_count, partners(name)')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function generateMetadata({ params, searchParams }) {
  const { slug } = await params;
  const { lang } = await searchParams;
  const page = await loadPage(slug);
  if (!page) return { title: 'Page not found' };
  const heroBlock = page.blocks?.find((b) => b.type === 'hero' && b.visible);
  const hero = heroBlock ? localizeBlock(heroBlock, shownLanguage(page, lang)).data ?? {} : {};
  return {
    title: hero.headline || page.title,
    description: hero.text || undefined,
    openGraph: hero.image ? { images: [hero.image] } : undefined, // preview photo when the link is shared
  };
}

export default async function PublicLandingPage({ params, searchParams }) {
  const { slug } = await params;
  const { preview, print, lang } = await searchParams;
  const isPreview = preview === '1';

  const page = await loadPage(slug);
  if (!page) notFound();
  if (page.status !== 'published' && !isPreview) notFound();

  const language = shownLanguage(page, lang);
  const t = await getT(); // the preview banner is for staff: staff language
  const languages = page.theme?.alt_lang ? [page.language === 'vi' ? 'vi' : 'en', page.theme.alt_lang] : [];
  const blocks = (page.blocks ?? []).map((b) => localizeBlock(b, language));
  const switchLink = (l) => `/p/${page.slug}?lang=${l}${isPreview ? '&preview=1' : ''}`;

  // Count real visits only. Switching VI / EN on the page is not a new visit.
  const referer = (await headers()).get('referer') ?? '';
  const switched = Boolean(lang) && referer.includes(`/p/${page.slug}`);
  if (!isPreview && page.status === 'published' && !switched) {
    await db()
      .from('landing_pages')
      .update({ view_count: (page.view_count ?? 0) + 1, last_viewed_at: new Date().toISOString() })
      .eq('id', page.id);
  }

  return (
    <>
      {isPreview && (
        <div className="preview-banner no-print">
          {t('Preview')} {page.status !== 'published' && t('(Draft: partners cannot open this link until you publish it)')} ·{' '}
          {t('Not counted as a view')}
        </div>
      )}
      {languages.length > 1 && (
        <nav className="lp-langs no-print" aria-label="Language / Ngôn ngữ" style={{ '--lp-switch': page.theme?.color || '#c2410c' }}>
          {languages.map((l) => (
            <a key={l} href={switchLink(l)} hrefLang={l} lang={l} className={l === language ? 'is-on' : ''} aria-current={l === language ? 'true' : undefined}>
              {l.toUpperCase()}
            </a>
          ))}
        </nav>
      )}
      <LandingRender
        blocks={blocks}
        theme={page.theme ?? {}}
        language={language}
        partnerName={page.partners?.name ?? null}
        slug={page.slug}
      />
      <Motion />
      <PageTools language={language} autoPrint={print === '1'} />
    </>
  );
}