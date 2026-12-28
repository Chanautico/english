import { useSyncExternalStore } from 'react';
import { parseState, SCHEMA_REV, type State } from './schema';
import { activeKey, adoptState, getState, keepCopy, onSave, replaceState } from './store';

/**
 * Sincronização de um estado por usuário.
 * O localStorage é sempre salvo primeiro; a nuvem recebe depois, com espera de 1,5 s.
 * Cada gravação só vale se a nuvem ainda estiver na versão que este aparelho conhece (base).
 * Se outro aparelho gravou antes, nada é sobrescrito sem o jogador escolher.
 */
export interface Row { data: unknown; updatedAt: string }
export interface Remote {
  rev(): Promise<string | null>;
  load(): Promise<Row | null>;
  /** null = a linha já existe */
  insert(state: State): Promise<string | null>;
  /** null = a nuvem não está mais na versão base */
  update(state: State, base: string): Promise<string | null>;
}
export type SyncStatus = 'local' | 'saving' | 'synced' | 'offline' | 'error' | 'conflict';
export interface Conflict { cloud: State; updatedAt: string }
interface Meta {
  base: string | null;
  /** auto = só a virada do dia mudou algo; nesse caso a nuvem pode vencer sem perguntar */
  dirty: 'none' | 'auto' | 'user';
}

const DEBOUNCE_MS = 1500;
let remote: Remote | null = null;
let view: { status: SyncStatus; conflict: Conflict | null; problem: string | null } = { status: 'local', conflict: null, problem: null };
let timer: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();
/** Mudança feita nesta aba que ainda não subiu */
let mine = false;

const listeners = new Set<() => void>();
function show(status: SyncStatus, extra: { conflict?: Conflict | null; problem?: string | null } = {}) {
  view = { status, conflict: extra.conflict ?? null, problem: extra.problem ?? null };
  listeners.forEach((l) => l());
}
export const syncView = () => view;
export const useSync = () => useSyncExternalStore((l) => { listeners.add(l); return () => void listeners.delete(l); }, syncView);

const metaKey = () => `${activeKey()}_sync`;
function readMeta(): Meta {
  try {
    const m = JSON.parse(localStorage.getItem(metaKey()) ?? '') as Meta;
    if ((m.base === null || typeof m.base === 'string') && ['none', 'auto', 'user'].includes(m.dirty)) return m;
  } catch { /* sem registro ainda */ }
  // Sem registro não dá para saber o que já subiu: trata como mudança do jogador e, se divergir, pergunta.
  return { base: null, dirty: 'user' };
}
function writeMeta(m: Meta) {
  try {
    localStorage.setItem(metaKey(), JSON.stringify(m));
  } catch { /* o aviso de armazenamento já sai do store */ }
}

/** jsonb não preserva a ordem das chaves, então comparar texto não serve. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((k) => k in y && same(x[k], y[k]));
}

export class CloudDataError extends Error {}
export function readCloud(raw: unknown): State {
  if (Number((raw as { rev?: unknown } | null)?.rev) > SCHEMA_REV) throw new CloudDataError('Outro aparelho usa uma versão mais nova do GRIMOIRE. Recarregue a página para atualizar.');
  const r = parseState(raw);
  if (!r.success) throw new CloudDataError('Os dados da nuvem estão ilegíveis. Nada foi sobrescrito.');
  return r.data;
}

/* ---------- Ciclo de vida ---------- */
export function startSync(r: Remote, first?: Meta) {
  stopSync();
  remote = r;
  if (first) writeMeta(first);
  onSave((auto) => {
    const m = readMeta();
    writeMeta({ ...m, dirty: auto && m.dirty !== 'user' ? 'auto' : 'user' });
    mine = true;
    schedule();
  });
  show(readMeta().dirty === 'none' ? 'synced' : 'saving');
}
export function stopSync() {
  clearTimeout(timer);
  onSave(null);
  remote = null;
  mine = false;
  show('local');
}
export const hasPending = () => !!remote && (mine || readMeta().dirty !== 'none');
/** Apaga do aparelho o controle da conta aberta. */
export function forgetSync() {
  try {
    localStorage.removeItem(metaKey());
  } catch { /* nada a apagar */ }
}

