// Leitor de Notação ABC (subconjunto prático): cabeçalhos X T M L Q K, notas, pausas,
// acidentes (^ _ =), oitavas (, '), durações (2, /2, 3/2, /), ritmo pontuado (> <),
// arco (v = ↓ puxar, u = ↑ empurrar), acento (L ou !accent!), acordes [..] (usa a 1ª nota).
import type { SeqNote } from '../data/types';
import type { Meter } from '../audio/metronome';

const SHARPS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLATS = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
const KEY_COUNT: Record<string, number> = {
  C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7,
  Am: 0, Em: 1, Bm: 2, 'F#m': 3, 'C#m': 4, 'G#m': 5, 'D#m': 6, Dm: -1, Gm: -2, Cm: -3, Fm: -4, Bbm: -5, Ebm: -6,
};

export interface AbcResult { title?: string; meter?: Meter; bpm?: number; key?: string; notes: SeqNote[]; warnings: string[] }

function keyAccidentals(k: string): Record<string, string> {
  const m = /^([A-G][#b]?)(m|min|maj|dor|mix)?/i.exec(k.trim());
  const acc: Record<string, string> = {};
  if (!m) return acc;
  const root = m[1][0].toUpperCase() + m[1].slice(1);
  const minor = m[2] && /^m(in)?$/i.test(m[2]);
  const count = KEY_COUNT[root + (minor ? 'm' : '')] ?? 0;
  if (count > 0) SHARPS.slice(0, count).forEach((l) => (acc[l] = '#'));
  if (count < 0) FLATS.slice(0, -count).forEach((l) => (acc[l] = 'b'));
  return acc;
}

function parseFrac(s: string): number {
  if (!s) return 1;
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  const m = /^(\d*)\/(\d*)$/.exec(s);
  if (m) {
    const num = m[1] ? parseInt(m[1], 10) : 1;
    const den = m[2] ? parseInt(m[2], 10) : 2;
    return num / den;
  }
  const slashes = /^\/+$/.exec(s);
  if (slashes) return Math.pow(0.5, s.length);
  return 1;
}

export function parseABC(src: string): AbcResult {
  const warnings: string[] = [];
  const out: AbcResult = { notes: [], warnings };
  let unit = 1 / 8;
  let keyAcc: Record<string, string> = {};
  const body: string[] = [];
  for (const raw of src.split(/\r?\n/)) {
    const line = raw.replace(/%.*$/, '').trim();
    if (!line) continue;
    const h = /^([A-Za-z]):\s*(.*)$/.exec(line);
    if (h && 'XTMLQKCRSNOZBDHPIWw'.includes(h[1])) {
      const [, f, v] = h;
      if (f === 'T' && !out.title) out.title = v;
      if (f === 'M') {
        const mm = v.replace('C|', '2/2').replace('C', '4/4');
        if (['2/4', '3/4', '4/4', '6/8'].includes(mm)) out.meter = mm as Meter;
        else warnings.push(`Compasso ${v} será tratado como 4/4.`);
        if (mm === '6/8' && !src.includes('L:')) unit = 1 / 8;
      }
      if (f === 'L') unit = parseFrac(v.trim()) || 1 / 8;
      if (f === 'Q') {
        const q = /(?:(\d+)\/(\d+)\s*=\s*)?(\d+)/.exec(v);
        if (q) {
          const beat = q[1] ? parseInt(q[1], 10) / parseInt(q[2], 10) : 1 / 4;
          out.bpm = Math.round(parseInt(q[3], 10) * (beat / 0.25));
        }
      }
      if (f === 'K') { out.key = v.trim(); keyAcc = keyAccidentals(v); }
      continue;
    }
    body.push(line);
  }
  const text = body.join(' ');
  const re = /(!accent!|!upbow!|!downbow!|[uvL.~])|([\^=_]{0,2})([A-Ga-gz])([,']*)(\d*\/*\d*)|([|:\]]+)|([<>])|(\[)|("[^"]*")/g;
  let barAcc: Record<string, string> = {};
  let pendingBow: 'D' | 'U' | undefined;
  let pendingAcc = false;
  let broken: '>' | '<' | null = null;
  let inChord = false;
  let chordTaken = false;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m[9]) continue; // cifras/textos entre aspas
    if (m[1]) {
      const deco = m[1];
      if (deco === 'v' || deco === '!downbow!') pendingBow = 'D';
      else if (deco === 'u' || deco === '!upbow!') pendingBow = 'U';
      else if (deco === 'L' || deco === '!accent!') pendingAcc = true;
      continue;
    }
    if (m[6]) {
      if (m[6].includes(']') && inChord) inChord = false;
      if (m[6].includes('|')) barAcc = {};
      continue;
    }
    if (m[7]) { broken = m[7] as '>' | '<'; continue; }
    if (m[8]) { inChord = true; chordTaken = false; continue; }
    const pendingAccidental = m[2] || '';
    const letterRaw = m[3];
    if (!letterRaw) continue;
    if (inChord && chordTaken) continue;
    if (inChord) chordTaken = true;
    const len = parseFrac(m[5]) * unit * 4; // em semínimas
    let note: SeqNote;
    if (letterRaw === 'z') {
      note = { n: 'r', d: len };
    } else {
      const upper = letterRaw.toUpperCase();
      let octave = letterRaw === upper ? 4 : 5;
      for (const c of m[4]) octave += c === "'" ? 1 : -1;
      let acc = '';
      if (pendingAccidental) {
        acc = pendingAccidental === '^' ? '#' : pendingAccidental === '^^' ? '##' : pendingAccidental === '_' ? 'b' : pendingAccidental === '__' ? 'bb' : '';
        barAcc[upper + octave] = pendingAccidental === '=' ? 'n' : acc;
      } else if (barAcc[upper + octave] !== undefined) {
        acc = barAcc[upper + octave] === 'n' ? '' : barAcc[upper + octave];
      } else {
        acc = keyAcc[upper] ?? '';
      }
      note = { n: `${upper}${acc}${octave}`, d: len };
      if (pendingBow) note.b = pendingBow;
      if (pendingAcc) note.acc = true;
    }
    pendingBow = undefined;
    pendingAcc = false;
    if (broken && out.notes.length) {
      const prev = out.notes[out.notes.length - 1];
      const tot = prev.d + note.d;
      if (broken === '>') { prev.d = tot * 0.75; note.d = tot * 0.25; } else { prev.d = tot * 0.25; note.d = tot * 0.75; }
      broken = null;
    }
    out.notes.push(note);
  }
  if (!out.notes.length) warnings.push('Nenhuma nota encontrada. Confira se há uma linha de música depois do K:.');
  return out;
}

/** Converte notas internas para ABC (L:1/8), para exportar/editar. */
export function toABC(title: string, meter: string, bpm: number, notes: SeqNote[]): string {
  const lines = [`X:1`, `T:${title}`, `M:${meter}`, `L:1/8`, `Q:1/4=${bpm}`, `K:C`];
  const barLen = meter === '6/8' ? 6 : meter === '3/4' ? 6 : meter === '2/4' ? 4 : 8;
  let acc = 0;
  const parts: string[] = [];
  for (const n of notes) {
    const eighths = Math.round(n.d * 2 * 1000) / 1000;
    const inv = 1 / eighths;
    const dur = eighths === 1 ? '' : Number.isInteger(eighths) ? String(eighths)
      : Number.isInteger(inv) ? (inv === 2 ? '/' : `/${inv}`) : Number.isInteger(eighths * 2) ? `${eighths * 2}/2` : `${Math.round(eighths * 4)}/4`;
    let s = '';
    if (n.b) s += n.b === 'D' ? 'v' : 'u';
    if (n.acc) s += 'L';
    if (n.n === 'r') s += 'z';
    else {
      const mm = /^([A-G])(#{1,2}|b{1,2}|)(-?\d)$/.exec(n.n)!;
      const accent = mm[2] === '#' ? '^' : mm[2] === '##' ? '^^' : mm[2] === 'b' ? '_' : mm[2] === 'bb' ? '__' : '';
      const oct = parseInt(mm[3], 10);
      const letter = oct >= 5 ? mm[1].toLowerCase() : mm[1];
      const marks = oct >= 5 ? "'".repeat(oct - 5) : ','.repeat(4 - oct);
      s += accent + letter + marks;
    }
    s += dur;
    parts.push(s);
    acc += eighths;
    if (acc >= barLen - 1e-6) { parts.push('|'); acc = 0; }
  }
  lines.push(parts.join(' '));
  return lines.join('\n');
}
