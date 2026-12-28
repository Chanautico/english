import { addDays, daysBetween, isoDate, monthsBetween, toDate, today } from './format';
import type { Attr, Boss, BossStep, Difficulty, JournalEntry, Purchase, Reward, ShopReward, State, Vault } from './schema';

/** Regras do jogo: números e cálculos puros, sem React nem armazenamento. */

export class GameError extends Error {}

export const xpToNext = (level: number) => level * 150;
export const attrXpToNext = (level: number) => level * 100;
export const levelUpGold = (newLevel: number) => newLevel * 25;

export const titleFor = (level: number) =>
  level >= 20 ? 'Mestre das Brasas' : level >= 10 ? 'Guardião do Grimório' : level >= 5 ? 'Caçador de Rotinas' : 'Desperto';

export const QUEST_REWARD: Record<Difficulty, { xp: number; gold: number }> = {
  facil: { xp: 15, gold: 8 },
  media: { xp: 25, gold: 15 },
  dificil: { xp: 50, gold: 30 },
};
export const STEP_REWARD: Record<Difficulty, { hp: number; xp: number; gold: number }> = {
  facil: { hp: 100, xp: 60, gold: 40 },
  media: { hp: 200, xp: 100, gold: 75 },
  dificil: { hp: 350, xp: 160, gold: 120 },
};
export const BOSS_SPOILS: Reward = { attr: 'disciplina', xp: 300, gold: 250 };
export const ROUTINE_REWARD: Reward = { attr: 'vitalidade', xp: 10, gold: 2 };
/** Bônus por fechar todos os passos de skincare de um turno */
export const TURN_BONUS: Reward = { attr: 'vitalidade', xp: 0, gold: 20 };
export const MEAL_REWARD: Reward = { attr: 'vitalidade', xp: 8, gold: 2 };
export const WATER_REWARD: Reward = { attr: 'vitalidade', xp: 25, gold: 15 };
export const VAULT_SPOILS: Reward = { attr: 'fortuna', xp: 200, gold: 200 };

/** 1 XP a cada R$ 10 novos no cofre, de 5 a 100 XP por aporte. */
export const depositXp = (newCents: number) =>
  newCents <= 0 ? 0 : Math.min(100, Math.max(5, Math.round(newCents / 1000)));

export const graceReward = (streak: number): Reward => ({
  attr: 'disciplina',
  xp: 30 + Math.min(streak, 10) * 2,
  gold: 20,
});
export const GRACE_FAILED: Reward = { attr: 'disciplina', xp: 10, gold: 0 };

/** Soma a recompensa e devolve os níveis alcançados. */
export function grant(s: State, r: Reward) {
  const p = s.player;
  const levels: number[] = [];
  const attrLevels: number[] = [];
  p.xp += r.xp;
  p.gold += r.gold;
  while (p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    p.level++;
    p.gold += levelUpGold(p.level);
    levels.push(p.level);
  }
  const a = s.attributes[r.attr];
  a.xp += r.xp;
  while (a.xp >= attrXpToNext(a.level)) {
    a.xp -= attrXpToNext(a.level);
    a.level++;
    attrLevels.push(a.level);
  }
  return { levels, attrLevels };
}

/** Inverso exato de grant, inclusive níveis e bônus de nível. Falha se o Ouro já foi gasto. */
export function revoke(s: State, r: Reward) {
  const p = s.player;
  let { level, xp, gold } = p;
  xp -= r.xp;
  gold -= r.gold;
  while (xp < 0 && level > 1) {
    gold -= levelUpGold(level);
    level--;
    xp += xpToNext(level);
  }
  if (gold < 0) throw new GameError('Você já gastou o Ouro dessa recompensa. Não dá para desfazer.');
  Object.assign(p, { level, xp: Math.max(0, xp), gold });
  const a = s.attributes[r.attr];
  a.xp -= r.xp;
  while (a.xp < 0 && a.level > 1) {
    a.level--;
    a.xp += attrXpToNext(a.level);
  }
  a.xp = Math.max(0, a.xp);
}

export const stepHp = (st: BossStep) => STEP_REWARD[st.difficulty].hp;
export function bossHp(b: Boss) {
  const max = b.steps.reduce((t, st) => t + stepHp(st), 0);
  const hp = b.steps.reduce((t, st) => t + (st.paid ? 0 : stepHp(st)), 0);
  return { hp, max };
}
export const nextBoss = (s: State) =>
  s.bosses
    .map((boss) => ({ boss, ...bossHp(boss) }))
    .filter((b) => b.hp > 0)
    .sort((a, b) => a.hp - b.hp)[0];