function schedule(ms = DEBOUNCE_MS) {
  if (view.conflict) return;
  show('saving');
  clearTimeout(timer);
  timer = setTimeout(() => void enqueue(push), ms);
}
/** Uma operação por vez, na ordem. Erros viram status e nunca quebram a fila. */
function enqueue(job: (r: Remote) => Promise<void>) {
  const run = async () => {
    const r = remote;
    if (!r || view.conflict) return;
    try {
      await job(r);
    } catch (e) {
      if (remote !== r) return;
      if (e instanceof CloudDataError) return show('error', { problem: e.message });
      const { status, code, message = '' } = e as { status?: number; code?: string; message?: string };
      const network = !code && !status && /fetch|network|load failed|timeout|timed out|abort/i.test(`${(e as Error).name} ${message}`);
      show(network || navigator.onLine === false ? 'offline' : 'error', {
        problem: network ? null : code === '42P01' || code === 'PGRST205' ? 'A tabela user_grimoire_data não existe. Rode o script SQL no Supabase.' : code === '42501' ? 'O Supabase recusou o acesso. Rode o script SQL de novo e entre outra vez.' : 'A nuvem recusou a gravação. Seus dados estão salvos neste aparelho.',
      });
    }
  };
  const p = queue.then(run);
  queue = p;
  return p;
}

async function push(r: Remote) {
  const m = readMeta();
  if (m.dirty === 'none' && !mine) return show('synced');
  show('saving');
  const snapshot = getState();
  const updated = m.base === null ? await r.insert(snapshot) : await r.update(snapshot, m.base);
  if (remote !== r) return;
  if (updated === null) {
    const row = await r.load();
    if (remote !== r) return;
    if (row) return reconcile(row);
    // A linha sumiu da nuvem: recria a partir deste aparelho.
    writeMeta({ base: null, dirty: 'user' });
    return schedule(0);
  }
  if (getState() !== snapshot) {
    writeMeta({ base: updated, dirty: readMeta().dirty });
    return schedule();
  }
  mine = false;
  writeMeta({ base: updated, dirty: 'none' });
  show('synced');
}

/** A nuvem mudou desde a última vez: decide entre adotar, ignorar ou perguntar. */
function reconcile(row: Row) {
  const cloud = readCloud(row.data);
  const m = readMeta();
  if (!same(cloud, getState())) {
    if (m.dirty === 'user') return show('conflict', { conflict: { cloud, updatedAt: row.updatedAt } });
    adoptState(cloud);
  }
  mine = false;
  writeMeta({ base: row.updatedAt, dirty: 'none' });
  show('synced');
}

/** Traz novidades de outros aparelhos e envia o que ficou pendente. Fora de conta, não faz nada. */
export function pull(): Promise<void> {
  if (!remote) return Promise.resolve();
  if (navigator.onLine === false) {
    if (!view.conflict) show('offline');
    return Promise.resolve();
  }
  return enqueue(async (r) => {
    const rev = await r.rev();
    if (remote !== r) return;
    if (rev === readMeta().base) return push(r);
    const row = rev === null ? null : await r.load();
    if (remote !== r) return;
    if (row) return reconcile(row);
    writeMeta({ base: null, dirty: 'user' });
    return push(r);
  });
}
/** Envia agora o que estiver esperando (sair, trocar de app). */
export function flush(): Promise<void> {
  if (!hasPending()) return Promise.resolve();
  clearTimeout(timer);
  return enqueue(push);
}

export function resolveConflict(keep: 'device' | 'cloud') {
  const c = view.conflict;
  if (!c) return;
  if (keep === 'cloud') {
    keepCopy(getState());
    adoptState(c.cloud);
    mine = false;
    writeMeta({ base: c.updatedAt, dirty: 'none' });
    show('synced');
  } else {
    keepCopy(c.cloud);
    writeMeta({ base: c.updatedAt, dirty: 'user' });
    show('saving');
    replaceState(getState());
    void flush();
  }
}
