// Ideas & Feedback: every staff member can share ideas for the workshop (with or without a name)
// and give feedback (always anonymous). Both lists are grouped by month, newest first.
import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../lib/supabase';
import { getSettings } from '../../lib/settings';
import { vnDay } from '../../lib/tasks';
import { fetchAll } from '../../lib/task-plan';
import { addPost } from './actions';
import PostItem from './PostItem';
import { getLang } from '../../lib/i18n-server';
import { makeT, dateLocale } from '../../lib/i18n';

const MAX_TEXT = 3000; // the same limit is in actions.js and in the database

const TABS = {
  ideas: {
    kind: 'idea',
    label: '💡 Ideas',
    intro: 'Share your ideas to make the workshop better: new products, better ways to work, ideas for customers and partners. You can add your name or stay anonymous.',
    placeholder: 'My idea is...',
    button: 'Send idea',
    empty: 'No ideas yet. Be the first!',
  },
  feedback: {
    kind: 'feedback',
    label: '💬 Feedback',
    intro: 'Tell us what does not feel right: mistakes at work, problems, complaints or reminders. Feedback is always anonymous: no name is asked and none is saved.',
    placeholder: 'Something that does not feel right is...',
    button: 'Send feedback',
    empty: 'No feedback yet.',
  },
};

// "December 2026" from "2026-12"
function monthLabel(month, lang) {
  return new Date(month + '-15T12:00:00Z').toLocaleDateString(dateLocale(lang), { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// "Tue 8 Dec" (only the day, no time, so feedback is harder to trace back to a person)
function dayLabel(iso, lang) {
  return new Date(vnDay(iso) + 'T12:00:00Z').toLocaleDateString(dateLocale(lang), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export default async function IdeasPage({ searchParams }) {
  await connection();
  const lang = await getLang();
  const tr = makeT(lang);
  const { tab: tabParam, sent, error: formError } = await searchParams;
  const tabKey = tabParam === 'feedback' ? 'feedback' : 'ideas';
  const tab = TABS[tabKey];

  let posts = [];
  let loadError = null;
  try {
    posts = await fetchAll(() =>
      db().from('staff_posts').select('id, body, author, created_at').eq('kind', tab.kind).order('created_at', { ascending: false }).order('id', { ascending: false })
    );
  } catch (err) {
    loadError = err.message;
  }
  const { staffNames } = tabKey === 'ideas' ? await getSettings().catch(() => ({ staffNames: [] })) : { staffNames: [] };

  // Group by month (Vietnam time), newest month first
  const months = new Map();
  for (const p of posts) {
    const month = vnDay(p.created_at).slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), p]);
  }

  return (
    <>
      <h1>{tr('Ideas & Feedback')}</h1>

      <div className="ideas-tabs">
        {Object.entries(TABS).map(([key, t]) => (
          <Link key={key} href={`/ideas?tab=${key}`} className={`ideas-tab${key === tabKey ? ' is-active' : ''}`}>
            {tr(t.label)}
          </Link>
        ))}
      </div>

      <div className="card">
        <p className="hint" style={{ marginTop: 0 }}>{tr(tab.intro)}</p>
        {sent && <p className="notice ok">{tr('Thank you! It was sent.')}</p>}
        {formError === 'empty' && <p className="notice">{tr('Please write something first.')}</p>}
        {formError === 'db' && <p className="notice">{tr('It could not be saved. Please try again.')}</p>}

        <form action={addPost}>
          <input type="hidden" name="kind" value={tab.kind} />
          <div className="field">
            <textarea name="body" rows={4} required maxLength={MAX_TEXT} placeholder={tr(tab.placeholder)} />
          </div>
          <div className="actions">
            {tabKey === 'ideas' && (
              <select name="author" defaultValue="" aria-label={tr('Your name')}>
                <option value="">{tr('Anonymous (no name)')}</option>
                {staffNames.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            )}
            <button type="submit" className="primary">{tr(tab.button)}</button>
            {tabKey === 'feedback' && <span className="hint">{tr('🔒 Anonymous: your name is not saved.')}</span>}
          </div>
        </form>
      </div>

      {loadError && <p className="notice">{tr('Database error:')} {loadError}</p>}
      {!loadError && posts.length === 0 && <p className="hint">{tr(tab.empty)}</p>}

      {[...months.entries()].map(([month, list]) => (
        <div key={month} className="card">
          <h2 className="ideas-month">{monthLabel(month, lang)} <span className="hint">· {list.length}</span></h2>
          {list.map((p) => (
            <PostItem key={p.id} post={p} isIdea={tabKey === 'ideas'} staffNames={staffNames} day={dayLabel(p.created_at, lang)} />
          ))}
        </div>
      ))}
    </>
  );
}
