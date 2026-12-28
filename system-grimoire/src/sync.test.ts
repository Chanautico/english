import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k), clear: () => m.clear(),
  };
});
import original from './fixtures/save-v1-original.json';
import * as act from './actions';
import { SCHEMA_REV, type State } from './schema';
import { freshStart, seed } from './seed';
import { getState, migrateLegacy, openStore, previousState, readStore, userKey } from './store';
import { configProblem, isSecretKey } from './supabase';
import { flush, hasPending, pull, resolveConflict, same, startSync, stopSync, syncView, type Remote, type Row } from './sync';

/** Nuvem de mentira com a mesma regra do servidor: só grava se a base bater. */
function cloud() {
  const c = { row: null as Row | null, n: 0, writes: 0, down: false };
  const bump = (s: State) => {
    c.writes++;
    // jsonb devolve as chaves em outra ordem
    const data = Object.fromEntries(Object.entries(structuredClone(s)).reverse());
    c.row = { data, updatedAt: `t${++c.n}` };
    return c.row.updatedAt;
  };
  const net = () => { if (c.down) throw new TypeError('Failed to fetch'); };
  const remote: Remote = {
    rev: async () => { net(); return c.row?.updatedAt ?? null; },
    load: async () => { net(); return structuredClone(c.row); },
    insert: async (s) => { net(); return c.row ? null : bump(s); },
    update: async (s, base) => { net(); return c.row?.updatedAt === base ? bump(s) : null; },
  };
  return { c, remote, bump };
}
const KEY = userKey('u1');
const gold = () => getState().player.gold;
const earn = (s: State, n: number): State => ({ ...s, player: { ...s.player, gold: s.player.gold + n } });

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 4, 20, 12));
  openStore(KEY, freshStart(seed()), true);
});
afterEach(() => {
  stopSync();
  vi.useRealTimers();
});

