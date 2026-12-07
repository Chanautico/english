import type { SeqNote, Song, Track } from '../data/types';
import { parseNote, violinFingering, describeViolin, VIOLIN_STRINGS, guitarPosition, GUITAR_STRINGS } from './theory';

/** Completa direções de arco/palheta ausentes: alterna ↓↑ e recomeça em ↓ após pausas longas. */
export function withBows(notes: SeqNote[]): SeqNote[] {
  let next: 'D' | 'U' = 'D';
  return notes.map((nt) => {
    if (nt.n === 'r') {
      if (nt.d >= 1) next = 'D';
      return nt;
    }
    const b = nt.b ?? next;
    next = b === 'D' ? 'U' : 'D';
    return { ...nt, b };
  });
}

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
}

export function noteInfo(nt: SeqNote, track: Track): NoteInfo {
  const p = parseNote(nt.n);
  if (!p) {
    return { rest: true, midi: 0, pt: 'Pausa', octave: 0, stringLabel: '—', fingerLabel: 'Respire', finger: -1, stringIndex: -1, fret: -1, semis: -1 };
  }
  if (track === 'violino') {
    let f = violinFingering(p.midi);
    if (nt.vs !== undefined) {
      const semis = p.midi - VIOLIN_STRINGS[nt.vs].midi;
      if (semis >= 0 && semis <= 8) f = describeViolin(nt.vs, semis);
    }
    return {
      rest: false, midi: p.midi, pt: p.pt, octave: p.octave,
      stringLabel: f ? `Corda ${f.string}` : 'Fora da 1ª posição',
      fingerLabel: f ? f.label : '—',
      finger: f?.finger ?? -1, stringIndex: f?.stringIndex ?? -1, fret: -1, semis: f?.semis ?? -1,
    };
  }
  let pos = nt.gs !== undefined && nt.fr !== undefined ? { string: nt.gs, fret: nt.fr } : guitarPosition(p.midi);
  if (!pos) pos = { string: 6, fret: 0 };
  const si = GUITAR_STRINGS.findIndex((g) => g.num === pos!.string);
  return {
    rest: false, midi: p.midi, pt: p.pt, octave: p.octave,
    stringLabel: `Corda ${pos.string} (${GUITAR_STRINGS[si].name})`,
    fingerLabel: pos.fret === 0 ? 'Corda solta' : `Casa ${pos.fret}`,
    finger: pos.fret === 0 ? 0 : Math.min(4, Math.max(1, pos.fret)), stringIndex: si, fret: pos.fret, semis: -1,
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
    notes.push(clean);
  }
  return { song: Array.isArray(raw) ? {} : (raw as Partial<Song>), notes };
}
