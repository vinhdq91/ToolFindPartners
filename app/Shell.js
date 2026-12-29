'use client';

// The app frame: top menu + page area.
// Public landing pages (/p/...) get no menu, so partners only see the page itself.

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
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

// The red number on "Xin nghỉ": leave requests waiting for approval.
// Checked when the page opens, on every page change, when the browser tab comes back, every minute,
// and right after someone sends / cancels / decides a request (the 'leave-changed' event).
export const LEAVE_CHANGED = 'leave-changed';
function usePendingLeave(pathname) {
  const [pending, setPending] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch('/leave/count', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => alive && d && setPending(Number(d.pending) || 0))
        .catch(() => {});
    load();
    const timer = setInterval(load, 60000);
    const onFocus = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onFocus);
    window.addEventListener(LEAVE_CHANGED, load);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onFocus);
      window.removeEventListener(LEAVE_CHANGED, load);
    };
  }, [pathname]);
  return pending;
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
  const pendingLeave = usePendingLeave(pathname);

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
                {href === '/leave' && pendingLeave > 0 && (
                  <span className="nav-badge" aria-label={t('{n} leave request(s) waiting for approval', { n: pendingLeave })}>
                    {pendingLeave > 9 ? '9+' : pendingLeave}
                  </span>
                )}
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
