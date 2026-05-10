interface Props {
  remaining: number;
  total: number;
  size?: number;
}

export default function CountdownRing({ remaining, total, size = 160 }: Props) {
  const strokeWidth = 10;
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, remaining / total));
  const offset = c * (1 - pct);
  const danger = remaining <= 30;
  const color = danger ? '#ef4444' : '#f97316';
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" className="text-zinc-200 dark:text-zinc-800" strokeWidth={strokeWidth} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s linear, stroke 0.3s' }}
        />
      </svg>
      <div className={`absolute inset-0 flex items-center justify-center text-3xl font-bold tabular-nums ${danger ? 'text-red-500' : ''}`}>
        {mins}:{String(secs).padStart(2, '0')}
      </div>
    </div>
  );
}