/** Saldo ao fim de um dia (hoje, por padrão). */
export function balance(s: State, until = today()) {
  return s.treasury.transactions.reduce(
    (t, x) => (x.date > until ? t : x.type === 'entrada' ? t + x.amount : t - x.amount),
    0,
  );
}
export function monthTotals(s: State, ym: string) {
  const out = { entrada: 0, saida: 0, cofre: 0 };
  for (const x of s.treasury.transactions) if (x.date.startsWith(ym)) out[x.type] += x.amount;
  return out;
}
export const vaultSaved = (s: State, v: Vault) =>
  s.treasury.transactions.reduce((t, x) => (x.vaultId === v.id ? t + x.amount : t), v.initial);

export type BudgetLevel = 'ok' | 'warn' | 'danger' | 'over';
export function budgetStatus(s: State, ym: string) {
  const { budget } = s.treasury;
  if (!budget) return null;
  const spent = monthTotals(s, ym).saida;
  const pct = (spent / budget) * 100;
  const level: BudgetLevel = pct > 100 ? 'over' : pct > 95 ? 'danger' : pct >= 75 ? 'warn' : 'ok';
  return { budget, spent, pct, left: budget - spent, level };
}

/** Lado prático de um Boss: dinheiro, prazo e hábito. */
export function bossPlan(s: State, b: Boss, now = today()) {
  const vault = s.treasury.vaults.find((v) => v.id === b.vaultId) ?? null;
  const saved = vault ? vaultSaved(s, vault) : 0;
  const monthsLeft = b.deadline ? monthsBetween(now, b.deadline) : null;
  const missing = b.cost ? Math.max(0, b.cost - saved) : 0;
  return {
    vault, saved, missing, monthsLeft,
    /** Quanto guardar por mês, contando o atual, para chegar no prazo */
    perMonth: missing && monthsLeft !== null && monthsLeft >= 0 ? Math.ceil(missing / (monthsLeft + 1)) : null,
    quest: s.quests.find((q) => q.id === b.questId) ?? null,
  };
}

/** Antes da hora de virada ainda vale o dia anterior. */
export function gameToday(resetHour: number, now = new Date()) {
  const iso = isoDate(now);
  return now.getHours() < resetHour ? addDays(iso, -1) : iso;
}

export const activeQuests = (s: State) => s.quests.filter((q) => !q.paused);
export const restCovers = (s: State, day: string) =>
  !!s.rest && day >= s.rest.since && (!s.rest.until || day <= s.rest.until);

export function nutrition(s: State) {
  const foods = s.alchemy.meals.flatMap((m) => m.foods);
  return { kcal: foods.reduce((t, f) => t + f.kcal, 0), protein: foods.reduce((t, f) => t + f.protein, 0) };
}

/* ---------- Loja ---------- */
/** Compras antigas não guardavam o prêmio de origem; nelas vale o nome. */
export const purchasesOf = (s: State, r: ShopReward) =>
  s.treasury.purchases.filter((p: Purchase) => (p.rewardId ? p.rewardId === r.id : p.name === r.name));
export function rewardStatus(s: State, r: ShopReward) {
  const bought = purchasesOf(s, r);
  const last = bought.reduce<string | null>((d, p) => (!d || p.date > d ? p.date : d), null);
  const wait = last && r.cooldown ? Math.max(0, r.cooldown - daysBetween(last, today())) : 0;
  return { times: bought.length, last, wait, soldOut: r.stock === 0, missing: Math.max(0, r.cost - s.player.gold) };
}

/* ---------- Calendário de consistência ---------- */
export type DayStatus = 'perfect' | 'cleared' | 'failed' | 'rest' | 'none' | 'open' | 'future';
/** Cinco semanas de domingo a sábado terminando na semana atual: sempre cobre os últimos 28 dias. */
export function calendar(s: State, now = gameToday(s.settings.resetHour)) {
  const start = addDays(now, -toDate(now).getDay() - 28);
  const byDate = new Map<string, JournalEntry>();
  for (const j of s.journal) if (!byDate.has(j.date)) byDate.set(j.date, j);
  const cells = Array.from({ length: 35 }, (_, i) => {
    const date = addDays(start, i);
    const entry = byDate.get(date);
    let status: DayStatus = 'none';
    if (date > now) status = 'future';
    else if (entry) status = entry.success ? (entry.done === entry.total ? 'perfect' : 'cleared') : entry.rest ? 'rest' : 'failed';
    else if (date === now) status = 'open';
    return { date, status, entry };
  });
  const won = cells.filter((c) => c.status === 'perfect' || c.status === 'cleared').length;
  return { cells, won, counted: won + cells.filter((c) => c.status === 'failed').length };
}

