import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Song, Track } from '../data/types';
import { BUILTIN_SONGS } from '../data/songs';
import { setMasterVolume } from '../audio/engine';

const KEY = 'cordazero:v1';

export interface Settings {
  a4: number;
  freeMode: boolean;
  wakeLock: boolean;
  volume: number;
  countIn: boolean;
  tolerance: number; // cents aceitos na validação
}

export interface AppState {
  track: Track | null;
  xp: number;
  streak: { count: number; best: number; last: string | null };
  completed: Record<string, { at: string; xp: number }>;
  unlockedSongs: string[];
  songStats: Record<string, { plays: number; best: number; mastered?: boolean }>;
  customSongs: Song[];
  practice: Record<string, number>; // data → segundos
  badges: string[];
  settings: Settings;
}

const DEFAULT: AppState = {
  track: null,
  xp: 0,
  streak: { count: 0, best: 0, last: null },
  completed: {},
  unlockedSongs: [],
  songStats: {},
  customSongs: [],
  practice: {},
  badges: [],
  settings: { a4: 440, freeMode: false, wakeLock: false, volume: 0.8, countIn: true, tolerance: 35 },
};

export function todayStr(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function yesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayStr(d);
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    const p = JSON.parse(raw);
    return { ...DEFAULT, ...p, settings: { ...DEFAULT.settings, ...p.settings }, streak: { ...DEFAULT.streak, ...p.streak } };
  } catch {
    return DEFAULT;
  }
}

/** Lê e valida um arquivo de backup. Campos ausentes ou estranhos voltam ao padrão. */
export function parseBackup(raw: string): { ok: true; state: AppState; summary: string } | { ok: false; error: string } {
  let obj: unknown;
  try { obj = JSON.parse(raw); } catch { return { ok: false, error: 'O arquivo não é um JSON válido.' }; }
  const o = obj as { app?: string; data?: Partial<AppState> };
  if (!o || o.app !== 'CordaZero' || typeof o.data !== 'object' || !o.data) {
    return { ok: false, error: 'Este arquivo não é um backup do CordaZero.' };
  }
  const d = o.data;
  const num = (v: unknown, def: number) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : def);
  const obj2 = <T,>(v: unknown, def: T): T => (v && typeof v === 'object' && !Array.isArray(v) ? (v as T) : def);
  const state: AppState = {
    track: d.track === 'violino' || d.track === 'guitarra' ? d.track : DEFAULT.track,
    xp: num(d.xp, 0),
    streak: { ...DEFAULT.streak, ...obj2(d.streak, {}) },
    completed: obj2(d.completed, {}),
    unlockedSongs: Array.isArray(d.unlockedSongs) ? d.unlockedSongs.filter((x) => typeof x === 'string') : [],
    songStats: obj2(d.songStats, {}),
    customSongs: Array.isArray(d.customSongs) ? d.customSongs.filter((c) => c && typeof c.id === 'string' && Array.isArray(c.notes)).map((c) => ({ ...c, custom: true })) : [],
    practice: obj2(d.practice, {}),
    badges: Array.isArray(d.badges) ? d.badges.filter((x) => typeof x === 'string') : [],
    settings: { ...DEFAULT.settings, ...obj2(d.settings, {}) },
  };
  const summary = `${state.xp} XP · ${Object.keys(state.completed).length} lições · ${state.customSongs.length} música(s) importada(s)`;
  return { ok: true, state, summary };
}

export interface Toast { id: number; text: string; kind: 'xp' | 'info' | 'unlock' }

interface Ctx {
  s: AppState;
  setTrack: (t: Track) => void;
  completeLesson: (id: string, xp: number) => void;
  addXp: (xp: number, reason?: string) => void;
  recordSong: (id: string, accuracy: number, tempoPct: number) => void;
  saveCustomSong: (song: Song) => void;
  deleteCustomSong: (id: string) => void;
  addPractice: (seconds: number) => void;
  award: (badge: string, label: string) => void;
  setSettings: (p: Partial<Settings>) => void;
  reset: () => void;
  exportData: () => string;
  importData: (raw: string) => { ok: true; summary: string } | { ok: false; error: string };
  toasts: Toast[];
  toast: (text: string, kind?: Toast['kind']) => void;
  allSongs: Song[];
  isSongUnlocked: (s: Song) => boolean;
}

