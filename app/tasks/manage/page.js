import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '../../../lib/supabase';
import { addTemplate, updateTemplate, archiveTemplate, restoreTemplate } from '../actions';
import { keyIsValid, withKey } from '../../../lib/manager';
import CodeGate from '../CodeGate';
import { getT } from '../../../lib/i18n-server';
import CleanPhotos from './CleanPhotos';

const CATEGORY_IDEAS = ['Social media', 'Partners', 'Workshop', 'Customers', 'Other'];

function TemplateFields({ t = {}, k, tr }) {
  return (
    <>
      <input type="hidden" name="k" value={k} />
      <label className="tm-title">{tr('Task')} <input name="title" required defaultValue={t.title ?? ''} placeholder={tr('e.g. Comment on Facebook')} /></label>
      <label>{tr('Group')} <input name="category" list="task-categories" defaultValue={t.category ?? 'Social media'} /></label>
      <label className="tm-small">{tr('Order')} <input name="sort_order" type="number" defaultValue={t.sort_order ?? 0} /></label>
      <label style={{ flexBasis: '100%' }}>
        {tr('Description (optional): how to do this task, rules, examples')}
        <textarea name="description" rows={2} defaultValue={t.description ?? ''} />
      </label>
      <label style={{ flexBasis: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
        <input
          type="checkbox"
          name="require_photo"
          defaultChecked={Boolean(t.require_photo)}
          style={{ width: 18, height: 18, flex: 'none' }}
        />
        {tr('Require upload images: nobody can mark this task done until at least 1 photo is attached')}
      </label>
      <label style={{ flexBasis: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
        <input
          type="checkbox"
          name="require_name"
          defaultChecked={Boolean(t.require_name)}
          style={{ width: 18, height: 18, flex: 'none' }}
        />
        {tr('Require staff name: staff must choose their name to mark this task done (not ticked = a normal "Mark done" button)')}
      </label>
      <label style={{ flexBasis: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
        <input
          type="checkbox"
          name="mandatory"
          defaultChecked={Boolean(t.mandatory)}
          style={{ width: 18, height: 18, flex: 'none' }}
        />
        {tr('Mandatory: always on the daily list and can not be removed')}
      </label>
    </>
  );
}

export default async function ManageTasks({ searchParams }) {
  await connection();
  const tr = await getT();
  const { wrong, expired, k } = await searchParams;
  if (!keyIsValid(k)) {
    return <CodeGate back="/tasks/manage" wrong={wrong === '1'} expired={expired === '1' || Boolean(k)} title={tr('Manage tasks')} />;
  }
  const { data: templates, error } = await db().from('task_templates').select('*').order('sort_order').order('id');
  if (error) return <p className="notice">{tr('Database error:')} {error.message}</p>;
  const active = templates.filter((t) => !t.archived_at);
  const archived = templates.filter((t) => t.archived_at);

  return (
    <>
      <div className="page-head">
        <h1>{tr('Manage tasks')}</h1>
        <Link href={withKey('/tasks/plan', k)} className="button primary">{tr('Plan tasks for a day')}</Link>
      </div>
      <p className="hint">{tr('Close this browser tab when you finish. Next time the code is asked again.')}</p>
      <p className="hint">
        {tr('This is your task list. It only holds the tasks you can choose from. To decide which tasks are done on a certain day, use "Plan tasks for a day".')}
      </p>
      <datalist id="task-categories">
        {CATEGORY_IDEAS.map((c) => <option key={c} value={c} />)}
      </datalist>

      {/* Create a task: a closed, tinted box so it is not mixed up with the task list below */}
      <details className="tm-new">
        <summary>
          <span className="tm-new-plus" aria-hidden="true">+</span>
          <span>
            <strong>{tr('Add a new task')}</strong>
            <span className="hint">{tr('Click to open the form')}</span>
          </span>
        </summary>
        <form action={addTemplate} className="tm-row tm-new-form">
          <TemplateFields k={k} tr={tr} />
          <button type="submit" className="primary">{tr('+ Add task')}</button>
        </form>
        <p className="hint tm-new-hint">
          {tr('Lower "Order" numbers show first. How many times a task is done each day (for example 3 comments) is set in "Plan tasks for a day".')}
        </p>
      </details>

      <div className="card">
        <h2>{tr('Task list ({n})', { n: active.length })}</h2>
        {active.map((t) => (
          <div key={t.id} className="tm-item tm-task">
            {(t.mandatory || t.require_photo) && (
              <div className="tm-badges">
                {t.mandatory && <span className="badge mandatory">{tr('Mandatory')}</span>}
                {t.require_photo && <span className="badge replied">{tr('Photo required')}</span>}
              </div>
            )}
            <form action={updateTemplate} className="tm-row">
              <input type="hidden" name="id" value={t.id} />
              <TemplateFields t={t} k={k} tr={tr} />
              <button type="submit">{tr('Save')}</button>
            </form>
            {t.mandatory ? (
              <span className="hint tm-locked">{tr('Mandatory tasks can not be removed. Untick "Mandatory" and save first if you really need to remove it.')}</span>
            ) : (
              <form action={archiveTemplate}>
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="k" value={k} />
                <button type="submit" className="danger">{tr('Remove')}</button>
              </form>
            )}
            {t.mandatory && t.require_photo && <CleanPhotos k={k} id={t.id} />}
          </div>
        ))}
      </div>

      {archived.length > 0 && (
        <details className="card">
          <summary className="settings-summary">{tr('Removed tasks ({n})', { n: archived.length })}</summary>
          <p className="hint">
            {tr('A removed task does not show on the lists of today or the future. Its history stays in History and Report. Restore puts it back in the task list.')}
          </p>
          {archived.map((t) => (
            <form key={t.id} action={restoreTemplate} className="tm-archived">
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="k" value={k} />
              <span>{t.title} <span className="hint">({t.category})</span></span>
              <button type="submit">{tr('Restore')}</button>
            </form>
          ))}
        </details>
      )}
    </>
  );
}