'use client';

// The "Mark done" control of one campaign task: a name box (Require staff name) or a normal button.

import { useState, useTransition } from 'react';
import DoneSelect from '../../components/DoneSelect';
import { setCampaignTaskDone } from './task-actions';
import { useT } from '../LangProvider';

export default function CampaignTaskDone({ taskId, campaignId, title, needName, names, done, doneBy, doneTime }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const t = useT();

  function save(isDone, name = null) {
    setError('');
    startTransition(async () => {
      const result = await setCampaignTaskDone(taskId, campaignId, isDone, name);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div>
      <DoneSelect
        needName={needName}
        names={names}
        done={done ? { by: doneBy, time: doneTime } : null}
        disabled={pending}
        onPick={(name) => save(true, name)}
        onUndo={() => {
          if (confirm(t('Undo "{title}"?', { title }))) save(false);
        }}
      />
      {error && <div className="hint" style={{ color: '#b42318' }}>{error}</div>}
    </div>
  );
}