/** Fim do dia (18h em diante, até a virada) com missão obrigatória em aberto. */
export function penaltyRisk(s: State, now = new Date()) {
  const { resetHour } = s.settings;
  const late = now.getHours() >= 18 || now.getHours() < resetHour;
  if (!late || restCovers(s, s.day) || s.day !== gameToday(resetHour, now)) return null;
  const pending = activeQuests(s).filter((q) => q.mandatory && !q.paid).length;
  return pending ? { pending, hoursLeft: Math.ceil((resetHour + 24 - now.getHours() - now.getMinutes() / 60) % 24 || 24) } : null;
}

/** XP que falta para um atributo alcançar certo nível. */
export function attrXpUntil(a: { level: number; xp: number }, target: number) {
  let total = -a.xp;
  for (let l = a.level; l < target; l++) total += attrXpToNext(l);
  return Math.max(0, total);
}

export interface Spell {
  id: string;
  level: number;
  name: string;
  text: string;
  difficulty: Difficulty;
}
/** Páginas do Grimório: rotinas liberadas pelo nível de cada atributo. */
export const SPELLS: Record<Attr, Spell[]> = {
  vitalidade: [
    { id: 'v1', level: 1, name: 'Alongar por 5 minutos ao acordar', text: 'Solta coluna e quadril antes do dia começar.', difficulty: 'facil' },
    { id: 'v2', level: 2, name: 'Caminhar 20 minutos ao ar livre', text: 'De preferência com luz da manhã.', difficulty: 'media' },
    { id: 'v3', level: 3, name: 'Dormir antes das 23h30', text: 'Recuperação é onde o treino vira resultado.', difficulty: 'media' },
    { id: 'v4', level: 5, name: 'Bater a meta de proteína do dia', text: 'Distribua entre as quatro refeições.', difficulty: 'media' },
    { id: 'v5', level: 8, name: 'Treino completo com progressão de carga', text: 'Anote cargas e supere uma marca por semana.', difficulty: 'dificil' },
  ],
  intelecto: [
    { id: 'i1', level: 1, name: 'Ler 10 páginas', text: 'Pequeno o bastante para nunca falhar.', difficulty: 'facil' },
    { id: 'i2', level: 2, name: 'Revisar flashcards por 10 minutos', text: 'Repetição espaçada para idiomas ou conceitos.', difficulty: 'facil' },
    { id: 'i3', level: 3, name: 'Um bloco de foco de 50 minutos', text: 'Celular em outro cômodo.', difficulty: 'media' },
    { id: 'i4', level: 5, name: 'Conversar 15 minutos em outro idioma', text: 'Com alguém, ou em voz alta sem ninguém.', difficulty: 'media' },
    { id: 'i5', level: 8, name: 'Duas horas de trabalho profundo', text: 'Um único projeto, sem notificações.', difficulty: 'dificil' },
  ],
  fortuna: [
    { id: 'f1', level: 1, name: 'Registrar todos os gastos do dia', text: 'O que não é medido escapa.', difficulty: 'facil' },
    { id: 'f2', level: 2, name: 'Levar comida de casa', text: 'Economia e dieta na mesma jogada.', difficulty: 'media' },
    { id: 'f3', level: 3, name: 'Dia sem compras por impulso', text: 'Se quiser algo, espere 48 horas.', difficulty: 'media' },
    { id: 'f4', level: 5, name: 'Estudar investimentos por 20 minutos', text: 'Entenda antes de aplicar.', difficulty: 'media' },
    { id: 'f5', level: 8, name: 'Avançar em uma renda extra', text: 'Uma entrega concreta por dia.', difficulty: 'dificil' },
  ],
  disciplina: [
    { id: 'd1', level: 1, name: 'Arrumar a cama', text: 'A primeira vitória do dia.', difficulty: 'facil' },
    { id: 'd2', level: 2, name: 'Planejar as 3 prioridades de amanhã', text: 'Decidir à noite poupa energia de manhã.', difficulty: 'facil' },
    { id: 'd3', level: 3, name: 'Primeira hora do dia sem celular', text: 'Você escolhe o que entra na mente primeiro.', difficulty: 'media' },
    { id: 'd4', level: 5, name: 'Meditar por 10 minutos', text: 'Treino de atenção, sem misticismo.', difficulty: 'media' },
    { id: 'd5', level: 8, name: 'Acordar às 6h sem soneca', text: 'Todos os dias, inclusive no fim de semana.', difficulty: 'dificil' },
  ],
};
