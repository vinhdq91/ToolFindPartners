'use client';

'use client';

import { useT } from '../app/LangProvider';

// The "Mark done" control for one task box.
// - needName = true ("Require staff name" ticked): a list of staff names. Choose your name and the task is
//   marked done at once. When done, the box shows "✓ Name · time"; choose "Undo" to un-mark it.
// - needName = false (a common task): a normal "Mark done" button. When done, it shows "✓ Done · time";
//   click it to undo.
// Used by Today's tasks (app/tasks/TaskBoard.js) and Campaign tasks (app/campaigns/CampaignTaskDone.js).

export default function DoneSelect({
  needName = true,
  names = [],
  done = null,
  prefix = '',
  disabled = false,
  title,
  onPick,
  onUndo,
}) {
  const t = useT();
  const shown = done ? `✓ ${done.by || t('Done')}${done.time ? ` · ${done.time}` : ''}` : '';

  if (!needName) {
    return (
      <button
        type="button"
        className={`task-slot${done ? ' is-done' : ''}`}
        disabled={disabled}
        title={done ? t('Done. Click to undo.') : title}
        style={disabled && !done ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
        onClick={() => (done ? onUndo() : onPick(null))}
      >
        {prefix}{done ? shown : t('Mark done')}
      </button>
    );
  }

  if (done) {
    return (
      <select
        className="task-slot is-done"
        value="done"
        disabled={disabled}
        title={t('Done. Choose Undo to un-mark it.')}
        style={{ cursor: 'pointer' }}
        onChange={(e) => {
          if (e.target.value === 'undo') onUndo();
        }}
      >
        <option value="done">{prefix}{shown}</option>
        <option value="undo">{t('↩ Undo (not done)')}</option>
      </select>
    );
  }

  const noNames = names.length === 0;
  return (
    <select
      className="task-slot"
      value=""
      disabled={disabled || noNames}
      title={noNames ? t('Add staff names in Settings first') : title}
      style={disabled || noNames ? { opacity: 0.5, cursor: 'not-allowed' } : { cursor: 'pointer' }}
      onChange={(e) => {
        if (e.target.value) onPick(e.target.value);
      }}
    >
      <option value="" disabled>
        {noNames ? t('No staff names yet') : `${prefix}${t('Mark done: who are you?')}`}
      </option>
      {names.map((n) => (
        <option key={n} value={n}>{n}</option>
      ))}
    </select>
  );
}
