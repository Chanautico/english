import { z } from 'zod';

/** Schema único do estado salvo. Valida o localStorage e os backups importados. */

export const ATTRS = ['vitalidade', 'intelecto', 'fortuna', 'disciplina'] as const;
export const DIFFS = ['facil', 'media', 'dificil'] as const;
export const PRIORITIES = ['alta', 'media', 'baixa'] as const;
export const SHOP_CATEGORIES = ['Skincare', 'Suplemento', 'Mercado', 'Equipamento'] as const;

const id = z.string().min(1);
const count = z.number().int().min(0);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const attr = z.enum(ATTRS);
const diff = z.enum(DIFFS);

/** O que foi pago ao marcar um item. Fica guardado para que desmarcar devolva exatamente o mesmo. */
const reward = z.object({ attr, xp: count, gold: count });
const paid = reward.nullable();

const level = z.object({ level: z.number().int().min(1), xp: count });

const quest = z.object({
  id,
  name: z.string(),
  attr,
  difficulty: diff,
  mandatory: z.boolean(),
  /** null = pendente */
  paid,
  /** Página do Grimório que originou a missão */
  spellId: z.string().nullable(),
});

const bossStep = z.object({ id, name: z.string(), difficulty: diff, paid });
const boss = z.object({
  id,
  name: z.string(),
  category: z.string(),
  attr,
  description: z.string(),
  steps: z.array(bossStep).min(1),
  /** Espólio da vitória, pago uma única vez */
  spoils: paid,
  defeatedAt: date.nullable(),
});

const routineItem = z.object({ id, name: z.string(), period: z.enum(['manha', 'noite']), paid });
const meal = z.object({ id, name: z.string(), note: z.string(), paid });
const shoppingItem = z.object({
  id,
  name: z.string(),
  category: z.enum(SHOP_CATEGORIES),
  priority: z.enum(PRIORITIES),
  /** centavos */
  cost: count,
  bought: z.boolean(),
  /** Saída lançada na Tesouraria ao comprar */
  txId: z.string().nullable(),
});

const transaction = z.object({
  id,
  /** "cofre": valor positivo = aporte, negativo = resgate */
  type: z.enum(['entrada', 'saida', 'cofre']),
  description: z.string(),
  /** centavos */
  amount: z.number().int(),
  category: z.string(),
  date,
  vaultId: z.string().nullable(),
  paid,
  /** Quanto este aporte elevou o recorde do cofre (só dinheiro novo dá XP) */
  peakGain: count,
});

const vault = z.object({
  id,
  name: z.string(),
  target: z.number().int().positive(),
  /** Quanto já existia antes do app; não sai do saldo */
  initial: count,
  peak: count,
  spoils: paid,
});

const shopReward = z.object({ id, name: z.string(), cost: z.number().int().positive() });
const purchase = z.object({ id, name: z.string(), cost: count, date });

const journalEntry = z.object({
  id,
  date,
  note: z.string(),
  done: count,
  total: count,
  pending: z.array(z.string()),
  success: z.boolean(),
  streak: count,
  /** true = o dia virou sem check-in */
  auto: z.boolean(),
});

const penalty = z.object({
  date,
  mandatory: z.array(z.string()),
  optional: z.array(z.string()),
  streakLost: count,
  missedDays: count,
});

export const stateSchema = z.object({
  version: z.literal(1),
  /** Dia de jogo em aberto */
  day: date,
  player: z.object({
    name: z.string(),
    level: z.number().int().min(1),
    xp: count,
    gold: count,
    streak: count,
    bestStreak: count,
  }),
  attributes: z.object({ vitalidade: level, intelecto: level, fortuna: level, disciplina: level }),
  quests: z.array(quest),
  bosses: z.array(boss),
  alchemy: z.object({
    routine: z.array(routineItem),
    water: z.object({ ml: count, goal: z.number().int().min(250), paid }),
    meals: z.array(meal),
    shopping: z.array(shoppingItem),
  }),
  treasury: z.object({
    transactions: z.array(transaction),
    vaults: z.array(vault),
    rewards: z.array(shopReward),
    purchases: z.array(purchase),
  }),
  journal: z.array(journalEntry),
  penalty: penalty.nullable(),
  settings: z.object({
    /** Hora em que o dia de jogo vira */
    resetHour: z.number().int().min(0).max(12),
    shoppingToTreasury: z.boolean(),
  }),
});

export type State = z.infer<typeof stateSchema>;
export type Attr = z.infer<typeof attr>;
export type Difficulty = z.infer<typeof diff>;
export type Reward = z.infer<typeof reward>;
export type Quest = z.infer<typeof quest>;
export type Boss = z.infer<typeof boss>;
export type BossStep = z.infer<typeof bossStep>;
export type RoutineItem = z.infer<typeof routineItem>;
export type ShoppingItem = z.infer<typeof shoppingItem>;
export type Transaction = z.infer<typeof transaction>;
export type Vault = z.infer<typeof vault>;
export type ShopReward = z.infer<typeof shopReward>;
