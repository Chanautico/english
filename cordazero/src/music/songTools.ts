import type { SeqNote, Song, Track } from '../data/types';
import { parseNote, violinFingering, describeViolin, describeViolinExplicit, VIOLIN_STRINGS, guitarPosition, GUITAR_STRINGS } from './theory';

/** Completa direções de arco/palheta ausentes: alterna ↓↑ e recomeça em ↓ após pausas longas. */
export function withBows(notes: SeqNote[]): SeqNote[] {
  let next: 'D' | 'U' = 'D';
  let last: 'D' | 'U' | null = null;
  return notes.map((nt) => {
    if (nt.n === 'r') {
      if (nt.d >= 1) next = 'D';
      last = null;
      return nt;
    }
    // ligadura: continua na mesma arcada da nota anterior
    const slurred = nt.lig || (nt.t !== undefined && ['h', 'p', 's', 't'].includes(nt.t));
    const b = nt.b ?? (slurred && last ? last : next);
    last = b;
    next = b === 'D' ? 'U' : 'D';
    return { ...nt, b };
  });
}

/** Lê uma nota escrita como texto em passos de lição ("A4", "D5@2.1.3"). */
export { tok as parseToken } from './tokens';

const TECH: Record<string, string> = { h: 'hammer-on', p: 'pull-off', b: 'bend', s: 'slide', t: 'tapping', pm: 'palm mute' };
export const TECH_SHORT: Record<string, string> = { h: 'h', p: 'p', b: 'b', s: '/', t: 'T', pm: 'PM' };

export interface NoteInfo {
  rest: boolean;
  midi: number;
  pt: string;
  octave: number;
  stringLabel: string;
  fingerLabel: string;
  finger: number;
  stringIndex: number; // violino 0–3 / guitarra 0–5 (0 = corda 6)
  fret: number;        // guitarra
  semis: number;       // violino: semitons a partir da corda solta
  midi2?: number;      // corda dupla
  pt2?: string;
}

export function noteInfo(nt: SeqNote, track: Track): NoteInfo {
  const p = parseNote(nt.n);
  if (!p) {
    return { rest: true, midi: 0, pt: 'Pausa', octave: 0, stringLabel: '—', fingerLabel: 'Respire', finger: -1, stringIndex: -1, fret: -1, semis: -1 };
  }
  const p2 = nt.n2 ? parseNote(nt.n2) : null;
  const dbl = p2 ? { midi2: p2.midi, pt2: p2.pt } : {};
  if (track === 'violino') {
    let f = violinFingering(p.midi);
    if (nt.vs !== undefined) {
      const semis = p.midi - VIOLIN_STRINGS[nt.vs].midi;
      if (nt.f !== undefined && semis >= 0) f = describeViolinExplicit(nt.vs, semis, nt.f, nt.p ?? 1);
      else if (semis >= 0 && semis <= 8) f = describeViolin(nt.vs, semis);
    }
    let fingerLabel = f ? f.label : '—';
    if (p2) {
      const f2 = violinFingering(p2.midi);
      fingerLabel += ` + ${p2.pt} (${f2 ? (f2.finger === 0 ? `${f2.string} solta` : `dedo ${f2.finger}, ${f2.string}`) : '—'})`;
    }
    return {
      rest: false, midi: p.midi, pt: p.pt + (p2 ? ` + ${p2.pt}` : ''), octave: p.octave,
      stringLabel: f ? `Corda ${f.string}` : 'Posição alta',
      fingerLabel,
      finger: f?.finger ?? -1, stringIndex: f?.stringIndex ?? -1, fret: -1, semis: f?.semis ?? -1, ...dbl,
    };
  }
  let pos = nt.gs !== undefined && nt.fr !== undefined ? { string: nt.gs, fret: nt.fr } : guitarPosition(p.midi);
  if (!pos) pos = { string: 6, fret: 0 };
  const si = GUITAR_STRINGS.findIndex((g) => g.num === pos!.string);
  return {
    rest: false, midi: p.midi, pt: p.pt, octave: p.octave,
    stringLabel: `Corda ${pos.string} (${GUITAR_STRINGS[si].name})`,
    fingerLabel: (pos.fret === 0 ? 'Corda solta' : `Casa ${pos.fret}`) + (nt.t ? ` · ${TECH[nt.t]}` : ''),
    finger: pos.fret === 0 ? 0 : Math.min(4, Math.max(1, pos.fret)), stringIndex: si, fret: pos.fret, semis: -1, ...dbl,
  };
}

export function totalBeats(notes: SeqNote[]) {
  return notes.reduce((a, n) => a + n.d, 0);
}

/** Valida JSON vindo do editor/importador. */
export function validateSongJson(raw: unknown): { song?: Partial<Song>; notes?: SeqNote[]; error?: string } {
  const arr = Array.isArray(raw) ? raw : (raw as Song)?.notes;
  if (!Array.isArray(arr) || arr.length === 0) return { error: 'O JSON precisa ser uma lista de notas ou um objeto com "notes": [...]' };
  const notes: SeqNote[] = [];
  for (let i = 0; i < arr.length; i++) {
    const x = arr[i] as SeqNote;
    if (!x || typeof x.n !== 'string' || typeof x.d !== 'number' || !(x.d > 0)) {
      return { error: `Nota ${i + 1} inválida. Formato: {"n":"A4","d":1} (n = nota ou "r" para pausa, d = duração em semínimas).` };
    }
    if (x.n !== 'r' && !parseNote(x.n)) return { error: `Nota ${i + 1}: "${x.n}" não reconhecida. Use C4, F#4, Bb3…` };
    const clean: SeqNote = { n: x.n, d: x.d };
    if (x.b === 'D' || x.b === 'U') clean.b = x.b;
    if (typeof x.vs === 'number') clean.vs = x.vs;
    if (typeof x.gs === 'number') clean.gs = x.gs;
    if (typeof x.fr === 'number') clean.fr = x.fr;
    if (x.acc) clean.acc = true;
    if (typeof x.f === 'number') clean.f = x.f;
    if (typeof x.p === 'number') clean.p = x.p;
    if (typeof x.n2 === 'string' && parseNote(x.n2)) clean.n2 = x.n2;
    if (x.lig) clean.lig = true;
    if (typeof x.tr === 'string' && parseNote(x.tr)) clean.tr = x.tr;
    if (x.t && ['h', 'p', 'b', 's', 't', 'pm'].includes(x.t)) clean.t = x.t;
    notes.push(clean);
  }
  return { song: Array.isArray(raw) ? {} : (raw as Partial<Song>), notes };
}
