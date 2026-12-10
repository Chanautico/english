// Partitura (clave de sol) e tablatura desenhadas em SVG, com rolagem acompanhando a nota atual.
import { useEffect, useMemo, useRef } from 'react';
import type { SeqNote } from '../data/types';
import type { Meter } from '../audio/metronome';
import { parseNote } from '../music/theory';
import { TECH_SHORT } from '../music/songTools';

const LETTER_STEP: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const BAR: Record<Meter, number> = { '2/4': 2, '3/4': 3, '4/4': 4, '6/8': 3 };
const MUSIC_FONT = '"Noto Music", "Apple Symbols", "Segoe UI Symbol", serif';

interface Layout { x: number[]; bars: number[]; width: number }

function layout(notes: SeqNote[], meter: Meter, pickup: number, startX: number, unit = 20): Layout {
  const x: number[] = [];
  const bars: number[] = [];
  const barLen = BAR[meter];
  let pos = startX;
  let beats = 0;
  let nextBar = pickup > 0 ? pickup : barLen;
  notes.forEach((n) => {
    const w = Math.max(30, 16 + n.d * unit);
    x.push(pos + 12);
    pos += w;
    beats += n.d;
    while (beats >= nextBar - 1e-6) {
      bars.push(pos - 4);
      nextBar += barLen;
    }
  });
  return { x, bars, width: pos + 12 };
}

function useFollow(ref: React.RefObject<HTMLDivElement | null>, xs: number[], cur?: number) {
  useEffect(() => {
    const el = ref.current;
    if (!el || cur === undefined || cur < 0 || xs[cur] === undefined) return;
    el.scrollTo({ left: Math.max(0, xs[cur] - el.clientWidth / 2), behavior: 'smooth' });
  }, [ref, xs, cur]);
}

/** Partitura em clave de sol. */
// armadura: posição (passo diatônico) de cada acidente na clave de sol
const FLAT_STEPS = [34, 37, 33, 36, 32, 35, 31];   // Si Mi Lá Ré Sol Dó Fá
const SHARP_STEPS = [38, 35, 39, 36, 33, 37, 34];  // Fá Dó Sol Ré Lá Mi Si
const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];

