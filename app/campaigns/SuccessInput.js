'use client';

// "How successful was the campaign?" A slider and a number box, always showing the same value.
// Leave the number box empty if you do not want to rate yet.

import { useState } from 'react';
import { useT } from '../LangProvider';

export default function SuccessInput({ name = 'success_percent', defaultValue = null }) {
  const t = useT();
  const [value, setValue] = useState(defaultValue === null || defaultValue === undefined ? '' : String(defaultValue));
  const slider = value === '' ? 0 : Math.min(100, Math.max(0, Number(value) || 0));

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={slider}
        onChange={(event) => setValue(event.target.value)}
        aria-label={t('Success in percent')}
        style={{ flex: 1, minWidth: 200, padding: 0 }}
      />
      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <input
          type="number"
          name={name}
          min={0}
          max={100}
          value={value}
          placeholder="--"
          onChange={(event) => setValue(event.target.value)}
          style={{ width: 84 }}
        />
        <strong>%</strong>
      </span>
    </div>
  );
}