'use client';

// One idea or feedback in the list, with "Edit" and "Delete" (anyone can use them; Delete asks first).

import { useActionState, useEffect, useState } from 'react';
import { editPost, deletePost } from './actions';
import { useT } from '../LangProvider';

const small = { padding: '4px 10px' };

export default function PostItem({ post, isIdea, staffNames = [], day }) {
  const t = useT();
  const [editingOpen, setEditingOpen] = useState(false);
  const [editState, editAction, editing] = useActionState(editPost, null);
  const [deleteState, deleteAction, deleting] = useActionState(deletePost, null);

  // Close the edit box after a good save
  useEffect(() => {
    if (editState?.ok) setEditingOpen(false); // eslint-disable-line react-hooks/set-state-in-effect
  }, [editState]);

  // A name that was deleted from Settings still shows in the list while editing
  const names = post.author && !staffNames.includes(post.author) ? [post.author, ...staffNames] : staffNames;

  return (
    <div className="ideas-item">
      <div className="ideas-meta">
        <span>
          <strong>{isIdea ? post.author || t('Anonymous') : t('Anonymous')}</strong>
          <span className="hint"> · {day}</span>
        </span>
        {!editingOpen && (
          <form
            action={deleteAction}
            className="actions"
            style={{ gap: 14 }}
            onSubmit={(e) => {
              if (!confirm(isIdea ? t('Delete this idea?') : t('Delete this feedback?'))) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={post.id} />
            <button type="button" className="link-button" style={{ padding: 0 }} onClick={() => setEditingOpen(true)}>{t('Edit')}</button>
            <button type="submit" className="link-button" disabled={deleting} style={{ padding: 0, color: '#b42318' }}>
              {deleting ? t('Deleting...') : t('Delete')}
            </button>
            {deleteState?.error && <span style={{ color: '#b42318', fontSize: 13 }}>{deleteState.error}</span>}
          </form>
        )}
      </div>

      {editingOpen ? (
        <form action={editAction} style={{ marginTop: 6 }}>
          <input type="hidden" name="id" value={post.id} />
          <div className="field" style={{ marginBottom: 8 }}>
            <textarea name="body" rows={4} required maxLength={3000} defaultValue={post.body} autoFocus />
          </div>
          <div className="actions" style={{ gap: 6 }}>
            {isIdea && (
              <select name="author" defaultValue={post.author ?? ''} aria-label={t('Name')} style={{ padding: '4px 8px' }}>
                <option value="">{t('Anonymous (no name)')}</option>
                {names.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            )}
            <button type="submit" className="primary" disabled={editing} style={small}>{editing ? t('Saving...') : t('Save')}</button>
            <button type="button" style={small} onClick={() => setEditingOpen(false)}>{t('Cancel')}</button>
            {editState?.error && <span style={{ color: '#b42318', fontSize: 13 }}>{editState.error}</span>}
          </div>
        </form>
      ) : (
        <div className="ideas-body">{post.body}</div>
      )}

    </div>
  );
}
