function drips(x: number, y: number, w: number, n: number) {
  const step = w / n;
  let d = `M${x} ${y} H${x + w} V${y + 8}`;
  for (let i = 0; i < n; i++) {
    const cx = x + w - i * step;
    const deep = i % 2 === 0 ? 14 : 7;
    d += ` Q${cx - step * 0.15} ${y + 8 + deep} ${cx - step * 0.5} ${y + 8 + deep}`;
    d += ` Q${cx - step * 0.85} ${y + 8 + deep} ${cx - step} ${y + 8}`;
  }
  return `${d} Z`;
}

const CANDLES = [96, 120, 144];

export function Cake({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 240 230" className="cake-in mx-auto w-full max-w-[260px]" role="img" aria-label="تورتة عيد ميلاد">
      <defs>
        <filter id="flame-glow" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {/* plate */}
      <ellipse cx="120" cy="208" rx="112" ry="12" className="fill-champagne/40" />
      <ellipse cx="120" cy="204" rx="104" ry="9" className="fill-champagne/70" />

      {/* bottom tier */}
      <rect x="28" y="132" width="184" height="72" rx="10" className="fill-burgundy" />
      <path d={drips(28, 132, 184, 9)} className="fill-rose" />
      {[52, 84, 120, 156, 188].map((cx) => (
        <circle key={cx} cx={cx} cy="182" r="3.5" className="fill-champagne" />
      ))}

      {/* top tier */}
      <rect x="60" y="82" width="120" height="54" rx="9" className="fill-plum" />
      <path d={drips(60, 82, 120, 6)} className="fill-warm-white" />
      <circle cx="90" cy="118" r="3" className="fill-rose" />
      <circle cx="120" cy="122" r="3" className="fill-rose" />
      <circle cx="150" cy="118" r="3" className="fill-rose" />

      {/* candles */}
      {CANDLES.map((x, i) => (
        <g key={x}>
          <rect x={x - 4} y="50" width="8" height="34" rx="2" className="fill-warm-white" />
          <rect x={x - 4} y="58" width="8" height="4" className="fill-rose" />
          <rect x={x - 4} y="70" width="8" height="4" className="fill-rose" />
          <line x1={x} y1="50" x2={x} y2="44" className="stroke-ink" strokeWidth="1.5" />
          {lit ? (
            <g className="animate-flame" style={{ animationDelay: `${i * 0.2}s` }}>
              <ellipse cx={x} cy="36" rx="9" ry="13" className="fill-flame/60" filter="url(#flame-glow)" />
              <path d={`M${x} 22 C ${x + 7} 32, ${x + 6} 44, ${x} 45 C ${x - 6} 44, ${x - 7} 32, ${x} 22 Z`} className="fill-flame" />
              <ellipse cx={x} cy="40" rx="2.4" ry="4" className="fill-warm-white" />
            </g>
          ) : (
            <path
              d={`M${x} 42 q -5 -8 0 -14 q 5 -6 0 -14`}
              className="animate-fade-up stroke-warm-white/40"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
        </g>
      ))}
    </svg>
  );
}
