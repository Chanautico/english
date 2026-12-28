import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as act from './actions';
import { parseMoney } from './format';
import { attrXpUntil, balance, bossHp, gameToday, grant, penaltyRisk, revoke, titleFor, vaultSaved, xpToNext } from './rules';
import { stateSchema } from './schema';
import { freshStart, seed } from './seed';
import { currentBanner, exportJson, getState, parseBackup, replaceState } from './store';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 4, 20, 21, 0));
  replaceState(seed());
});
afterEach(() => {
  vi.runAllTimers();
  vi.useRealTimers();
});
const s = getState;

describe('progresso', () => {
  it('segue a fórmula e os títulos', () => {
    expect(xpToNext(4)).toBe(600);
    expect([1, 4, 5, 9, 10, 19, 20].map(titleFor)).toEqual(['Desperto', 'Desperto', 'Caçador de Rotinas', 'Caçador de Rotinas', 'Guardião do Grimório', 'Guardião do Grimório', 'Lorde das Cinzas']);
  });
  it('revoke desfaz grant mesmo atravessando vários níveis', () => {
    const st = seed();
    const before = structuredClone(st);
    const r = { attr: 'intelecto' as const, xp: 5000, gold: 70 };
    expect(grant(st, r).levels.length).toBeGreaterThan(1);
    revoke(st, r);
    expect(st).toEqual(before);
  });
  it('marcar e desmarcar missão volta ao mesmo estado', () => {
    const before = structuredClone(s());
    const q = s().quests.find((x) => !x.paid)!;
    act.toggleQuest(q.id);
    expect(s().player.gold).toBeGreaterThan(before.player.gold);
    act.toggleQuest(q.id);
    expect(s()).toEqual(before);
  });
  it('não deixa desfazer se o Ouro já foi gasto', () => {
    replaceState(freshStart(s()));
    act.saveReward(null, { name: 'Café', cost: 30 });
    const q = s().quests.find((x) => x.difficulty === 'dificil')!;
    act.toggleQuest(q.id);
    act.buyReward(s().treasury.rewards.at(-1)!.id);
    expect(act.toggleQuest(q.id)).toMatch(/gastou/);
    expect(s().quests.find((x) => x.id === q.id)!.paid).not.toBeNull();
  });
});

describe('dia', () => {
  it('check-in com tudo feito aumenta o streak e não pode repetir', () => {
    for (const q of s().quests) if (q.mandatory && !q.paid) act.toggleQuest(q.id);
    const streak = s().player.streak;
    expect(act.checkIn(s().day, 'ok')).toBeNull();
    expect(s().player.streak).toBe(streak + 1);
    expect(s().penalty).toBeNull();
    expect(s().quests.every((q) => !q.paid)).toBe(true);
    expect(s().day).toBe('2026-05-21');
    expect(act.checkIn(s().day, '')).toMatch(/começou/);
  });
  it('obrigatória pendente zera o streak e lista a pendência', () => {
    act.checkIn(s().day, '');
    expect(s().player.streak).toBe(0);
    expect(s().penalty!.mandatory).toContain('Treinar 45 minutos');
  });
  it('vira sozinho só depois da hora configurada', () => {
    expect(gameToday(4, new Date(2026, 4, 21, 3, 59))).toBe('2026-05-20');
    vi.setSystemTime(new Date(2026, 4, 21, 3, 0));
    act.syncDay();
    expect(s().day).toBe('2026-05-20');
    vi.setSystemTime(new Date(2026, 4, 21, 4, 1));
    act.syncDay();
    expect(s().day).toBe('2026-05-21');
    expect(s().journal[0].auto).toBe(true);
  });
  it('dias sem abrir quebram o streak mesmo com tudo feito', () => {
    for (const q of s().quests) if (!q.paid) act.toggleQuest(q.id);
    vi.setSystemTime(new Date(2026, 4, 23, 9, 0));
    act.syncDay();
    expect(s().player.streak).toBe(0);
    expect(s().penalty).toMatchObject({ mandatory: [], missedDays: 2 });
  });
});

