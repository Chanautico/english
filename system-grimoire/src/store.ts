import { useSyncExternalStore } from 'react';
import { uid } from './format';
import { GameError } from './rules';
import { stateSchema, type State } from './schema';
import { seed } from './seed';

export const STORAGE_KEY = 'system_grimoire_v1';

/* ---------- Avisos flutuantes ---------- */
export type ToastKind = 'xp' | 'good' | 'gold' | 'bad' | 'plain';
export interface Toast { id: string; kind: ToastKind; text: string }
export interface Fx { toasts: Omit<Toast, 'id'>[]; levelUp: number | null }

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

let toasts: Toast[] = [];
let levelUp: number | null = null;
let levelTimer: ReturnType<typeof setTimeout>;

export function toast(text: string, kind: ToastKind = 'plain') {
  const t = { id: uid(), text, kind };
  toasts = [...toasts, t].slice(-4);
  emit();
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id);
    emit();
  }, 3600);
}
export const useToasts = () => useSyncExternalStore(subscribe, () => toasts);
export const useLevelUp = () => useSyncExternalStore(subscribe, () => levelUp);

/* ---------- Estado persistido ---------- */
function read(): State {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    return stateSchema.parse(JSON.parse(raw));
  } catch {
    // Nunca descarta dados ilegíveis: guarda uma cópia antes de recomeçar.
    if (raw) {
      try {
        localStorage.setItem(`${STORAGE_KEY}_corrompido`, raw);
      } catch { /* sem armazenamento */ }
      setTimeout(() => toast('Progresso salvo ilegível. Guardei uma cópia e abri os exemplos.', 'bad'));
    }
    return seed();
  }
}

let state = read();
let warned = false;

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    warned = false;
  } catch {
    if (!warned) toast('O navegador não deixou salvar. Exporte um backup nas configurações.', 'bad');
    warned = true;
  }
}

export const getState = () => state;
export const useGame = () => useSyncExternalStore(subscribe, () => state);

export function replaceState(next: State) {
  state = next;
  save();
  emit();
}

/**
 * Aplica uma mudança de forma atômica sobre uma cópia do estado.
 * Se a regra lançar GameError nada é alterado, e a mensagem é devolvida.
 */
export function update(change: (s: State, fx: Fx) => void): string | null {
  const draft = structuredClone(state);
  const fx: Fx = { toasts: [], levelUp: null };
  try {
    change(draft, fx);
  } catch (e) {
    if (e instanceof GameError) return e.message;
    throw e;
  }
  replaceState(draft);
  fx.toasts.forEach((t) => toast(t.text, t.kind));
  if (fx.levelUp) {
    levelUp = fx.levelUp;
    clearTimeout(levelTimer);
    levelTimer = setTimeout(() => {
      levelUp = null;
      emit();
    }, 2800);
    emit();
  }
  return null;
}

/** Mostra o erro de uma ação fora de formulários. */
export const tell = (error: string | null) => {
  if (error) toast(error, 'bad');
};

if (typeof window !== 'undefined') {
  // Outra aba salvou: adota o estado dela sem regravar.
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      state = stateSchema.parse(JSON.parse(e.newValue));
      emit();
    } catch { /* ignora gravação inválida */ }
  });
}

/* ---------- Backup ---------- */
export const exportJson = () => JSON.stringify(state, null, 2);
export function parseBackup(text: string): State {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new GameError('Isso não é um JSON válido.');
  }
  const r = stateSchema.safeParse(json);
  if (!r.success) {
    const where = r.error.issues[0]?.path.join('.') || 'raiz';
    throw new GameError(`Este arquivo não é um backup do Grimoire (problema em "${where}").`);
  }
  return r.data;
}