export function Staff({ notes, meter = '4/4', pickup = 0, cur, onTap, bowMarks = true, keySig = 0 }: {
  notes: SeqNote[]; meter?: Meter; pickup?: number; cur?: number; onTap?: (i: number) => void; bowMarks?: boolean;
  keySig?: number; // >0 sustenidos, <0 bemóis
}) {
  const ref = useRef<HTMLDivElement>(null);
  const ksW = Math.abs(keySig) * 9;
  const L = useMemo(() => layout(notes, meter, pickup, 76 + ksW), [notes, meter, pickup, ksW]);
  const keyAcc: Record<string, string> = {};
  (keySig < 0 ? FLAT_ORDER : SHARP_ORDER).slice(0, Math.abs(keySig)).forEach((l) => { keyAcc[l] = keySig < 0 ? 'b' : '#'; });
  // tercinas: grupos de 3 notas de 1/3 de tempo
  const tripletMid = new Set<number>();
  for (let i = 0, run = 0; i < notes.length; i++) {
    if (Math.abs(notes[i].d - 1 / 3) < 0.01) { run++; if (run % 3 === 2) tripletMid.add(i); } else run = 0;
  }
  useFollow(ref, L.x, cur);
  const top = 40, gap = 10;
  const y = (step: number) => top + (38 - step) * (gap / 2); // F5 (passo 38) na linha de cima
  const H = 132;

  return (
    <div ref={ref} className="overflow-x-auto no-scrollbar rounded-2xl bg-[#f7f0ea] text-ebony" aria-label="Partitura">
      <svg width={L.width} height={H} viewBox={`0 0 ${L.width} ${H}`} role="img">
        {[0, 1, 2, 3, 4].map((k) => <line key={k} x1="4" x2={L.width - 4} y1={top + k * gap} y2={top + k * gap} stroke="#3d332e" strokeWidth="1" />)}
        <text x="6" y={top + 36} fontSize="54" fontFamily={MUSIC_FONT} fill="#120f0e">𝄞</text>
        {Array.from({ length: Math.abs(keySig) }, (_, k) => (
          <text key={k} x={44 + k * 9} y={y((keySig < 0 ? FLAT_STEPS : SHARP_STEPS)[k]) + 5} fontSize="16" fontFamily={MUSIC_FONT} fill="#120f0e">{keySig < 0 ? '♭' : '♯'}</text>
        ))}
        <text x={50 + ksW} y={top + 15} fontSize="16" fontWeight="800" fill="#120f0e">{meter.split('/')[0]}</text>
        <text x={50 + ksW} y={top + 35} fontSize="16" fontWeight="800" fill="#120f0e">{meter.split('/')[1]}</text>
        {L.bars.map((bx, k) => <line key={k} x1={bx} x2={bx} y1={top} y2={top + 4 * gap} stroke="#3d332e" strokeWidth="1.2" />)}
        {notes.map((n, i) => {
          const x = L.x[i];
          const on = i === cur;
          const color = on ? '#d9622b' : '#120f0e';
          const hit = onTap ? <rect x={x - 14} y="0" width="28" height={H} fill="transparent" onClick={() => onTap(i)} style={{ cursor: 'pointer' }} /> : null;
          if (n.n === 'r') {
            const glyph = n.d >= 4 ? null : n.d >= 2 ? null : n.d >= 1 ? '𝄽' : '𝄾';
            return (
              <g key={i}>
                {on && <rect x={x - 12} y={top - 18} width="24" height={4 * gap + 36} rx="6" fill="#f08a4b" opacity=".25" />}
                {glyph ? <text x={x - 6} y={top + 26} fontSize="30" fontFamily={MUSIC_FONT} fill={color}>{glyph}</text>
                  : <rect x={x - 6} y={n.d >= 4 ? top + gap : top + 2 * gap - 5} width="12" height="5" fill={color} />}
                {hit}
              </g>
            );
          }
          const heads = [n.n, n.n2].filter(Boolean).map((nm) => parseNote(nm!)).filter((p) => !!p);
          if (!heads.length) return null;
          const steps = heads.map((p) => p!.octave * 7 + LETTER_STEP[p!.letter]);
          const filled = n.d < 2;
          const stemUp = steps[0] < 34;
          const ys = steps.map(y);
          const dotted = [0.75, 1.5, 3].includes(n.d);
          const flags = n.d <= 0.25 + 1e-6 ? 2 : n.d < 1 ? 1 : 0;
          const stemX = stemUp ? x + 5.5 : x - 5.5;
          const stemY1 = stemUp ? Math.min(...ys) : Math.max(...ys);
          const stemY2 = stemUp ? stemY1 - 32 : stemY1 + 32;
          return (
            <g key={i}>
              {on && <rect x={x - 13} y={top - 22} width="26" height={4 * gap + 44} rx="6" fill="#f08a4b" opacity=".25" />}
              {steps.map((st, k) => {
                const ledgers: number[] = [];
                for (let s = 28; s >= st; s -= 2) ledgers.push(s);
                for (let s = 40; s <= st; s += 2) ledgers.push(s);
                const own = heads[k]!.acc;
                const inKey = keyAcc[heads[k]!.letter] ?? '';
                // mostra só o que a armadura não cobre (♮ quando a nota cancela a armadura)
                const acc = own === inKey ? '' : own || 'n';
                return (
                  <g key={k}>
                    {ledgers.map((ls) => <line key={ls} x1={x - 9} x2={x + 9} y1={y(ls)} y2={y(ls)} stroke="#3d332e" />)}
                    {acc && <text x={x - 17} y={ys[k] + 5} fontSize="15" fontFamily={MUSIC_FONT} fill={color}>{acc === 'n' ? '♮' : acc.startsWith('#') ? '♯' : '♭'}</text>}
                    <ellipse cx={x} cy={ys[k]} rx="6" ry="4.3" transform={`rotate(-20 ${x} ${ys[k]})`} fill={filled ? color : '#f7f0ea'} stroke={color} strokeWidth="1.6" />
                    {dotted && <circle cx={x + 10} cy={ys[k] - 2} r="1.6" fill={color} />}
                  </g>
                );
              })}
              {n.d < 4 && <line x1={stemX} x2={stemX} y1={stemUp ? Math.max(...ys) : Math.min(...ys)} y2={stemY2} stroke={color} strokeWidth="1.4" />}
              {Array.from({ length: flags }, (_, k) => (
                <path key={k} d={stemUp ? `M${stemX} ${stemY2 + k * 7} q 8 6 6 16` : `M${stemX} ${stemY2 - k * 7} q 8 -6 6 -16`} fill="none" stroke={color} strokeWidth="1.8" />
              ))}
              {tripletMid.has(i) && <text x={x - 3} y={stemUp ? Math.max(...ys) + 18 : Math.max(...ys) + 46} fontSize="11" fontStyle="italic" fill={color}>3</text>}
              {n.lig && i > 0 && <path d={`M${L.x[i - 1]} ${top + 4 * gap + 14} Q ${(L.x[i - 1] + x) / 2} ${top + 4 * gap + 26} ${x} ${top + 4 * gap + 14}`} fill="none" stroke={color} strokeWidth="1.3" />}
              {n.tr && (
                <g>
                  <text x={x - 7} y={Math.min(top - 4, Math.min(...ys) - 12)} fontSize="12" fontStyle="italic" fontWeight="700" fill={color}>tr</text>
                  <path d={`M${x + 6} ${Math.min(top - 8, Math.min(...ys) - 16)} q 2 -3 4 0 t 4 0 t 4 0 t 4 0`} fill="none" stroke={color} strokeWidth="1.3" />
                </g>
              )}
              {n.acc && <text x={x - 5} y={stemUp ? Math.max(...ys) + 18 : Math.min(...ys) - 10} fontSize="13" fontWeight="700" fill={color}>&gt;</text>}
              {bowMarks && n.b && (
                n.b === 'D'
                  ? <path d={`M${x - 5} 16 v-7 h10 v7`} fill="none" stroke={color} strokeWidth="2" />
                  : <path d={`M${x - 5} 8 L${x} 17 L${x + 5} 8`} fill="none" stroke={color} strokeWidth="1.8" />
              )}
              {hit}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Tablatura de 6 linhas (corda 1 em cima). As notas precisam de gs/fr, ou recebem a posição calculada. */
export function TabStrip({ notes, positions, meter = '4/4', pickup = 0, cur, onTap }: {
  notes: SeqNote[]; positions: { string: number; fret: number }[]; meter?: Meter; pickup?: number; cur?: number; onTap?: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const L = useMemo(() => layout(notes, meter, pickup, 34, 18), [notes, meter, pickup]);
  useFollow(ref, L.x, cur);
  const top = 22, gap = 13;
  const H = top + 5 * gap + 22;
  return (
    <div ref={ref} className="overflow-x-auto no-scrollbar rounded-2xl bg-ebony border border-line" aria-label="Tablatura">
      <svg width={L.width} height={H} viewBox={`0 0 ${L.width} ${H}`} role="img">
        {['e', 'B', 'G', 'D', 'A', 'E'].map((s, k) => (
          <g key={k}>
            <line x1="22" x2={L.width - 4} y1={top + k * gap} y2={top + k * gap} stroke="#6b5f57" />
            <text x="6" y={top + k * gap + 4} fontSize="11" fill="#bcaea4" fontFamily="ui-monospace, monospace">{s}</text>
          </g>
        ))}
        {L.bars.map((bx, k) => <line key={k} x1={bx} x2={bx} y1={top} y2={top + 5 * gap} stroke="#9a8f87" />)}
        {notes.map((n, i) => {
          const x = L.x[i];
          const on = i === cur;
          if (n.n === 'r') return on ? <rect key={i} x={x - 11} y={top - 10} width="22" height={5 * gap + 20} rx="6" fill="var(--acc)" opacity=".2" /> : null;
          const p = positions[i];
          if (!p) return null;
          const yy = top + (p.string - 1) * gap;
          const label = String(p.fret);
          return (
            <g key={i} onClick={onTap ? () => onTap(i) : undefined} style={onTap ? { cursor: 'pointer' } : undefined}>
              {on && <rect x={x - 12} y={top - 10} width="24" height={5 * gap + 20} rx="6" fill="var(--acc)" opacity=".22" />}
              <rect x={x - (label.length > 1 ? 9 : 6)} y={yy - 7} width={label.length > 1 ? 18 : 12} height="14" fill="#120f0e" />
              <text x={x} y={yy + 4.5} fontSize="13" fontWeight="700" textAnchor="middle" fill={on ? 'var(--acc)' : '#f7f0ea'} fontFamily="ui-monospace, monospace">{label}</text>
              {n.t && <text x={x - 14} y={top - 4} fontSize="11" fill="#facc15" fontWeight="700">{TECH_SHORT[n.t]}</text>}
              {n.b && <text x={x} y={H - 4} fontSize="11" fill="#bcaea4" textAnchor="middle">{n.b === 'D' ? '↓' : '↑'}</text>}
              {onTap && <rect x={x - 12} y="0" width="24" height={H} fill="transparent" />}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
