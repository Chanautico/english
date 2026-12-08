import { CHORDS, VIOLIN_STRINGS, GUITAR_STRINGS } from '../music/theory';

export interface VMark { stringIndex: number; semis: number; finger: number; active?: boolean; label?: string }

/** Espelho do violino. Mostra a 1ª posição com "fitas virtuais" e se estende para posições altas quando preciso. */
export function ViolinBoard({ marks = [], className = '' }: { marks?: VMark[]; className?: string }) {
  const span = Math.min(19, Math.max(9, ...marks.map((m) => m.semis + 2)));
  const X0 = 34, X1 = 392;
  const vx = (s: number) => X0 + (X1 - X0) * (1 - Math.pow(2, -s / 12)) / (1 - Math.pow(2, -span / 12));
  const vy = (si: number) => 22 + (3 - si) * 26; // Mi em cima, Sol embaixo
  const tapes = [2, 4, 5, 7];
  const posMarks = span > 9 ? [{ s: 5, l: '3ª' }, { s: 9, l: '5ª' }, { s: 12, l: '7ª' }].filter((p) => p.s < span) : [];
  return (
    <svg viewBox="0 0 400 124" className={`w-full h-auto ${className}`} role="img" aria-label="Espelho do violino">
      <defs>
        <linearGradient id="ebony" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#2a2421" /><stop offset="1" stopColor="#14100e" />
        </linearGradient>
      </defs>
      <path d={`M${X0} 8 L398 4 L398 120 L${X0} 116 Z`} fill="url(#ebony)" stroke="#3d332e" />
      <rect x={X0 - 6} y="6" width="6" height="112" rx="2" fill="#e8dccf" />
      {tapes.map((t) => (
        <rect key={t} x={vx(t) - 3} y="8" width="6" height="108" fill="#f7f0ea" opacity=".2" rx="1" />
      ))}
      <rect x={vx(3) - 2} y="8" width="4" height="108" fill="#f7f0ea" opacity=".08" />
      {posMarks.map((p) => (
        <g key={p.s}>
          <line x1={vx(p.s)} x2={vx(p.s)} y1="8" y2="116" stroke="var(--acc)" strokeDasharray="3 4" opacity=".45" />
          <text x={vx(p.s) + 3} y="118" fontSize="8" fill="#bcaea4">{p.l} pos.</text>
        </g>
      ))}
      {VIOLIN_STRINGS.map((s, i) => (
        <g key={s.name}>
          <line x1={X0 - 6} x2="398" y1={vy(i)} y2={vy(i)} stroke="#d9cfc4" strokeWidth={[3.2, 2.7, 2.3, 1.9][i]} />
          <text x="4" y={vy(i)} fontSize="11" fill="#bcaea4" dominantBaseline="middle">{s.name}</text>
        </g>
      ))}
      {marks.map((m, i) => {
        const x = m.semis === 0 ? X0 - 16 : vx(m.semis);
        const y = vy(m.stringIndex);
        return (
          <g key={i} opacity={m.active === false ? 0.45 : 1}>
            {m.active && <circle cx={x} cy={y} r="17" fill="var(--acc)" opacity=".25" />}
            <circle cx={x} cy={y} r={m.active ? 12 : 10} fill={m.active ? 'var(--acc)' : '#3d332e'} stroke="#120f0e" strokeWidth="2" />
            <text x={x} y={y + 0.5} fontSize="12" fontWeight="700" fill={m.active ? '#120f0e' : '#f7f0ea'} textAnchor="middle" dominantBaseline="middle">
              {m.label ?? m.finger}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export interface GMark { stringIndex: number; fret: number; active?: boolean; label?: string; root?: boolean }

/** Braço da guitarra (corda 1 em cima, igual à tablatura). Mostra só a região de casas necessária. */
export function GuitarBoard({ marks = [], frets = 7, className = '' }: { marks?: GMark[]; frets?: number; className?: string }) {
  const fretted = marks.filter((m) => m.fret > 0).map((m) => m.fret);
  const hiF = Math.max(0, ...fretted);
  const loF = fretted.length ? Math.min(...fretted) : 1;
  const hasOpen = marks.some((m) => m.fret === 0);
  let from = 0, to = Math.max(frets, hiF);
  if (hiF > frets && !hasOpen) { from = Math.max(0, loF - 1); to = Math.max(from + 6, hiF + 1); }
  else if (hiF > frets) { to = hiF + 1; }
  const n = to - from;
  const X0 = 36, X1 = 396;
  const fx = (f: number) => X0 + ((X1 - X0) * (f - from)) / n;
  const cx = (f: number) => (f === 0 ? X0 - 14 : (fx(f - 1) + fx(f)) / 2);
  const gy = (si: number) => 14 + (5 - si) * 19; // si 0 = corda 6 (embaixo)
  const dots = [3, 5, 7, 9, 12, 15, 17].filter((d) => d > from && d <= to);
  return (
    <svg viewBox="0 0 400 128" className={`w-full h-auto ${className}`} role="img" aria-label="Braço da guitarra">
      <rect x={X0} y="6" width={X1 - X0} height="112" fill="#241d19" stroke="#3d332e" rx="2" />
      {dots.map((d) => d === 12
        ? <g key={d}><circle cx={cx(d)} cy="43" r="4" fill="#5e514a" /><circle cx={cx(d)} cy="81" r="4" fill="#5e514a" /></g>
        : <circle key={d} cx={cx(d)} cy="62" r="5" fill="#5e514a" />)}
      {Array.from({ length: n + 1 }, (_, k) => {
        const f = from + k;
        return <line key={f} x1={fx(f)} x2={fx(f)} y1="6" y2="118" stroke={f === 0 ? '#e8dccf' : '#9a8f87'} strokeWidth={f === 0 ? 5 : 2} />;
      })}
      {GUITAR_STRINGS.map((s, i) => (
        <g key={s.num}>
          <line x1={X0} x2={X1} y1={gy(i)} y2={gy(i)} stroke="#d9cfc4" strokeWidth={0.8 + (5 - i) * 0.35} />
          <text x="2" y={gy(i)} fontSize="10" fill="#bcaea4" dominantBaseline="middle">{s.num}</text>
        </g>
      ))}
      {Array.from({ length: n }, (_, k) => (
        <text key={k} x={cx(from + k + 1)} y="126" fontSize="8" fill="#bcaea4" textAnchor="middle" opacity=".8">{from + k + 1}</text>
      ))}
      {marks.map((m, i) => {
        const x = cx(m.fret), y = gy(m.stringIndex);
        const fill = m.active ? 'var(--acc)' : m.root ? '#f7f0ea' : '#4a3f39';
        const ink = m.active || m.root ? '#120f0e' : '#f7f0ea';
        return (
          <g key={i} opacity={m.active === false ? 0.45 : 1}>
            {m.active && <circle cx={x} cy={y} r="14" fill="var(--acc)" opacity=".25" />}
            <circle cx={x} cy={y} r="8.5" fill={fill} stroke="#120f0e" strokeWidth="1.5" />
            <text x={x} y={y + 0.5} fontSize="9.5" fontWeight="700" fill={ink} textAnchor="middle" dominantBaseline="middle">{m.label ?? m.fret}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Diagrama de acorde vertical (com pestana e casa inicial). */
export function ChordDiagram({ name, size = 120 }: { name: string; size?: number }) {
  const c = CHORDS[name];
  if (!c) return null;
  const played = c.frets.filter((f) => f > 0);
  const maxF = Math.max(0, ...played);
  const minF = played.length ? Math.min(...played) : 1;
  const base = maxF > 4 ? minF : 1;
  const rows = Math.max(4, maxF - base + 1);
  const W = 100, X0 = 18, X1 = 88, Y0 = 26, Y1 = 118;
  const sx = (i: number) => X0 + ((X1 - X0) * i) / 5;
  const fy = (r: number) => Y0 + ((Y1 - Y0) * r) / rows;
  // pestana: dedo 1 em várias cordas na mesma casa
  const barreIdx = c.fingers ? c.fingers.map((f, i) => (f === 1 ? i : -1)).filter((i) => i >= 0) : [];
  const barre = barreIdx.length >= 2 && new Set(barreIdx.map((i) => c.frets[i])).size === 1 ? barreIdx : null;
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox={`0 0 ${W} 128`} width={size} height={size * 1.28} role="img" aria-label={`Acorde ${c.name}: ${c.label}`}>
        {base === 1 ? <rect x={X0} y={Y0 - 4} width={X1 - X0} height="4" fill="#e8dccf" /> : <text x="1" y={fy(0.5)} fontSize="10" fill="#f7f0ea" dominantBaseline="middle" fontWeight="700">{base}</text>}
        {Array.from({ length: rows + 1 }, (_, r) => <line key={r} x1={X0} x2={X1} y1={fy(r)} y2={fy(r)} stroke="#6b5f57" />)}
        {Array.from({ length: 6 }, (_, i) => <line key={i} x1={sx(i)} x2={sx(i)} y1={Y0} y2={Y1} stroke="#d9cfc4" strokeWidth={1.6 - i * 0.15} />)}
        {barre && (
          <rect x={sx(Math.min(...barre)) - 6} y={fy(c.frets[barre[0]] - base + 0.5) - 6} width={sx(Math.max(...barre)) - sx(Math.min(...barre)) + 12} height="12" rx="6" fill="var(--acc)" />
        )}
        {c.frets.map((f, i) => {
          if (f < 0) return <text key={i} x={sx(i)} y="13" fontSize="11" fill="#f87171" textAnchor="middle" fontWeight="700">×</text>;
          if (f === 0) return <circle key={i} cx={sx(i)} cy="12" r="4" fill="none" stroke="#f7f0ea" strokeWidth="1.5" />;
          const r = f - base + 0.5;
          return (
            <g key={i}>
              <circle cx={sx(i)} cy={fy(r)} r="7" fill="var(--acc)" />
              {c.fingers?.[i] && <text x={sx(i)} y={fy(r) + 0.5} fontSize="9" fontWeight="700" fill="#120f0e" textAnchor="middle" dominantBaseline="middle">{c.fingers[i]}</text>}
            </g>
          );
        })}
      </svg>
      <figcaption className="text-center -mt-1">
        <div className="text-lg font-bold">{c.name}</div>
        <div className="text-xs text-mute max-w-28 leading-tight">{c.label}</div>
      </figcaption>
    </figure>
  );
}
