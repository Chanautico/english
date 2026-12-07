import { CHORDS, VIOLIN_STRINGS, GUITAR_STRINGS } from '../music/theory';

export interface VMark { stringIndex: number; semis: number; finger: number; active?: boolean; label?: string }

const VX0 = 34, VX1 = 392, VSPAN = 9;
const vx = (s: number) => VX0 + (VX1 - VX0) * (1 - Math.pow(2, -s / 12)) / (1 - Math.pow(2, -VSPAN / 12));
const vy = (si: number) => 22 + (3 - si) * 26; // Mi em cima, Sol embaixo

/** Espelho do violino na 1ª posição com "fitas virtuais". */
export function ViolinBoard({ marks = [], className = '' }: { marks?: VMark[]; className?: string }) {
  const tapes = [
    { s: 2, l: '1' }, { s: 4, l: '2' }, { s: 5, l: '3' }, { s: 7, l: '4' },
  ];
  return (
    <svg viewBox="0 0 400 124" className={`w-full h-auto ${className}`} role="img" aria-label="Espelho do violino">
      <defs>
        <linearGradient id="ebony" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#2a2421" /><stop offset="1" stopColor="#14100e" />
        </linearGradient>
      </defs>
      <path d={`M${VX0} 8 L398 4 L398 120 L${VX0} 116 Z`} fill="url(#ebony)" stroke="#3d332e" />
      <rect x={VX0 - 6} y="6" width="6" height="112" rx="2" fill="#e8dccf" />
      {tapes.map((t) => (
        <rect key={t.s} x={vx(t.s) - 3} y="8" width="6" height="108" fill="#f7f0ea" opacity=".22" rx="1"><title>{`Fita do dedo ${t.l}`}</title></rect>
      ))}
      <rect x={vx(3) - 2} y="8" width="4" height="108" fill="#f7f0ea" opacity=".1" />
      {VIOLIN_STRINGS.map((s, i) => (
        <g key={s.name}>
          <line x1={VX0 - 6} x2="398" y1={vy(i)} y2={vy(i)} stroke="#d9cfc4" strokeWidth={[3.2, 2.7, 2.3, 1.9][i]} />
          <text x="4" y={vy(i)} fontSize="11" fill="#bcaea4" dominantBaseline="middle">{s.name}</text>
        </g>
      ))}
      {marks.map((m, i) => {
        const x = m.semis === 0 ? VX0 - 16 : vx(m.semis);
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

export interface GMark { stringIndex: number; fret: number; active?: boolean; label?: string }

/** Braço da guitarra (corda 1 em cima, igual à tablatura). */
export function GuitarBoard({ marks = [], frets = 7, className = '' }: { marks?: GMark[]; frets?: number; className?: string }) {
  const maxFret = Math.max(frets, ...marks.map((m) => m.fret));
  const X0 = 36, X1 = 396;
  const fx = (f: number) => X0 + ((X1 - X0) * f) / maxFret;
  const cx = (f: number) => (f === 0 ? X0 - 14 : (fx(f - 1) + fx(f)) / 2);
  const gy = (si: number) => 14 + (5 - si) * 19; // si 0 = corda 6 (embaixo)
  const dots = [3, 5, 7, 9, 12].filter((d) => d <= maxFret);
  return (
    <svg viewBox="0 0 400 124" className={`w-full h-auto ${className}`} role="img" aria-label="Braço da guitarra">
      <rect x={X0} y="6" width={X1 - X0} height="112" fill="#241d19" stroke="#3d332e" rx="2" />
      {dots.map((d) => d === 12
        ? <g key={d}><circle cx={cx(d)} cy="43" r="4" fill="#5e514a" /><circle cx={cx(d)} cy="81" r="4" fill="#5e514a" /></g>
        : <circle key={d} cx={cx(d)} cy="62" r="5" fill="#5e514a" />)}
      {Array.from({ length: maxFret + 1 }, (_, f) => (
        <line key={f} x1={fx(f)} x2={fx(f)} y1="6" y2="118" stroke={f === 0 ? '#e8dccf' : '#9a8f87'} strokeWidth={f === 0 ? 5 : 2} />
      ))}
      {GUITAR_STRINGS.map((s, i) => (
        <g key={s.num}>
          <line x1={X0} x2={X1} y1={gy(i)} y2={gy(i)} stroke="#d9cfc4" strokeWidth={0.8 + (5 - i) * 0.35} />
          <text x="2" y={gy(i)} fontSize="10" fill="#bcaea4" dominantBaseline="middle">{s.num}</text>
        </g>
      ))}
      {Array.from({ length: maxFret }, (_, f) => (
        <text key={f} x={cx(f + 1)} y="123" fontSize="8" fill="#bcaea4" textAnchor="middle" opacity=".7">{f + 1}</text>
      ))}
      {marks.map((m, i) => {
        const x = cx(m.fret), y = gy(m.stringIndex);
        return (
          <g key={i} opacity={m.active === false ? 0.45 : 1}>
            {m.active && <circle cx={x} cy={y} r="14" fill="var(--acc)" opacity=".25" />}
            <circle cx={x} cy={y} r="8.5" fill={m.active ? 'var(--acc)' : '#4a3f39'} stroke="#120f0e" strokeWidth="1.5" />
            <text x={x} y={y + 0.5} fontSize="10" fontWeight="700" fill={m.active ? '#120f0e' : '#f7f0ea'} textAnchor="middle" dominantBaseline="middle">{m.label ?? m.fret}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Diagrama de acorde vertical. */
export function ChordDiagram({ name, size = 120 }: { name: string; size?: number }) {
  const c = CHORDS[name];
  if (!c) return null;
  const played = c.frets.filter((f) => f > 0);
  const maxF = Math.max(0, ...played);
  const minF = played.length ? Math.min(...played) : 1;
  const base = maxF > 4 ? minF : 1;
  const rows = 4;
  const W = 100, X0 = 16, X1 = 88, Y0 = 26, Y1 = 118;
  const sx = (i: number) => X0 + ((X1 - X0) * i) / 5;
  const fy = (r: number) => Y0 + ((Y1 - Y0) * r) / rows;
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox={`0 0 ${W} 128`} width={size} height={size * 1.28} role="img" aria-label={`Acorde ${c.name}: ${c.label}`}>
        {base === 1 ? <rect x={X0} y={Y0 - 4} width={X1 - X0} height="4" fill="#e8dccf" /> : <text x="2" y={fy(0.5)} fontSize="9" fill="#bcaea4" dominantBaseline="middle">{base}</text>}
        {Array.from({ length: rows + 1 }, (_, r) => <line key={r} x1={X0} x2={X1} y1={fy(r)} y2={fy(r)} stroke="#6b5f57" />)}
        {Array.from({ length: 6 }, (_, i) => <line key={i} x1={sx(i)} x2={sx(i)} y1={Y0} y2={Y1} stroke="#d9cfc4" strokeWidth={1.6 - i * 0.15} />)}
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
        <div className="text-xs text-mute">{c.label}</div>
      </figcaption>
    </figure>
  );
}
