// Upload / replace / delete the weekly schedule pictures. Manager code needed (opens in a new tab).
import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { keyIsValid } from '../../../lib/manager';
import { getT } from '../../../lib/i18n-server';
import { SCHEDULE_BUCKET, weekLabel, mondayOf, todayVN } from '../../../lib/schedule';
import CodeGate from '../../tasks/CodeGate';
import { UploadForm, DeleteWeek } from './ManageClient';

export default async function ManageSchedule({ searchParams }) {
  await connection();
  const t = await getT();
  const { wrong, expired, k } = await searchParams;
  if (!keyIsValid(k)) {
    return (
      <CodeGate
        back="/schedule/manage"
        wrong={wrong === '1'}
        expired={expired === '1' || Boolean(k)}
        title={t('Upload schedule')}
        home="/schedule"
        homeLabel={t('← Back to the weekly schedule')}
      />
    );
  }

  const supabase = db();
  const { data, error } = await supabase
    .from('week_schedules')
    .select('id, week_start, image_path, note, updated_at')
    .order('week_start', { ascending: false });

  return (
    <>
      <div className="page-head">
        <h1>{t('Upload schedule')}</h1>
        <Link href="/schedule" className="button">{t('See the weekly schedule')}</Link>
      </div>
      {error && <p className="notice">{t('Database error:')} {error.message}</p>}

      <UploadForm k={k} defaultWeek={mondayOf(todayVN())} usedWeeks={(data ?? []).map((w) => w.week_start)} />

      <h2 style={{ fontSize: 18, marginTop: 28 }}>{t('Uploaded weeks')}</h2>
      {(data ?? []).length === 0 && <p className="hint">{t('Nothing uploaded yet.')}</p>}
      <div className="sch-manage-list">
        {(data ?? []).map((w) => (
          <div key={w.id} className="card sch-manage-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={supabase.storage.from(SCHEDULE_BUCKET).getPublicUrl(w.image_path).data.publicUrl + `?v=${new Date(w.updated_at).getTime()}`} alt="" loading="lazy" />
            <div className="sch-manage-info">
              <strong>{t('Week {week}', { week: weekLabel(w.week_start) })}</strong>
              {w.note && <span className="hint">{w.note}</span>}
            </div>
            <DeleteWeek k={k} id={w.id} label={weekLabel(w.week_start)} />
          </div>
        ))}
      </div>
    </>
  );
}
