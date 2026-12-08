import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { addTemplate, updateTemplate, archiveTemplate, restoreTemplate } from '../actions';
import { keyIsValid, withKey } from '../../../lib/manager';
import CodeGate from '../CodeGate';

const CATEGORY_IDEAS = ['Social media', 'Partners', 'Workshop', 'Customers', 'Other'];

function TemplateFields({ t = {}, k }) {
  return (
    <>
      <input type="hidden" name="k" value={k} />
      <label className="tm-title">Task <input name="title" required defaultValue={t.title ?? ''} placeholder="e.g. Comment on Facebook" /></label>
      <label>Group <input name="category" list="task-categories" defaultValue={t.category ?? 'Social media'} /></label>
      <label className="tm-small">Times / day <input name="times_per_day" type="number" min={1} max={20} defaultValue={t.times_per_day ?? 1} /></label>
      <label className="tm-small">Order <input name="sort_order" type="number" defaultValue={t.sort_order ?? 0} /></label>
      <label style={{ flexBasis: '100%' }}>
        Description (optional): how to do this task, rules, examples
        <textarea name="description" rows={2} defaultValue={t.description ?? ''} />
      </label>
      <label style={{ flexBasis: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
        <input
          type="checkbox"
          name="require_photo"
          defaultChecked={Boolean(t.require_photo)}
          style={{ width: 18, height: 18, flex: 'none' }}
        />
        Require upload images: nobody can mark this task done until at least 1 photo is attached
      </label>
      <label style={{ flexBasis: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
        <input
          type="checkbox"
          name="require_name"
          defaultChecked={Boolean(t.require_name)}
          style={{ width: 18, height: 18, flex: 'none' }}
        />
        Require staff name: staff must choose their name to mark this task done (not ticked = a normal &quot;Mark done&quot; button)
      </label>
    </>
  );
}

export default async function ManageTasks({ searchParams }) {
  await connection();
  const { wrong, expired, k } = await searchParams;
  if (!keyIsValid(k)) {
    return <CodeGate back="/tasks/manage" wrong={wrong === '1'} expired={expired === '1' || Boolean(k)} title="Manage tasks" />;
  }
  const { data: templates, error } = await db().from('task_templates').select('*').order('sort_order').order('id');
  if (error) return <p className="notice">Database error: {error.message}</p>;
  const active = templates.filter((t) => !t.archived_at);
  const archived = templates.filter((t) => t.archived_at);

  return (
    <>
      <div className="page-head">
        <h1>Manage tasks</h1>
        <Link href={withKey('/tasks/plan', k)} className="button primary">Plan tasks for a day</Link>
      </div>
      <p className="hint">Close this browser tab when you finish. Next time the code is asked again.</p>
      <p className="hint">
        This is your task list. It only holds the tasks you can choose from. To decide which tasks are done on a
        certain day, use &quot;Plan tasks for a day&quot;.
      </p>
      <datalist id="task-categories">
        {CATEGORY_IDEAS.map((c) => <option key={c} value={c} />)}
      </datalist>

      <form action={addTemplate} className="card tm-row">
        <TemplateFields k={k} />
        <button type="submit" className="primary">+ Add task</button>
      </form>
      <p className="hint">
        &quot;Times / day&quot; = 3 makes 3 separate boxes, for example 3 comments. It is the starting number when you
        plan a day, and you can change it for each day. Lower &quot;Order&quot; numbers show first.
      </p>

      <div className="card">
        <h2>Task list ({active.length})</h2>
        {active.map((t) => (
          <div key={t.id} className="tm-item tm-task">
            <form action={updateTemplate} className="tm-row">
              <input type="hidden" name="id" value={t.id} />
              <TemplateFields t={t} k={k} />
              <button type="submit">Save</button>
            </form>
            <form action={archiveTemplate}>
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="k" value={k} />
              <button type="submit" className="danger">Remove</button>
            </form>
          </div>
        ))}
      </div>

      {archived.length > 0 && (
        <details className="card">
          <summary className="settings-summary">Removed tasks ({archived.length})</summary>
          <p className="hint">
            A removed task does not show on the lists of today or the future. Its history stays in History and Report.
            Restore puts it back in the task list.
          </p>
          {archived.map((t) => (
            <form key={t.id} action={restoreTemplate} className="tm-archived">
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="k" value={k} />
              <span>{t.title} <span className="hint">({t.category}, {t.times_per_day}×)</span></span>
              <button type="submit">Restore</button>
            </form>
          ))}
        </details>
      )}
    </>
  );
}