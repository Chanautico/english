import type { Meter } from '../audio/metronome';

export type Track = 'violino' | 'guitarra';
export type Level = 'facil' | 'intermediario' | 'avancado';

/** Uma nota de sequência (exercício ou música). Durações em tempos de semínima (colcheia = 0.5). */
export interface SeqNote {
  n: string;          // "F#4", "Bb3" ou "r" (pausa)
  d: number;          // duração em semínimas
  b?: 'D' | 'U';      // arco/palheta: D = ↓ (puxar / para baixo), U = ↑ (empurrar / para cima)
  vs?: number;        // violino: corda forçada (0=Sol … 3=Mi)
  gs?: number;        // guitarra: número da corda (1–6)
  fr?: number;        // guitarra: casa
  acc?: boolean;      // acento
  f?: number;         // violino: dedo forçado (0–4) — use com vs
  p?: number;         // violino: posição (1, 3, 5…)
  n2?: string;        // corda dupla: segunda nota
  t?: 'h' | 'p' | 'b' | 's' | 't' | 'pm'; // guitarra: hammer, pull, bend, slide, tapping, palm mute
  lig?: boolean;      // ligada à nota anterior (mesma arcada)
  tr?: string;        // trinado: nota auxiliar de cima (ex.: "C5")
}

export interface Song {
  id: string;
  title: string;
  source: string;
  level: Level;
  bpm: number;        // semínimas por minuto
  meter: Meter;
  key: string;
  focus: string;
  tips: string[];
  unlockXp: number;
  notes: SeqNote[];
  sections?: { name: string; start: number; end: number }[];
  custom?: boolean;
  pickup?: number;    // anacruse, em semínimas (para as barras de compasso)
  approx?: boolean;   // melodia aproximada (confira de ouvido)
  keySig?: number;    // armadura na partitura: >0 sustenidos, <0 bemóis
}

export type Step =
  | { type: 'text'; title: string; body: string; tip?: string }
  | { type: 'check'; title: string; items: string[] }
  | { type: 'quiz'; q: string; options: string[]; answer: number; explain: string }
  | { type: 'listen'; title: string; body?: string; notes: string[]; gap?: number }
  | { type: 'tuner'; title: string; body?: string }
  | { type: 'metronome'; title: string; body: string; bpm: number; meter: Meter; seconds: number }
  | { type: 'practice'; title: string; body: string; notes: SeqNote[]; bpm: number; meter: Meter }
  | { type: 'fingerboard'; title: string; body: string; notes: string[] }
  | { type: 'chords'; title: string; body: string; chords: string[] }
  | { type: 'strum'; title: string; body: string; chords: string[]; pattern: string; bpm: number }
  | { type: 'staff'; title: string; body: string; notes: SeqNote[]; meter?: Meter }
  | { type: 'staffquiz'; title: string; body?: string; pool: string[]; rounds: number }
  | { type: 'hold'; title: string; body: string; note: string; seconds: number; vibrato?: boolean; from?: string }
  | { type: 'dynamics'; title: string; body: string }
  | { type: 'scale'; title: string; body: string; positions: string; root?: string }
  | { type: 'jam'; title: string; body: string; chords: string[]; bpm: number; beatsPerChord: number; pattern?: string; positions?: string };

export interface Lesson {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  xp: number;
  steps: Step[];
}

export interface Module {
  id: string;
  index: number;
  title: string;
  goal: string;
  lessons: Lesson[];
}

export interface Phase {
  id: 'iniciante' | 'intermediario' | 'avancado';
  title: string;
  modules: Module[];
  /** Módulos ainda não publicados nesta versão (mapa do que vem). */
  upcoming?: { index: number; title: string; topics: string }[];
}
