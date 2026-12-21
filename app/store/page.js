// Store: notes and files kept on the web, only with the manager code.
import { connection } from 'next/server';
import { db } from '../../lib/supabase';
import { keyIsValid } from '../../lib/manager';
import { getT, getLang } from '../../lib/i18n-server';
import { dateLocale } from '../../lib/i18n';
import { STORE_BUCKET, isImage } from '../../lib/store';
import CodeGate from '../tasks/CodeGate';
import { NewItem, StoreItem } from './StoreClient';

// "T2, 21/12/2026 14:05" (Vietnam time)
function when(iso, lang) {
  return new Date(iso).toLocaleString(dateLocale(lang), {
    weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
  });
}

export default async function StorePage({ searchParams }) {
  await connection();
  const t = await getT();
  const lang = await getLang();
  const { wrong, expired, k, q } = await searchParams;
  if (!keyIsValid(k)) {
    return (
      <CodeGate
        back="/store"
        wrong={wrong === '1'}
        expired={expired === '1' || Boolean(k)}
        title={t('Store')}
        home="/"
        homeLabel={t('← Back')}
      />
    );
  }

  const { data: items, error } = await db().from('store_items').select('*').order('created_at', { ascending: false });
  if (error) {
    return (
      <p className="notice">
        {t('Database error:')} {error.message}
        {/store_items/.test(error.message) && <> · {t('Please run schema-step18.sql in Supabase first.')}</>}
      </p>
    );
  }

  // Search in notes and file names
  const words = String(q ?? '').trim().toLowerCase();
  const shown = words
    ? items.filter((it) => [it.note ?? '', ...(it.files ?? []).map((f) => f.name)].join(' ').toLowerCase().includes(words))
    : items;

  // Small previews for photos: private links that work for 1 hour
  const imagePaths = shown.flatMap((it) => (it.files ?? []).filter(isImage).map((f) => f.path));
  const thumbs = {};
  if (imagePaths.length) {
    const { data } = await db().storage.from(STORE_BUCKET).createSignedUrls(imagePaths, 3600);
    for (const s of data ?? []) if (s.signedUrl) thumbs[s.path] = s.signedUrl;
  }

  return (
    <>
      <div className="page-head">
        <h1>{t('Store')}</h1>
      </div>
      <p className="hint">{t('Keep notes and files here and download them any time. Only people with the manager code can open this page.')}</p>

      <NewItem k={k} />

      <form method="get" className="store-search">
        <input type="hidden" name="k" value={k} />
        <input name="q" defaultValue={q ?? ''} placeholder={t('Search notes and file names')} />
        <button type="submit">{t('Search')}</button>
        {words && <a href={`/store?k=${encodeURIComponent(k)}`}>{t('Show all')}</a>}
      </form>

      <h2 className="store-count">
        {t('{n} items', { n: shown.length })}
      </h2>
      {shown.length === 0 && <p className="hint">{words ? t('Nothing found.') : t('Nothing stored yet.')}</p>}
      <div className="store-list">
        {shown.map((it) => (
          <StoreItem
            key={it.id}
            item={it}
            k={k}
            thumbs={thumbs}
            created={when(it.created_at, lang)}
            updated={it.updated_at && new Date(it.updated_at) - new Date(it.created_at) > 60000 ? when(it.updated_at, lang) : null}
          />
        ))}
      </div>
    </>
  );
}
