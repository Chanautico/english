import { z } from 'zod';

/**
 * Schema único do estado salvo. Valida o localStorage e os backups importados.
 * Campo novo sempre entra com .default(): saves e backups antigos precisam continuar abrindo.
 */

export const ATTRS = ['vitalidade', 'intelecto', 'fortuna', 'disciplina'] as const;
export const DIFFS = ['facil', 'media', 'dificil'] as const;
export const PRIORITIES = ['alta', 'media', 'baixa'] as const;
export const PERIODS = ['manha', 'tarde', 'noite'] as const;
export const CARE_KINDS = ['Skincare', 'Suplemento', 'Treino', 'Higiene', 'Hábito'] as const;
export const SHOP_CATEGORIES = [
  'Limpeza', 'Hidratação', 'Protetor Solar', 'Tratamento', 'Cabelo/Barba', 'Suplemento', 'Mercado', 'Equipamento', 'Skincare',
] as const;
export const DIET_FOCUS = ['emagrecer', 'manter', 'ganhar'] as const;
export const CARE_PROFILES = ['masculino', 'feminino'] as const;
export const SKIN_TYPES = ['oleosa', 'mista', 'seca'] as const;

const id = z.string().min(1);
const count = z.number().int().min(0);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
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
  /** Pausada: não aparece no dia nem conta para o streak */
  paused: z.boolean().default(false),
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
  /** centavos; null = sonho sem custo definido */
  cost: count.nullable().default(null),
  vaultId: z.string().nullable().default(null),
  /** AAAA-MM */
  deadline: month.nullable().default(null),
  /** Missão diária que ajuda a enfraquecer este Boss */
  questId: z.string().nullable().default(null),
  /** Dias encerrados com essa missão feita */
  habitDays: count.default(0),
});

const routineItem = z.object({ id, name: z.string(), period: z.enum(PERIODS), kind: z.enum(CARE_KINDS).default('Hábito'), paid });
/** kcal e proteína em gramas; 0 = não informado */
const food = z.object({ name: z.string(), kcal: count, protein: count });
const meal = z.object({ id, name: z.string(), note: z.string(), paid, foods: z.array(food.extend({ id })).default([]) });
const shoppingItem = z.object({
  id,
  name: z.string(),
  category: z.enum(SHOP_CATEGORIES),
  priority: z.enum(PRIORITIES),
  /** centavos, por unidade */
  cost: count,
  qty: z.number().int().min(1).max(99).default(1),
  link: z.string().default(''),
  bought: z.boolean(),
  boughtAt: date.nullable().default(null),
  /** Saída lançada na Tesouraria ao comprar. Itens da mesma compra dividem a mesma saída */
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

const shopReward = z.object({
  id,
  name: z.string(),
  cost: z.number().int().positive(),
  description: z.string().default(''),
  /** null = ilimitado */
  stock: count.nullable().default(null),
  /** Dias de espera entre resgates; 0 = sem espera */
  cooldown: count.default(0),
});
const purchase = z.object({ id, name: z.string(), cost: count, date, rewardId: z.string().nullable().default(null) });

/** Conta fixa. paid guarda, por mês (AAAA-MM), a saída lançada ao marcar como paga */
const bill = z.object({
  id,
  name: z.string(),
  amount: z.number().int().positive(),
  category: z.string(),
  dueDay: z.number().int().min(1).max(31).nullable(),
  paid: z.record(z.string(), z.string()),
});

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
  /** Dia protegido pelo Modo Descanso, ou sem nenhuma missão ativa */
  rest: z.boolean().default(false),
  /** Dia em que o app nem foi aberto */
  missed: z.boolean().default(false),
});

/** Modo Descanso na Fogueira: until = último dia protegido, null = até eu voltar */
const rest = z.object({ since: date, until: date.nullable() });

const penalty = z.object({
  date,
  mandatory: z.array(z.string()),
  optional: z.array(z.string()),
  streakLost: count,
  missedDays: count,
});

/**
 * Aumente ao mudar o formato. Um aparelho com o app antigo vê o número maior na nuvem
 * e para de sincronizar, em vez de regravar os dados sem os campos novos.
 */
export const SCHEMA_REV = 2;