const C = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<AppState>(load);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const tid = useRef(0);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* modo privado/cota */ }
  }, [s]);
  useEffect(() => { setMasterVolume(s.settings.volume); }, [s.settings.volume]);

  const toast = useCallback((text: string, kind: Toast['kind'] = 'info') => {
    const id = ++tid.current;
    setToasts((t) => [...t.slice(-2), { id, text, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  /** Aplica XP + ofensiva + desbloqueios de músicas. */
  const gain = useCallback((prev: AppState, xp: number): { next: AppState; unlocked: Song[] } => {
    const today = todayStr();
    let streak = prev.streak;
    if (streak.last !== today) {
      const count = streak.last === yesterdayStr() ? streak.count + 1 : 1;
      streak = { count, best: Math.max(streak.best, count), last: today };
    }
    const total = prev.xp + xp;
    const unlocked = BUILTIN_SONGS.filter((sg) => total >= sg.unlockXp && !prev.unlockedSongs.includes(sg.id));
    return {
      next: { ...prev, xp: total, streak, unlockedSongs: [...prev.unlockedSongs, ...unlocked.map((u) => u.id)] },
      unlocked,
    };
  }, []);

  const applyGain = useCallback((xp: number, mutate?: (st: AppState) => AppState, msg?: string) => {
    let unlockedNow: Song[] = [];
    setS((prev) => {
      const base = mutate ? mutate(prev) : prev;
      const { next, unlocked } = gain(base, xp);
      unlockedNow = unlocked;
      return next;
    });
    // feedback fora do setState
    window.setTimeout(() => {
      if (xp > 0) toast(`+${xp} XP${msg ? ' · ' + msg : ''}`, 'xp');
      unlockedNow.forEach((u) => toast(`Nova música desbloqueada: ${u.title}!`, 'unlock'));
    }, 0);
  }, [gain, toast]);

  const ctx = useMemo<Ctx>(() => ({
    s,
    toasts,
    toast,
    setTrack: (t) => setS((p) => ({ ...p, track: t })),
    completeLesson: (id, xp) => {
      if (s.completed[id]) { toast('Lição revisada! Continue assim.'); return; }
      applyGain(xp, (p) => ({ ...p, completed: { ...p.completed, [id]: { at: todayStr(), xp } } }), 'lição concluída');
    },
    addXp: (xp, reason) => applyGain(xp, undefined, reason),
    recordSong: (id, accuracy, tempoPct) => {
      const prevStat = s.songStats[id] ?? { plays: 0, best: 0 };
      const mastered = accuracy >= 0.9 && tempoPct >= 100;
      const xp = Math.round(10 + accuracy * 20 * (tempoPct / 100)) + (mastered && !prevStat.mastered ? 50 : 0);
      applyGain(xp, (p) => ({
        ...p,
        songStats: { ...p.songStats, [id]: { plays: prevStat.plays + 1, best: Math.max(prevStat.best, accuracy), mastered: prevStat.mastered || mastered } },
      }), mastered && !prevStat.mastered ? 'música dominada!' : 'música');
    },
    saveCustomSong: (song) => setS((p) => ({ ...p, customSongs: [...p.customSongs.filter((c) => c.id !== song.id), song] })),
    deleteCustomSong: (id) => setS((p) => ({ ...p, customSongs: p.customSongs.filter((c) => c.id !== id) })),
    addPractice: (sec) => setS((p) => {
      const d = todayStr();
      return { ...p, practice: { ...p.practice, [d]: (p.practice[d] ?? 0) + sec } };
    }),
    award: (badge, label) => {
      if (s.badges.includes(badge)) return;
      setS((p) => (p.badges.includes(badge) ? p : { ...p, badges: [...p.badges, badge] }));
      toast(`Conquista: ${label}`, 'unlock');
    },
    setSettings: (patch) => setS((p) => ({ ...p, settings: { ...p.settings, ...patch } })),
    reset: () => setS({ ...DEFAULT }),
    exportData: () => JSON.stringify({ app: 'CordaZero', version: 1, exportedAt: new Date().toISOString(), data: s }, null, 1),
    importData: (raw) => {
      const r = parseBackup(raw);
      if (!r.ok) return r;
      setS(r.state);
      return { ok: true, summary: r.summary };
    },
    allSongs: [...BUILTIN_SONGS, ...s.customSongs],
    isSongUnlocked: (sg) => !!sg.custom || s.settings.freeMode || s.unlockedSongs.includes(sg.id) || s.xp >= sg.unlockXp,
  }), [s, toasts, toast, applyGain]);

  return <C.Provider value={ctx}>{children}</C.Provider>;
}

export function useStore() {
  const c = useContext(C);
  if (!c) throw new Error('useStore fora do StoreProvider');
  return c;
}

/** Conta tempo de prática enquanto `active` for verdadeiro. */
export function usePracticeTimer(active: boolean) {
  const { addPractice } = useStore();
  const ref = useRef(addPractice);
  ref.current = addPractice;
  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => ref.current(15), 15000);
    return () => window.clearInterval(t);
  }, [active]);
}
