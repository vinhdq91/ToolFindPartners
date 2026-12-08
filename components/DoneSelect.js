'use client';

// The "Mark done" box for a task: a list of staff names.
// - Not done yet: choose your name and the task is marked done at once.
// - Done: the box shows "✓ Name · time". Choose "Undo" to un-mark it.
// Used by Today's tasks (app/tasks/TaskBoard.js) and Campaign tasks (app/campaigns/CampaignTaskDone.js).

export default function DoneSelect({ names = [], done = null, prefix = '', disabled = false, title, onPick, onUndo }) {
  if (done) {
    const shown = `✓ ${done.by || 'Done'}${done.time ? ` · ${done.time}` : ''}`;
    return (
      <select
        className="task-slot is-done"
        value="done"
        disabled={disabled}
        title="Done. Choose Undo to un-mark it."
        style={{ cursor: 'pointer' }}
        onChange={(e) => {
          if (e.target.value === 'undo') onUndo();
        }}
      >
        <option value="done">{prefix}{shown}</option>
        <option value="undo">↩ Undo (not done)</option>
      </select>
    );
  }

  const noNames = names.length === 0;
  return (
    <select
      className="task-slot"
      value=""
      disabled={disabled || noNames}
      title={noNames ? 'Add staff names in Settings first' : title}
      style={disabled || noNames ? { opacity: 0.5, cursor: 'not-allowed' } : { cursor: 'pointer' }}
      onChange={(e) => {
        if (e.target.value) onPick(e.target.value);
      }}
    >
      <option value="" disabled>
        {noNames ? 'No staff names yet' : `${prefix}Mark done: who are you?`}
      </option>
      {names.map((n) => (
        <option key={n} value={n}>{n}</option>
      ))}
    </select>
  );
}
