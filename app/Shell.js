'use client';

// The app frame: top menu + page area.
// Public landing pages (/p/...) get no menu, so partners only see the page itself.

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useTransition } from 'react';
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

const MENU = [
  ['/tasks', 'Tasks'],
  ['/schedule', 'Weekly schedule'],
  ['/leave', 'Leave requests'],
  ['/campaigns', 'Campaigns'],
  ['/landing', 'Landing pages'],
  ['/partners', 'Partners'],
  ['/groups', 'Groups'],
  ['/ideas', 'Ideas & Feedback'],
  ['/add', '+ Add partner'],
  ['/store', 'Store'],
  ['/settings', 'Settings'],
];

export default function Shell({ children }) {
  const pathname = usePathname();
  const t = useT();
  const navRef = useRef(null);

  // Phone: the menu is one line you can swipe, so scroll the current page's tab into view
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector('.is-active');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);

  if (pathname?.startsWith('/p/')) {
    return <div className="public-shell">{children}</div>;
  }

  return (
    <>
      <header className="topbar">
        <Link href="/" className="logo">Partner Outreach</Link>
        <nav ref={navRef}>
          {MENU.map(([href, label]) => {
            const active = pathname === href || pathname?.startsWith(href + '/');
            return (
              <Link key={href} href={href} className={active ? 'is-active' : undefined} aria-current={active ? 'page' : undefined}>
                {t(label)}
              </Link>
            );
          })}
        </nav>
        <LangSwitch />
      </header>
      <main className="container">{children}</main>
    </>
  );
}
