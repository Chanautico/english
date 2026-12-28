import { useSyncExternalStore } from 'react';
import { uid } from './format';
import { GameError } from './rules';
import { parseState, type State } from './schema';
import { seed } from './seed';

/** Dados do Modo Local. Cada conta tem a própria chave, para nunca misturar jogadores. */
export const LOCAL_KEY = 'grimoire_v1';
export const userKey = (id: string) => `${LOCAL_KEY}_${id}`;
const LEGACY_KEY = 'system_grimoire_v1';

/** Traz os dados do nome antigo do app. A chave antiga só sai depois que a cópia confere. */
export function migrateLegacy() {
  try {
    for (const suffix of ['', '_anterior', '_corrompido']) {
      const old = localStorage.getItem(LEGACY_KEY + suffix);
      if (old === null) continue;
      if (localStorage.getItem(LOCAL_KEY + suffix) === null) localStorage.setItem(LOCAL_KEY + suffix, old);
      else if (suffix === '' && localStorage.getItem(LOCAL_KEY) !== old) continue; // já existe progresso novo: não apaga o antigo
      if (localStorage.getItem(LOCAL_KEY + suffix) === old) localStorage.removeItem(LEGACY_KEY + suffix);
    }
  } catch { /* sem armazenamento, nada a migrar */ }
}

/* ---------- Avisos flutuantes ---------- */
export type ToastKind = 'xp' | 'good' | 'gold' | 'bad' | 'plain';
export interface Toast { id: string; kind: ToastKind; text: string }
export interface Banner { id: string; kind: 'boss' | 'goal' | 'level'; title: string; text: string; detail: string }
export interface Float { id: string; kind: 'xp' | 'gold'; text: string; x: number; y: number }
export interface Fx {
  toasts: Omit<Toast, 'id'>[];
  /** Textos que sobem do ponto tocado */
  floats: Omit<Float, 'id' | 'x' | 'y'>[];
  /** Faixas cinematográficas, exibidas uma de cada vez */
  banners: Omit<Banner, 'id'>[];
}

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

let toasts: Toast[] = [];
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

export const BANNER_MS = 2800;
let banner: Banner | null = null;
let bannerQueue: Banner[] = [];
let bannerTimer: ReturnType<typeof setTimeout> | undefined;
function nextBanner() {
  banner = bannerQueue.shift() ?? null;
  bannerTimer = banner ? setTimeout(nextBanner, BANNER_MS) : undefined;
  emit();
}
export function queueBanners(list: Fx['banners']) {
  if (!list.length) return;
  bannerQueue.push(...list.map((b) => ({ ...b, id: uid() })));
  // A espera deixa a barra de HP ou XP terminar o movimento antes da faixa.
  bannerTimer ??= setTimeout(nextBanner, list[0].kind === 'boss' ? 1000 : 450);
}
export const currentBanner = () => banner;
export const useBanner = () => useSyncExternalStore(subscribe, currentBanner);

let floats: Float[] = [];
let touch = { x: 0, y: 0 };
if (typeof window !== 'undefined') {
  window.addEventListener('click', (e) => {
    // Clique por teclado não tem coordenadas: usa o próprio elemento.
    const r = e.detail === 0 && e.target instanceof Element ? e.target.getBoundingClientRect() : null;
    touch = r ? { x: r.left + Math.min(r.width / 2, 120), y: r.top } : { x: e.clientX, y: e.clientY };
  }, true);
}
function launchFloats(list: Fx['floats']) {
  if (!list.length || typeof window === 'undefined') return;
  const x = Math.min(Math.max(touch.x, 56), window.innerWidth - 120);
  const y = Math.max(touch.y, 110);
  const added = list.map((f, i) => ({ ...f, id: uid(), x: x + i * 14, y: y - 26 + i * 22 }));
  floats = [...floats, ...added].slice(-8);
  setTimeout(() => {
    floats = floats.filter((f) => !added.includes(f));
    emit();
  }, 1400);
  emit();
}
export const useFloats = () => useSyncExternalStore(subscribe, () => floats);

/* ---------- Estado persistido ---------- */
let key = LOCAL_KEY;
export const activeKey = () => key;

