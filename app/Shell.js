'use client';

// The app frame: top menu + page area.
// Public landing pages (/p/...) get no menu, so partners only see the page itself.

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { useLang, useT } from './LangProvider';
import { LANG_COOKIE } from '../lib/i18n';

// The chosen language is remembered in this browser for a year
function saveLang(lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
}

// VI / EN switch
function LangSwitch() {
  const lang = useLang();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  function pick(next) {
    if (next === lang) return;
    saveLang(next);
    startTransition(() => router.refresh());
  }
  return (
    <div className="lang-switch" aria-busy={pending || undefined}>
      {['vi', 'en'].map((l) => (
        <button key={l} type="button" className={l === lang ? 'is-on' : ''} onClick={() => pick(l)} aria-pressed={l === lang}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export default function Shell({ children }) {
  const pathname = usePathname();
  const t = useT();

  if (pathname?.startsWith('/p/')) {
    return <div className="public-shell">{children}</div>;
  }

  return (
    <>
      <header className="topbar">
        <Link href="/" className="logo">Partner Outreach</Link>
        <nav>
          <Link href="/tasks">{t('Tasks')}</Link>
          <Link href="/campaigns">{t('Campaigns')}</Link>
          <Link href="/landing">{t('Landing pages')}</Link>
          <Link href="/partners">{t('Partners')}</Link>
          <Link href="/groups">{t('Groups')}</Link>
          <Link href="/ideas">{t('Ideas & Feedback')}</Link>
          <Link href="/add">{t('+ Add partner')}</Link>
          <Link href="/settings">{t('Settings')}</Link>
        </nav>
        <LangSwitch />
      </header>
      <main className="container">{children}</main>
    </>
  );
}