describe('sincronização', () => {
  it('salva local na hora e junta várias mudanças em um envio após 1,5 s', async () => {
    const { c, remote } = cloud();
    startSync(remote, { base: null, dirty: 'user' });
    await pull();
    expect([c.writes, syncView().status]).toEqual([1, 'synced']);
    act.addWater(250);
    act.addWater(250);
    act.renamePlayer('Kael');
    expect(readStore(KEY)!.player.name).toBe('Kael');
    expect(syncView().status).toBe('saving');
    await vi.advanceTimersByTimeAsync(1400);
    expect(c.writes).toBe(1);
    await vi.advanceTimersByTimeAsync(200);
    expect([c.writes, syncView().status, hasPending()]).toEqual([2, 'synced', false]);
    expect(same(c.row!.data, getState())).toBe(true);
  });

  it('adota o que veio de outro aparelho quando aqui não há pendência', async () => {
    const { c, remote, bump } = cloud();
    startSync(remote, { base: null, dirty: 'user' });
    await pull();
    bump(earn(getState(), 500));
    const before = gold();
    await pull();
    expect(gold()).toBe(before + 500);
    expect(c.writes).toBe(2);
    expect(hasPending()).toBe(false);
  });

  it('sem internet guarda a pendência e envia quando voltar', async () => {
    const { c, remote } = cloud();
    startSync(remote, { base: null, dirty: 'user' });
    await pull();
    c.down = true;
    act.addWater(250);
    await vi.advanceTimersByTimeAsync(1600);
    expect([syncView().status, hasPending()]).toEqual(['offline', true]);
    // fecha e abre o app: a pendência sobrevive
    stopSync();
    startSync(remote);
    c.down = false;
    await pull();
    expect([c.writes, syncView().status]).toEqual([2, 'synced']);
  });

  it.each(['device', 'cloud'] as const)('mudança nos dois lados vira escolha, e a outra versão fica guardada (%s)', async (keep) => {
    const { c, remote, bump } = cloud();
    startSync(remote, { base: null, dirty: 'user' });
    await pull();
    const theirs = earn(getState(), 777);
    bump(theirs);
    act.renamePlayer('Local');
    await flush();
    expect(syncView().status).toBe('conflict');
    expect(getState().player.name).toBe('Local');
    expect(c.writes).toBe(2);
    resolveConflict(keep);
    await flush();
    await vi.advanceTimersByTimeAsync(2000);
    expect(syncView().status).toBe('synced');
    expect(same(c.row!.data, getState())).toBe(true);
    expect(getState().player.name === 'Local').toBe(keep === 'device');
    expect(previousState()!.player.name === 'Local').toBe(keep === 'cloud');
  });

  it('virada automática do dia nunca gera conflito: a nuvem vence', async () => {
    const { remote, bump } = cloud();
    startSync(remote, { base: null, dirty: 'user' });
    await pull();
    const theirs = earn(getState(), 50);
    vi.setSystemTime(new Date(2026, 4, 21, 12));
    act.syncDay();
    bump({ ...theirs, day: '2026-05-21' });
    await flush();
    expect(syncView().status).toBe('synced');
    expect(gold()).toBe(theirs.player.gold);
    expect(getState().penalty).toBeNull();
  });

  it('mudança feita durante o envio também sobe', async () => {
    const { c, remote } = cloud();
    let release = () => {};
    const slow: Remote = { ...remote, insert: async (s) => { await new Promise<void>((r) => (release = r)); return remote.insert(s); } };
    startSync(slow, { base: null, dirty: 'user' });
    const p = flush();
    await vi.advanceTimersByTimeAsync(0);
    act.renamePlayer('Depois');
    release();
    await p;
    expect(hasPending()).toBe(true);
    await vi.advanceTimersByTimeAsync(1600);
    expect((c.row!.data as State).player.name).toBe('Depois');
    expect(hasPending()).toBe(false);
  });

  it('não regrava dados ilegíveis nem de uma versão mais nova', async () => {
    for (const data of [{ lixo: 1 }, { ...getState(), rev: SCHEMA_REV + 1, novo: true }]) {
      const { c, remote } = cloud();
      c.row = { data, updatedAt: 'x' };
      startSync(remote, { base: 'antiga', dirty: 'user' });
      await pull();
      expect(syncView().status).toBe('error');
      act.addWater(250);
      await vi.advanceTimersByTimeAsync(3000);
      expect(c.row).toEqual({ data, updatedAt: 'x' });
    }
  });

  it('trocar de conta no meio de um envio não grava na conta errada', async () => {
    const a = cloud(), b = cloud();
    startSync(a.remote, { base: null, dirty: 'user' });
    const p = flush();
    stopSync();
    openStore(userKey('u2'), earn(getState(), 9), true);
    startSync(b.remote, { base: null, dirty: 'user' });
    await p;
    await pull();
    expect(b.c.writes).toBe(1);
    expect((b.c.row!.data as State).player.gold).toBe(9);
    expect(localStorage.getItem(`${KEY}_sync`)).toContain('"user"');
  });
});

describe('troca de nome', () => {
  it('traz o progresso da chave antiga e só apaga depois de conferir', () => {
    localStorage.setItem('system_grimoire_v1', JSON.stringify(original));
    migrateLegacy();
    expect(readStore('grimoire_v1')).toMatchObject(original);
    expect(localStorage.getItem('system_grimoire_v1')).toBeNull();
  });
  it('não passa por cima de progresso novo', () => {
    localStorage.setItem('grimoire_v1', JSON.stringify(getState()));
    localStorage.setItem('system_grimoire_v1', JSON.stringify(original));
    migrateLegacy();
    expect(readStore('grimoire_v1')!.player.level).toBe(1);
    expect(localStorage.getItem('system_grimoire_v1')).not.toBeNull();
  });
});

it('configuração: ausente, incompleta, inválida ou com chave secreta cai no Modo Local', () => {
  const jwt = (role: string) => `x.${btoa(JSON.stringify({ role }))}.y`;
  expect(configProblem('', '')).toMatch(/não foi configurada/);
  expect(configProblem('https://a.supabase.co', '')).toMatch(/ANON_KEY/);
  expect(configProblem('a b', 'sb_publishable_x')).toMatch(/endereço/);
  expect(configProblem('https://a.supabase.co', 'sb_secret_x')).toMatch(/secreta/);
  expect(isSecretKey(jwt('service_role'))).toBe(true);
  expect(configProblem('https://a.supabase.co', jwt('anon'))).toBeNull();
  expect(configProblem('https://a.supabase.co', 'sb_publishable_x')).toBeNull();
});