export const stateSchema = z.object({
  version: z.literal(1),
  rev: z.number().int().default(SCHEMA_REV),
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
    nutrition: z
      .object({ kcalGoal: count.nullable(), proteinGoal: count.nullable(), recent: z.array(food), focus: z.enum(DIET_FOCUS).default('manter') })
      .default({ kcalGoal: null, proteinGoal: null, recent: [], focus: 'manter' }),
    shopping: z.array(shoppingItem),
    care: z
      .object({
        profile: z.enum(CARE_PROFILES).nullable(),
        skin: z.enum(SKIN_TYPES).nullable(),
        /** Vídeo favorito de cada passo; chave "perfil-id do passo" */
        videos: z.record(z.string(), z.object({ id: z.string().regex(/^[\w-]{11}$/), title: z.string() })),
        /** Modo Iniciante: esconde os passos avançados */
        beginner: z.boolean().default(false),
        /** Passos feitos hoje, com o que cada um pagou */
        done: z.record(z.string(), reward).default({}),
        /** Bônus de turno completo pago hoje */
        bonus: z.object({ manha: paid, noite: paid }).default({ manha: null, noite: null }),
      })
      .default({ profile: null, skin: null, videos: {}, beginner: false, done: {}, bonus: { manha: null, noite: null } }),
  }),
  treasury: z.object({
    transactions: z.array(transaction),
    vaults: z.array(vault),
    rewards: z.array(shopReward),
    purchases: z.array(purchase),
    /** Teto de gastos do mês em centavos */
    budget: z.number().int().positive().nullable().default(null),
    bills: z.array(bill).default([]),
  }),
  journal: z.array(journalEntry),
  penalty: penalty.nullable(),
  rest: rest.nullable().default(null),
  settings: z.object({
    /** Hora em que o dia de jogo vira */
    resetHour: z.number().int().min(0).max(12),
    shoppingToTreasury: z.boolean(),
    /** Dados de demonstração em uso: a tela de Status convida a começar de verdade */
    demo: z.boolean().default(false),
    /** Tour inicial já visto (ou pulado) */
    tutorialDone: z.boolean().default(false),
  }),
});

/** Deduz o tipo de cuidado de itens salvos antes de esse campo existir. */
export function guessKind(name: string): (typeof CARE_KINDS)[number] {
  if (/creatina|whey|vitamina d|[oô]mega|multivit|suplement|magn[eé]sio/i.test(name)) return 'Suplemento';
  if (/treino|academia|along|corr(er|ida)|muscula/i.test(name)) return 'Treino';
  if (/facial|hidrat|solar|s[eé]rum|vitamina c|[aá]cido|pele|skin/i.test(name)) return 'Skincare';
  if (/escova|dental|banho|barba|cabelo|unha/i.test(name)) return 'Higiene';
  return 'Hábito';
}
/** Única porta de entrada de dados salvos: completa o que é antigo e valida tudo. */
export function parseState(raw: unknown) {
  const items = (raw as { alchemy?: { routine?: unknown } } | null)?.alchemy?.routine;
  if (Array.isArray(items)) for (const i of items) if (i && typeof i.name === 'string') i.kind ??= guessKind(i.name);
  const r = stateSchema.safeParse(raw);
  if (r.success) r.data.rev = SCHEMA_REV;
  return r;
}

export type State = z.infer<typeof stateSchema>;
export type Attr = z.infer<typeof attr>;
export type Difficulty = z.infer<typeof diff>;
export type Reward = z.infer<typeof reward>;
export type Quest = z.infer<typeof quest>;
export type Boss = z.infer<typeof boss>;
export type BossStep = z.infer<typeof bossStep>;
export type RoutineItem = z.infer<typeof routineItem>;
export type Food = z.infer<typeof food>;
export type CareKind = RoutineItem['kind'];
export type Period = RoutineItem['period'];
export type Purchase = z.infer<typeof purchase>;
export type JournalEntry = z.infer<typeof journalEntry>;
export type DietFocus = (typeof DIET_FOCUS)[number];
export type Bill = z.infer<typeof bill>;
export type CareProfile = (typeof CARE_PROFILES)[number];
export type SkinType = (typeof SKIN_TYPES)[number];
export type ShoppingItem = z.infer<typeof shoppingItem>;
export type Transaction = z.infer<typeof transaction>;
export type Vault = z.infer<typeof vault>;
export type ShopReward = z.infer<typeof shopReward>;
