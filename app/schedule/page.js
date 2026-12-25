// Weekly schedule ("Lịch tuần"): everyone can see it, no code needed.
// Uploading a new week is on /schedule/manage (manager code).
import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../lib/supabase';
import { getT } from '../../lib/i18n-server';
import { SCHEDULE_BUCKET, weekLabel, mondayOf, todayVN } from '../../lib/schedule';
import ScheduleView from './ScheduleView';

export default async function SchedulePage() {
  await connection();
  const t = await getT();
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
      <div className="page-head">
        <h1>{t('Weekly schedule')}</h1>
        <Link href="/schedule/manage" target="_blank" rel="noopener" className="button">{t('Upload schedule')}</Link>
      </div>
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
