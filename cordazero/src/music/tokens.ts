// Notação compacta usada no conteúdo do app.
// Violino/geral:  [~]NOTA[+NOTA2][:dur][:D|U][:tr=NOTA][!][@corda.dedo.posição]   (tr = trinado)
//   ex.: "D5:1:D!"  "~E5:0.5"  "D4+A4:2"  "F#5:1@2.1.5" (corda Lá, dedo 1, 5ª posição)
// Guitarra (tab): [~]CORDA/CASA[:dur][:D|U][:h|p|b|s|t|pm][!]   ex.: "3/7:0.5:U:h"
import type { SeqNote } from '../data/types';
import { GUITAR_STRINGS, midiToSci } from './theory';

export function tok(raw: string, defDur = 1): SeqNote {
  let t = raw;
  const x: SeqNote = { n: 'r', d: defDur };
  if (t.startsWith('~')) { x.lig = true; t = t.slice(1); }
  const at = t.indexOf('@');
  if (at >= 0) {
    const [vs, f, p] = t.slice(at + 1).split('.').map(Number);
    x.vs = vs; x.f = f; x.p = p || 1;
    t = t.slice(0, at);
  }
  if (t.endsWith('!')) { x.acc = true; t = t.slice(0, -1); }
  const [note, dur, ...rest] = t.split(':');
  const [n1, n2] = note.split('+');
  x.n = n1;
  if (n2) x.n2 = n2;
  if (dur) x.d = parseFloat(dur);
  for (const r of rest) {
    if (r === 'D' || r === 'U') x.b = r;
    else if (r.startsWith('tr=')) x.tr = r.slice(3);
    else if (['h', 'p', 'b', 's', 't', 'pm'].includes(r)) x.t = r as SeqNote['t'];
  }
  return x;
}

export const seq = (s: string, d = 1): SeqNote[] => s.trim().split(/\s+/).map((t) => tok(t, d));

export function tabTok(raw: string, defDur = 1): SeqNote {
  let t = raw;
  let lig = false;
  if (t.startsWith('~')) { lig = true; t = t.slice(1); }
  let acc = false;
  if (t.endsWith('!')) { acc = true; t = t.slice(0, -1); }
  const [pos, dur, ...rest] = t.split(':');
  const [str, fret] = pos.split('/').map(Number);
  const midi = GUITAR_STRINGS.find((g) => g.num === str)!.midi + fret;
  const x: SeqNote = { n: midiToSci(midi), d: dur ? parseFloat(dur) : defDur, gs: str, fr: fret };
  for (const r of rest) {
    if (r === 'D' || r === 'U') x.b = r;
    else if (['h', 'p', 'b', 's', 't', 'pm'].includes(r)) x.t = r as SeqNote['t'];
  }
  if (lig) x.lig = true;
  if (acc) x.acc = true;
  return x;
}

export const tab = (s: string, d = 1): SeqNote[] => s.trim().split(/\s+/).map((t) => tabTok(t, d));
