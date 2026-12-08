'use client';

// The name box of one campaign task: choose your name to mark it done, or choose Undo.

import { useState, useTransition } from 'react';
import DoneSelect from '../../components/DoneSelect';
import { setCampaignTaskDone } from './task-actions';

export default function CampaignTaskDone({ taskId, campaignId, title, names, done, doneBy, doneTime }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');

  function save(name) {
    setError('');
    startTransition(async () => {
      const result = await setCampaignTaskDone(taskId, campaignId, name);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div>
      <DoneSelect
        names={names}
        done={done ? { by: doneBy, time: doneTime } : null}
        disabled={pending}
        onPick={(name) => save(name)}
        onUndo={() => {
          if (confirm(`Undo "${title}"?`)) save(null);
        }}
      />
      {error && <div className="hint" style={{ color: '#b42318' }}>{error}</div>}
    </div>
  );
}
