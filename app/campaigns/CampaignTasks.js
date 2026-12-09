// The optional task list inside a campaign: add, tick done, edit and remove tasks.
import { addCampaignTask, updateCampaignTask, deleteCampaignTask } from './task-actions';
import DeleteButton from '../landing/DeleteButton';
import CampaignTaskDone from './CampaignTaskDone';
import { getLang } from '../../lib/i18n-server';
import { makeT, dateLocale } from '../../lib/i18n';

// "8 Dec, 10:24" in Vietnam time
function doneTime(iso, lang) {
  return new Date(iso).toLocaleString(dateLocale(lang), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

export default async function CampaignTasks({ campaignId, tasks, staffNames = [] }) {
  const lang = await getLang();
  const tr = makeT(lang);
  const done = tasks.filter((t) => t.done).length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  return (
    <div className="card" id="tasks">
      <h2>{tr('Campaign tasks (optional)')}</h2>
      <p className="hint">
        {tr('A to-do list only for this campaign. Write what must be done and add a description with the details. When a task is done, click "Mark done". Tasks with "Require staff name" ask who did it.')}
      </p>
      {staffNames.length === 0 && tasks.some((t) => t.require_name) && (
        <p className="notice">{tr('To mark a task done, staff choose their name. Add the staff names in Settings first.')} <a href="/settings">{tr('Settings')}</a></p>
      )}

      {tasks.length > 0 && (
        <div style={{ marginBottom: 8 }}>
          <div style={{ marginBottom: 6 }}><strong>{tr('{done} of {total} tasks', { done, total: tasks.length })}</strong> · {percent}%</div>
          <div style={{ height: 10, background: '#eef0f3', borderRadius: 999, overflow: 'hidden' }}>
            <div style={{ width: `${percent}%`, height: '100%', background: '#1a7f37' }} />
          </div>
        </div>
      )}

      {tasks.map((t) => (
        <div key={t.id} style={{ padding: '12px 0', borderTop: '1px solid #eef0f3' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <CampaignTaskDone
              taskId={t.id}
              campaignId={campaignId}
              title={t.title}
              needName={Boolean(t.require_name)}
              names={staffNames}
              done={t.done}
              doneBy={t.done_by}
              doneTime={t.done_at ? doneTime(t.done_at, lang) : ''}
            />
            <div style={{ flex: '1 1 240px' }}>
              <div style={{ fontWeight: 600, textDecoration: t.done ? 'line-through' : 'none', color: t.done ? '#8b949e' : undefined }}>
                {t.title}
              </div>
              {t.description && (
                <div className="hint" style={{ whiteSpace: 'pre-line', marginTop: 2 }}>{t.description}</div>
              )}
            </div>
          </div>

          <details style={{ marginTop: 8 }}>
            <summary className="hint" style={{ cursor: 'pointer' }}>{tr('Edit or remove')}</summary>
            <form action={updateCampaignTask} style={{ marginTop: 10 }}>
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="campaign_id" value={campaignId} />
              <div className="field">
                <label>{tr('Task')}</label>
                <input name="title" required defaultValue={t.title} />
              </div>
              <div className="field">
                <label>{tr('Description')}</label>
                <textarea name="description" rows={4} defaultValue={t.description ?? ''} />
              </div>
              <div className="field">
                <label>{tr('Order (lower numbers show first)')}</label>
                <input name="sort_order" type="number" defaultValue={t.sort_order} style={{ width: 110 }} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 12 }}>
                <input type="checkbox" name="require_name" defaultChecked={Boolean(t.require_name)} style={{ width: 18, height: 18 }} />
                {tr('Require staff name: staff must choose their name to mark it done')}
              </label>
              <button type="submit">{tr('Save task')}</button>
            </form>
            <form action={deleteCampaignTask} style={{ marginTop: 8 }}>
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="campaign_id" value={campaignId} />
              <DeleteButton label={tr('Remove task')} question={tr('Remove "{title}" from this campaign?', { title: t.title })} />
            </form>
          </details>
        </div>
      ))}

      <form action={addCampaignTask} style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #eef0f3' }}>
        <input type="hidden" name="campaign_id" value={campaignId} />
        <div className="field">
          <label>{tr('New task')}</label>
          <input name="title" required placeholder={tr('e.g. Write the Christmas post')} />
        </div>
        <div className="field">
          <label>{tr('Description (optional): more detail about how to do it')}</label>
          <textarea name="description" rows={3} />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 12 }}>
          <input type="checkbox" name="require_name" defaultChecked={false} style={{ width: 18, height: 18 }} />
          {tr('Require staff name: staff must choose their name to mark it done')}
        </label>
        <button type="submit" className="primary">{tr('+ Add task')}</button>
      </form>
    </div>
  );
}