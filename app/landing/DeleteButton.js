'use client';

import { useT } from '../LangProvider';

// A delete button that asks "Are you sure?" first.
export default function DeleteButton({ label, question }) {
  const t = useT();
  return (
    <button
      type="submit"
      className="danger"
      onClick={(e) => {
        if (!confirm(question ?? t('Delete this page? This cannot be undone.'))) e.preventDefault();
      }}
    >
      {label ?? t('Delete')}
    </button>
  );
}