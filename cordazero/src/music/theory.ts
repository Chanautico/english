// Teoria: nomes de notas em português, frequências e digitações de violino/guitarra.
export const PT_SHARP = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];
const LETTER_PT: Record<string, string> = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export interface ParsedNote { midi: number; pt: string; letter: string; acc: string; octave: number }

/** "F#4", "Bb3", "C5" → dados da nota. Retorna null para pausas ("r") ou texto inválido. */
export function parseNote(name: string): ParsedNote | null {
  const m = /^([A-Ga-g])(#{1,2}|b{1,2}|)(-?\d)$/.exec(name.trim());
  if (!m) return null;
  const letter = m[1].toUpperCase();
  const acc = m[2];
  const octave = parseInt(m[3], 10);
  const shift = acc.startsWith('#') ? acc.length : -acc.length;
  const midi = (octave + 1) * 12 + LETTER_PC[letter] + shift;
  const accPt = acc === '#' ? '#' : acc === '##' ? '𝄪' : acc === 'b' ? '♭' : acc === 'bb' ? '𝄫' : '';
  return { midi, pt: LETTER_PT[letter] + accPt, letter, acc, octave };
}

export function midiToFreq(midi: number, a4 = 440) {
  return a4 * Math.pow(2, (midi - 69) / 12);
}
export function freqToMidi(freq: number, a4 = 440) {
  return 69 + 12 * Math.log2(freq / a4);
}
export function midiToName(midi: number) {
  const pc = ((midi % 12) + 12) % 12;
  return { pt: PT_SHARP[pc], octave: Math.floor(midi / 12) - 1 };
}
const EN_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function midiToSci(midi: number) {
  return EN_SHARP[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
}

/** Análise do que o microfone ouviu. */
export function analyzeFreq(freq: number, a4 = 440) {
  const m = freqToMidi(freq, a4);
  const nearest = Math.round(m);
  const cents = Math.round((m - nearest) * 100);
  return { midi: nearest, cents, exact: m, ...midiToName(nearest) };
}

// ---------- Violino ----------
export const VIOLIN_STRINGS = [
  { name: 'Sol', sci: 'G3', midi: 55 },
  { name: 'Ré', sci: 'D4', midi: 62 },
  { name: 'Lá', sci: 'A4', midi: 69 },
  { name: 'Mi', sci: 'E5', midi: 76 },
];

export interface ViolinFinger { string: string; stringIndex: number; finger: number; label: string; semis: number }

/** Digitação na 1ª posição (a padrão para iniciantes). */
export function violinFingering(midi: number): ViolinFinger | null {
  // escolhe a corda mais aguda em que a nota cabe entre corda solta (0) e 3º dedo alto (6)
  for (let i = VIOLIN_STRINGS.length - 1; i >= 0; i--) {
    const semis = midi - VIOLIN_STRINGS[i].midi;
    if (semis >= 0 && semis <= 6) return describeViolin(i, semis);
  }
  // 4º dedo na corda Mi (Si5) ou acima
  const top = VIOLIN_STRINGS.length - 1;
  const semis = midi - VIOLIN_STRINGS[top].midi;
  if (semis >= 7 && semis <= 8) return describeViolin(top, semis);
  return null;
}

export function describeViolin(stringIndex: number, semis: number): ViolinFinger {
  const map: Record<number, [number, string]> = {
    0: [0, 'Corda solta'],
    1: [1, 'Dedo 1 baixo'],
    2: [1, 'Dedo 1'],
    3: [2, 'Dedo 2 baixo'],
    4: [2, 'Dedo 2 alto'],
    5: [3, 'Dedo 3'],
    6: [3, 'Dedo 3 alto'],
    7: [4, 'Dedo 4'],
    8: [4, 'Dedo 4 alto'],
  };
  const [finger, label] = map[semis] ?? [4, 'Dedo 4 (extensão)'];
  return { string: VIOLIN_STRINGS[stringIndex].name, stringIndex, finger, label, semis };
}

// ---------- Guitarra ----------
// índice 0 = corda 6 (Mi grave) … índice 5 = corda 1 (Mi agudo)
export const GUITAR_STRINGS = [
  { name: 'Mi grave', num: 6, sci: 'E2', midi: 40 },
  { name: 'Lá', num: 5, sci: 'A2', midi: 45 },
  { name: 'Ré', num: 4, sci: 'D3', midi: 50 },
  { name: 'Sol', num: 3, sci: 'G3', midi: 55 },
  { name: 'Si', num: 2, sci: 'B3', midi: 59 },
  { name: 'Mi agudo', num: 1, sci: 'E4', midi: 64 },
];

export function guitarMidi(stringNum: number, fret: number) {
  const s = GUITAR_STRINGS.find((g) => g.num === stringNum)!;
  return s.midi + fret;
}

/** Posição sugerida na região aberta (casas 0–4). */
export function guitarPosition(midi: number): { string: number; fret: number } | null {
  for (let i = GUITAR_STRINGS.length - 1; i >= 0; i--) {
    const fret = midi - GUITAR_STRINGS[i].midi;
    if (fret >= 0 && fret <= 4) return { string: GUITAR_STRINGS[i].num, fret };
  }
  for (let i = GUITAR_STRINGS.length - 1; i >= 0; i--) {
    const fret = midi - GUITAR_STRINGS[i].midi;
    if (fret >= 0 && fret <= 15) return { string: GUITAR_STRINGS[i].num, fret };
  }
  return null;
}

// Acordes: frets da corda 6 → 1 (-1 = não tocar)
export interface ChordShape { name: string; label: string; frets: number[]; fingers?: (number | null)[]; baseFret?: number }
export const CHORDS: Record<string, ChordShape> = {
  Em: { name: 'Em', label: 'Mi menor', frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null] },
  Am: { name: 'Am', label: 'Lá menor', frets: [-1, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null] },
  C: { name: 'C', label: 'Dó maior', frets: [-1, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
  D: { name: 'D', label: 'Ré maior', frets: [-1, -1, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2] },
  G: { name: 'G', label: 'Sol maior', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3] },
  E: { name: 'E', label: 'Mi maior', frets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null] },
  E5: { name: 'E5', label: 'Power chord de Mi', frets: [0, 2, 2, -1, -1, -1], fingers: [null, 1, 1, null, null, null] },
  A5: { name: 'A5', label: 'Power chord de Lá', frets: [-1, 0, 2, 2, -1, -1], fingers: [null, null, 1, 1, null, null] },
  G5: { name: 'G5', label: 'Power chord de Sol', frets: [3, 5, 5, -1, -1, -1], fingers: [1, 3, 4, null, null, null] },
  C5: { name: 'C5', label: 'Power chord de Dó', frets: [-1, 3, 5, 5, -1, -1], fingers: [null, 1, 3, 4, null, null] },
  D5: { name: 'D5', label: 'Power chord de Ré', frets: [-1, 5, 7, 7, -1, -1], fingers: [null, 1, 3, 4, null, null] },
};

export function chordFreqs(c: ChordShape, a4 = 440) {
  return c.frets
    .map((f, i) => (f < 0 ? null : midiToFreq(GUITAR_STRINGS[i].midi + f, a4)))
    .filter((x): x is number => x !== null);
}
