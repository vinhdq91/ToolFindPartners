'use client';

import { useState } from 'react';
import { useT } from '../../LangProvider';

export default function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);
  const t = useT();

  async function copy() {
    try {
      await navigator.clipboard.writeText(text || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      alert(t('Could not copy. Please select the text and copy it by hand.'));
    }
  }

  return (
    <button type="button" onClick={copy} disabled={!text}>
      {copied ? t('Copied!') : label ?? t('Copy')}
    </button>
  );
}