/** Lê um estado salvo. Nunca descarta dados ilegíveis: guarda uma cópia antes de devolver null. */
export function readStore(k: string): State | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(k);
    if (!raw) return null;
    const r = parseState(JSON.parse(raw));
    if (!r.success) throw r.error;
    return r.data;
  } catch {
    if (raw) {
      try {
        localStorage.setItem(`${k}_corrompido`, raw);
      } catch { /* sem armazenamento */ }
      setTimeout(() => toast('Progresso salvo ilegível. Guardei uma cópia dele neste aparelho.', 'bad'));
    }
    return null;
  }
}

migrateLegacy();
let state = readStore(LOCAL_KEY) ?? seed();
let warned = false;
let saveHook: ((auto: boolean) => void) | null = null;
/** Avisado a cada mudança feita neste aparelho. auto = virada do dia, sem ação do jogador. */
export const onSave = (hook: typeof saveHook) => void (saveHook = hook);

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    warned = false;
  } catch {
    if (!warned) toast('O navegador não deixou salvar. Exporte um backup nas configurações.', 'bad');
    warned = true;
  }
}

/** Troca o jogador ativo (Modo Local ou uma conta). */
export function openStore(k: string, next: State, persist = false) {
  key = k;
  state = next;
  if (persist) save();
  emit();
}
/** Recebe o estado vindo da nuvem, sem marcá-lo como mudança deste aparelho. */
export function adoptState(next: State) {
  state = next;
  save();
  emit();
}
export function dropStore(k: string) {
  try {
    for (const suffix of ['', '_anterior', '_corrompido']) localStorage.removeItem(k + suffix);
  } catch { /* nada a apagar */ }
}

export const getState = () => state;
export const useGame = () => useSyncExternalStore(subscribe, () => state);

export function replaceState(next: State, auto = false) {
  state = next;
  saveHook?.(auto);
  save();
  emit();
}

/**
 * Aplica uma mudança de forma atômica sobre uma cópia do estado.
 * Se a regra lançar GameError nada é alterado, e a mensagem é devolvida.
 */
export function update(change: (s: State, fx: Fx) => void, auto = false): string | null {
  const draft = structuredClone(state);
  const fx: Fx = { toasts: [], floats: [], banners: [] };
  try {
    change(draft, fx);
  } catch (e) {
    if (e instanceof GameError) return e.message;
    throw e;
  }
  replaceState(draft, auto);
  fx.toasts.forEach((t) => toast(t.text, t.kind));
  launchFloats(fx.floats);
  queueBanners(fx.banners);
  return null;
}

/** Mostra o erro de uma ação fora de formulários. */
export const tell = (error: string | null) => {
  if (error) toast(error, 'bad');
};

if (typeof window !== 'undefined') {
  // Outra aba salvou: adota o estado dela sem regravar.
  window.addEventListener('storage', (e) => {
    if (e.key !== key || !e.newValue) return;
    try {
      const r = parseState(JSON.parse(e.newValue));
      if (!r.success) return;
      state = r.data;
      emit();
    } catch { /* ignora gravação inválida */ }
  });
}

/* ---------- Backup ---------- */
const undoKey = () => `${key}_anterior`;
export function keepCopy(old: State) {
  try {
    localStorage.setItem(undoKey(), JSON.stringify(old));
  } catch { /* sem espaço para a cópia: segue com a troca que o jogador confirmou */ }
}
/** Troca tudo (importar, resetar) guardando uma cópia do estado que sai. */
export function swapState(next: State) {
  keepCopy(state);
  replaceState(next);
}
export function previousState(): State | null {
  try {
    const raw = localStorage.getItem(undoKey());
    const r = raw ? parseState(JSON.parse(raw)) : null;
    return r?.success ? r.data : null;
  } catch {
    return null;
  }
}

export const exportJson = () => JSON.stringify(state, null, 2);
export function parseBackup(text: string): State {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new GameError('Isso não é um JSON válido.');
  }
  const r = parseState(json);
  if (!r.success) {
    const where = r.error.issues[0]?.path.join('.') || 'raiz';
    throw new GameError(`Este arquivo não é um backup do GRIMOIRE (problema em "${where}").`);
  }
  return r.data;
}
