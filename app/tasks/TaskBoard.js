'use client';

// Today's shared task board. Everyone sees the same list. When someone marks a box done,
// the others see it within a few seconds. No names: the tasks belong to the whole team.

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { completeTask, undoTask } from './actions';

const REFRESH_SECONDS = 15;

function timeOf(iso) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
}

export default function TaskBoard({ day, items, completions }) {
  const router = useRouter();
  const [done, setDone] = useState(completions);
  const [message, setMessage] = useState('');
  const [busyKey, setBusyKey] = useState(null);
  const [, startRefresh] = useTransition();

  // New data from the server (auto refresh) replaces what we show
  useEffect(() => setDone(completions), [completions]);

  // Auto refresh, so everyone sees what others completed
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') startRefresh(() => router.refresh());
    }, REFRESH_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [router]);

  const doneMap = useMemo(() => {
    const map = new Map();
    for (const c of done) map.set(`${c.template_id}:${c.slot}`, c);
    return map;
  }, [done]);

  const totalSlots = items.reduce((sum, t) => sum + t.times, 0);
  const doneSlots = items.reduce(
    (sum, t) => sum + Array.from({ length: t.times }, (_, i) => doneMap.has(`${t.id}:${i + 1}`)).filter(Boolean).length,
    0
  );
  const percent = totalSlots ? Math.round((doneSlots / totalSlots) * 100) : 0;
  const categories = [...new Set(items.map((t) => t.category))];

  async function mark(t, slot) {
    const key = `${t.id}:${slot}`;
    setBusyKey(key);
    setMessage('');
    // Show it as done straight away
    setDone((d) => [...d, { template_id: t.id, slot, done_at: new Date().toISOString() }]);
    const result = await completeTask(day, t.id, slot);
    setBusyKey(null);
    if (result?.already) {
      setMessage(`"${t.title}" was just done by someone else. No need to do it again.`);
    } else if (result?.error) {
      setDone((d) => d.filter((x) => !(x.template_id === t.id && x.slot === slot)));
      setMessage(result.error);
    }
    startRefresh(() => router.refresh());
  }

  async function undo(t, slot) {
    if (!confirm(`Undo "${t.title}"?`)) return;
    setDone((d) => d.filter((x) => !(x.template_id === t.id && x.slot === slot)));
    const result = await undoTask(day, t.id, slot);
    if (result?.error) setMessage(result.error);
    startRefresh(() => router.refresh());
  }

  return (
    <>
      <div className="card task-top">
        <div className="task-progress">
          <div className="task-progress-text">
            <strong>{doneSlots} of {totalSlots}</strong> tasks done today · {percent}%
          </div>
          <div className="task-progress-bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>
      {message && <p className="notice">{message}</p>}

      {categories.map((cat) => (
        <div key={cat} className="card task-group">
          <h2>{cat}</h2>
          {items.filter((t) => t.category === cat).map((t) => (
            <div key={t.id} className="task-row">
              <div className="task-title">
                {t.title}
                {t.times > 1 && <span className="hint"> · {t.times} times</span>}
              </div>
              <div className="task-slots">
                {Array.from({ length: t.times }, (_, i) => {
                  const slot = i + 1;
                  const c = doneMap.get(`${t.id}:${slot}`);
                  return c ? (
                    <button key={slot} type="button" className="task-slot is-done" onClick={() => undo(t, slot)} title="Click to undo">
                      ✓ Done · {timeOf(c.done_at)}
                    </button>
                  ) : (
                    <button
                      key={slot}
                      type="button"
                      className="task-slot"
                      disabled={busyKey === `${t.id}:${slot}`}
                      onClick={() => mark(t, slot)}
                    >
                      {t.times > 1 ? `#${slot} ` : ''}Mark done
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ))}
      <p className="hint">The list updates by itself every {REFRESH_SECONDS} seconds. A new day starts at midnight (Vietnam time).</p>
    </>
  );
}