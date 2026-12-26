'use client';

// "Clean old photos" button (only on tasks that are Mandatory + Photo required).
// It first counts what would be removed and asks to confirm, then removes.

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useT, useLang } from '../../LangProvider';
import { shortDay } from '../../../lib/tasks';
import { countOldPhotos, cleanOldPhotos } from '../cleanup-actions';

export default function CleanPhotos({ k, id }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function clean() {
    setBusy(true);
    setMessage(null);
    const count = await countOldPhotos(k, id);
    if (count.error) {
      setBusy(false);
      setMessage({ error: true, text: count.error });
      return;
    }
    const day = shortDay(count.cutoff, lang);
    if (count.remove === 0) {
      setBusy(false);
      setMessage({ text: t('No old photos to remove (from {day} and before).', { day }) });
      return;
    }
    const ok = confirm(
      t('Remove {n} photo(s) from {day} and before? Each day this task was done keeps its first photo ({kept} kept). This can not be undone.', { n: count.remove, day, kept: count.kept }),
    );
    if (!ok) {
      setBusy(false);
      return;
    }
    const res = await cleanOldPhotos(k, id);
    setBusy(false);
    if (res.error) setMessage({ error: true, text: res.error + (res.removed ? ' · ' + t('{n} removed before the error.', { n: res.removed }) : '') });
    else {
      setMessage({ text: t('Removed {n} photo(s). Kept {kept}.', { n: res.removed, kept: res.kept }) });
      router.refresh();
    }
  }

  return (
    <div className="tm-clean">
      <button type="button" onClick={clean} disabled={busy}>
        {busy ? t('Working…') : t('🧹 Clean photos older than 2 weeks')}
      </button>
      {message && <span className={message.error ? 'tm-clean-error' : 'tm-clean-ok'}>{message.text}</span>}
    </div>
  );
}