it('Boss perde HP, é derrotado com espólio único e reabre ao desfazer', () => {
  const id = s().bosses[1].id;
  const b = () => s().bosses[1];
  const before = structuredClone(s());
  const open = b().steps.filter((x) => !x.paid).map((x) => x.id);
  open.forEach((x) => act.toggleStep(id, x));
  expect(bossHp(b()).hp).toBe(0);
  expect(b().spoils).not.toBeNull();
  open.reverse().forEach((x) => act.toggleStep(id, x));
  expect(s()).toEqual(before);
});

it('água paga ao cruzar a meta e devolve ao recuar', () => {
  const xp = s().player.xp;
  for (let i = 0; i < 6; i++) act.addWater(250);
  expect(s().player.xp).toBe(xp + 25);
  act.addWater(-250);
  expect(s().player.xp).toBe(xp);
});

describe('tesouraria', () => {
  it('aporte move saldo para o cofre; reaplicar o mesmo dinheiro não dá XP', () => {
    const v = s().treasury.vaults[1];
    const [bal, saved, xp] = [balance(s()), vaultSaved(s(), v), s().player.xp];
    act.moveVault(v.id, 20000);
    expect(balance(s())).toBe(bal - 20000);
    expect(vaultSaved(s(), v)).toBe(saved + 20000);
    expect(s().player.xp).toBe(xp + 20);
    act.moveVault(v.id, -20000);
    act.moveVault(v.id, 20000);
    expect(s().player.xp).toBe(xp + 20);
    expect(act.moveVault(v.id, 99999999)).toMatch(/insuficiente/);
  });
  it('excluir aporte devolve saldo e XP', () => {
    const before = structuredClone(s());
    act.moveVault(s().treasury.vaults[0].id, 10000);
    act.deleteTransaction(s().treasury.transactions.at(-1)!.id);
    expect(s()).toEqual(before);
  });
  it('compra de saúde lança e remove a saída', () => {
    const bal = balance(s());
    const i = s().alchemy.shopping[0];
    act.toggleShopping(i.id);
    expect(balance(s())).toBe(bal - i.cost);
    act.toggleShopping(i.id);
    expect(balance(s())).toBe(bal);
  });
  it('interpreta valores em reais', () => {
    expect(['1.234,56', '1234.56', 'R$ 50', '1.250', '0,5', 'abc', '-3'].map(parseMoney)).toEqual([123456, 123456, 5000, 125000, 50, null, null]);
  });
});

it('backup vai e volta, e lixo é recusado', () => {
  expect(parseBackup(exportJson())).toEqual(s());
  expect(() => parseBackup('{')).toThrow(/JSON/);
  expect(() => parseBackup('{"version":1}')).toThrow(/backup/);
  expect(stateSchema.safeParse(freshStart(s())).success).toBe(true);
});

it('risco de penalidade aparece só no fim do dia e some ao cumprir', () => {
  expect(penaltyRisk(s(), new Date(2026, 4, 20, 17, 59))).toBeNull();
  expect(penaltyRisk(s(), new Date(2026, 4, 20, 18, 0))).toEqual({ pending: 2, hoursLeft: 10 });
  expect(penaltyRisk(s(), new Date(2026, 4, 21, 3, 30))).toEqual({ pending: 2, hoursLeft: 1 });
  for (const q of s().quests) if (q.mandatory && !q.paid) act.toggleQuest(q.id);
  expect(penaltyRisk(s(), new Date(2026, 4, 20, 20, 0))).toBeNull();
});

it('soma o XP que falta para uma página distante', () => {
  expect(attrXpUntil({ level: 3, xp: 180 }, 5)).toBe(520);
  expect(attrXpUntil({ level: 5, xp: 10 }, 5)).toBe(0);
});

it('Boss e Level Up na mesma ação viram faixas em sequência', () => {
  const b = s().bosses[1];
  b.steps.filter((x) => !x.paid).forEach((x) => act.toggleStep(b.id, x.id));
  const seen: string[] = [];
  for (let i = 0; i < 100; i++) {
    vi.advanceTimersByTime(100);
    const t = currentBanner()?.title;
    if (t && seen.at(-1) !== t) seen.push(t);
  }
  expect(seen).toEqual(expect.arrayContaining(['INIMIGO ABATIDO', '[ LEVEL UP! ]']));
  expect(currentBanner()).toBeNull();
});
