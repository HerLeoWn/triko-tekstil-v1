export function Donut({ segments = [], center = 0, sub = "", size = 160, stroke = 20 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((acc, s) => acc + (Number(s.value) || 0), 0) || 1;
  let offset = 0;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-border/50"
        />
        {segments.map((s, idx) => {
          const val = Number(s.value) || 0;
          if (val <= 0) return null;
          const len = (val / total) * c;
          const dashOffset = -offset;
          offset += len;
          return (
            <circle
              key={s.label || idx}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color || "#3b82f6"}
              strokeWidth={stroke}
              strokeDasharray={`${len} ${c}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="butt"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-bold text-ink tabular-nums">{center}</span>
        {sub ? <span className="text-[11px] text-ink-muted">{sub}</span> : null}
      </div>
    </div>
  );
}

export function Legend({ segments = [], total = 0 }) {
  const sum = total || segments.reduce((acc, s) => acc + (Number(s.value) || 0), 0) || 1;
  return (
    <div className="space-y-2 w-full">
      {segments.map((s, idx) => {
        const val = Number(s.value) || 0;
        const pct = Math.round((val / sum) * 100);
        return (
          <div key={s.label || idx} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: s.color || "#3b82f6" }}
              />
              <span className="text-ink truncate">{s.label}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0 tabular-nums">
              <span className="font-semibold text-ink">{val}</span>
              <span className="text-ink-muted w-9 text-right">%{pct}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
