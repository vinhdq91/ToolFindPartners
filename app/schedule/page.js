// "Lịch tuần" tab, with 2 inner tabs:
// - Weekly schedule: the picture the manager uploads each week (upload on /schedule/manage, manager code)
// - Working hours (?tab=hours): worked out from the arrive / leave check-in tasks
// Everyone can see both, no code needed.
import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../lib/supabase';
import { getT, getLang } from '../../lib/i18n-server';
import { SCHEDULE_BUCKET, weekLabel, mondayOf, todayVN } from '../../lib/schedule';
import ScheduleView from './ScheduleView';
import HoursView from './HoursView';

export default async function SchedulePage({ searchParams }) {
  await connection();
  const t = await getT();
  const { tab, month } = await searchParams;
  const hours = tab === 'hours';

  return (
    <>
      <div className="page-head">
        <h1>{hours ? t('Working hours') : t('Weekly schedule')}</h1>
        {!hours && <Link href="/schedule/manage" target="_blank" rel="noopener" className="button">{t('Upload schedule')}</Link>}
      </div>
      <nav className="inner-tabs" aria-label={t('Weekly schedule')}>
        <Link href="/schedule" className={hours ? '' : 'is-on'} aria-current={hours ? undefined : 'page'}>{t('Weekly schedule')}</Link>
        <Link href="/schedule?tab=hours" className={hours ? 'is-on' : ''} aria-current={hours ? 'page' : undefined}>{t('Working hours')}</Link>
      </nav>
      {hours ? <HoursView month={month} lang={await getLang()} /> : <Weeks t={t} />}
    </>
  );
}

async function Weeks({ t }) {
  const supabase = db();
  const { data, error } = await supabase
    .from('week_schedules')
    .select('id, week_start, image_path, note, updated_at')
    .order('week_start', { ascending: false })
    .limit(30);

  const thisMonday = mondayOf(todayVN());
  const weeks = (data ?? []).map((w) => ({
    id: w.id,
    label: weekLabel(w.week_start),
    note: w.note,
    current: w.week_start === thisMonday,
    // ?v= makes browsers load the new picture when the manager replaces it
    url: supabase.storage.from(SCHEDULE_BUCKET).getPublicUrl(w.image_path).data.publicUrl + `?v=${new Date(w.updated_at).getTime()}`,
  }));

  return (
    <>
      {error && (
        <p className="notice">
          {t('Database error:')} {error.message}
          {/week_schedules/.test(error.message) && <> · {t('Please run schema-step19.sql in Supabase first.')}</>}
        </p>
      )}
      {!error && weeks.length === 0 && <p className="hint">{t('No schedule yet. The manager can upload one with "Upload schedule".')}</p>}
      {weeks.length > 0 && <ScheduleView weeks={weeks} />}
    </>
  );
}
