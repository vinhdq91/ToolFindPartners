// Simple, light charts made with HTML and CSS (no chart library).
// One color for every chart (one series each), labels in text color, hover shows the exact numbers.

const pct = (v) => (v === null || v === undefined ? '-' : `${Math.round(v * 100)}%`);

// Vertical bars. items: [{ key, label, value (0..max), tip }]
export function ColumnChart({ items, max, format = (v) => Math.round(v), height = 180, labelEvery = 1, ariaLabel }) {
  // For counts, round the top up to an even number so the middle line is a whole number too
  const rawTop = max ?? Math.max(1, ...items.map((i) => i.value ?? 0));
  const top = max ?? (rawTop > 1 ? Math.ceil(rawTop / 2) * 2 : rawTop);
  const ticks = [0, 0.5, 1].map((f) => ({ f, label: format(top * f) }));
  return (
    <div className="chart-col" role="img" aria-label={ariaLabel}>
      <div className="chart-col-axis" style={{ height }}>
        {ticks.map((t) => (
          <span key={t.f} style={{ bottom: `${t.f * 100}%` }}>{t.label}</span>
        ))}
      </div>
      <div className="chart-col-plot" style={{ height }}>
        {ticks.map((t) => <div key={t.f} className="chart-grid" style={{ bottom: `${t.f * 100}%` }} />)}
        <div className="chart-col-bars">
          {items.map((item, n) => (
            <div key={item.key} className="chart-col-slot" tabIndex={0}>
              {item.value !== null && item.value !== undefined && (
                <div className="chart-col-bar" style={{ height: `${Math.max(item.value > 0 ? 1.5 : 0, (item.value / top) * 100)}%` }} />
              )}
              <div className="chart-tip">{item.tip}</div>
              <div className="chart-col-label">{n % labelEvery === 0 || n === items.length - 1 ? item.label : ''}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Horizontal bars with the value written at the end. items: [{ key, label, sub, value, text, tip }]
export function BarList({ items, max, ariaLabel }) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value ?? 0));
  return (
    <div className="chart-bars" role="img" aria-label={ariaLabel}>
      {items.map((item) => (
        <div key={item.key} className="chart-bar-row" tabIndex={0}>
          <div className="chart-bar-label">
            {item.label}
            {item.sub && <span className="hint"> {item.sub}</span>}
          </div>
          <div className="chart-bar-track">
            {/* leave 56px at the end for the number, so the longest bar never pushes it out */}
            <div className="chart-bar-fill" style={{ width: `calc((100% - 56px) * ${Math.max(item.value > 0 ? 0.01 : 0, (item.value ?? 0) / top)})` }} />
            <span className="chart-bar-value">{item.text}</span>
            <div className="chart-tip">{item.tip}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function StatTile({ value, label, sub }) {
  return (
    <div className="stat">
      <div className="num">{value}</div>
      <div className="label">{label}</div>
      {sub && <div className="hint">{sub}</div>}
    </div>
  );
}

export { pct };