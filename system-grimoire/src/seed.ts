import { addDays, addMonths, today, uid } from './format';
import { gameToday, QUEST_REWARD, ROUTINE_REWARD, MEAL_REWARD, STEP_REWARD } from './rules';
import { SCHEMA_REV } from './schema';
import type { Attr, Boss, CareKind, Difficulty, JournalEntry, Period, Quest, ShoppingItem, State, Transaction } from './schema';

const quest = (name: string, attr: Attr, difficulty: Difficulty, mandatory: boolean, done = false): Quest => ({
  id: uid(), name, attr, difficulty, mandatory, spellId: null, paused: false,
  paid: done ? { attr, ...QUEST_REWARD[difficulty] } : null,
});

const boss = (
  name: string, category: string, attr: Attr, description: string, steps: [string, Difficulty, boolean?][],
  plan: Partial<Pick<Boss, 'cost' | 'vaultId' | 'deadline' | 'questId' | 'habitDays'>> = {},
): Boss => ({
  id: uid(), name, category, attr, description, spoils: null, defeatedAt: null,
  cost: null, vaultId: null, deadline: null, questId: null, habitDays: 0, ...plan,
  steps: steps.map(([n, difficulty, done]) => {
    const { xp, gold } = STEP_REWARD[difficulty];
    return { id: uid(), name: n, difficulty, paid: done ? { attr, xp, gold } : null };
  }),
});

/** 26 dias de histórico coerentes com o streak 6 e o recorde 11 do jogador de exemplo. */
function sampleJournal(): JournalEntry[] {
  const out: JournalEntry[] = [];
  const notes: Record<number, string> = { 1: 'Treino pesado, dormi cedo.', 7: 'Cheguei tarde e pulei o treino.', 21: 'Gripado, dia de cama.' };
  let streak = 0;
  for (let ago = 26; ago >= 1; ago--) {
    const rest = ago === 21 || ago === 20;
    const failed = ago === 7 || ago === 19;
    const success = !rest && !failed;
    if (success) streak++;
    if (failed) streak = 0;
    const pending = rest || failed ? ['Treinar 45 minutos'] : ago % 3 === 0 ? ['Organizar o quarto antes de dormir'] : [];
    out.unshift({
      id: uid(), date: addDays(gameToday(4), -ago), note: notes[ago] ?? '', done: 5 - pending.length, total: 5, pending,
      success, streak, auto: false, rest, missed: false,
    });
  }
  return out;
}

/** Dados de exemplo da primeira abertura, com datas relativas a hoje. */
export function seed(): State {
  const now = today();
  const month = now.slice(0, 7);
  const last = addMonths(month, -1);
  const day = (d: number) => {
    const iso = `${month}-${String(d).padStart(2, '0')}`;
    return iso > now ? now : iso;
  };
  const tx = (type: 'entrada' | 'saida', description: string, reais: number, category: string, date: string): Transaction => ({
    id: uid(), type, description, amount: Math.round(reais * 100), category, date, vaultId: null, paid: null, peakGain: 0,
  });
  const vault = (name: string, target: number, initial: number) => ({
    id: uid(), name, target: target * 100, initial: initial * 100, peak: initial * 100, spoils: null,
  });
  const ape = vault('Entrada do Apê', 60000, 13500);
  const reserva = vault('Reserva de Emergência', 18000, 9800);
  const lazer = vault('Lazer e Upgrade', 4500, 1100);
  const deposit = (v: typeof ape, reais: number, date: string): Transaction => {
    v.peak += reais * 100;
    return {
      id: uid(), type: 'cofre', description: `Aporte: ${v.name}`, amount: reais * 100, category: 'Cofre', date,
      vaultId: v.id, paid: { attr: 'fortuna', xp: Math.min(100, reais / 10), gold: 0 }, peakGain: reais * 100,
    };
  };
  const item = (name: string, period: Period, kind: CareKind, done = false) => ({
    id: uid(), name, period, kind, paid: done ? { ...ROUTINE_REWARD } : null,
  });
  const buy = (
    name: string, category: ShoppingItem['category'],
    priority: 'alta' | 'media' | 'baixa', reais: number, bought = false,
  ) => ({ id: uid(), name, category, priority, cost: Math.round(reais * 100), qty: 1, link: '', bought, boughtAt: bought ? addDays(now, -12) : null, txId: null });

  const game = uid();
  const quests = [
    quest('Treinar 45 minutos', 'vitalidade', 'dificil', true),
    quest('Estudar inglês por 30 minutos', 'intelecto', 'media', true, true),
    quest('Uma hora de foco no projeto principal', 'intelecto', 'media', true),
    quest('Registrar os gastos do dia', 'fortuna', 'facil', true, true),
    quest('Organizar o quarto antes de dormir', 'disciplina', 'facil', false),
  ];
  const [train, english, , spending] = quests;
  const rent = tx('saida', 'Aluguel e condomínio', 1450, 'Moradia', day(8));
  const net = tx('saida', 'Internet e celular', 164.8, 'Contas', day(10));
  const gym = tx('saida', 'Academia', 119.9, 'Saúde', day(6));
  const bill = (name: string, reais: number, category: string, dueDay: number, paidBy?: Transaction) => ({
    id: uid(), name, amount: Math.round(reais * 100), category, dueDay, paid: paidBy ? { [month]: paidBy.id } : ({} as Record<string, string>),
  });

  return {
    version: 1,
    rev: SCHEMA_REV,
    day: gameToday(4),
    player: { name: 'Jogador', level: 4, xp: 415, gold: 265, streak: 6, bestStreak: 11 },
    attributes: {
      vitalidade: { level: 3, xp: 180 },
      intelecto: { level: 3, xp: 95 },
      fortuna: { level: 2, xp: 120 },
      disciplina: { level: 2, xp: 60 },
    },
    quests,
    bosses: [
      boss('Castelo nas Alturas: Comprar Apê', 'Moradia', 'fortuna',
        'Juntar a entrada, limpar o nome de dívidas e chegar ao banco com a documentação pronta para financiar.', [
          ['Mapear todos os gastos e definir quanto guardar por mês', 'facil', true],
          ['Quitar o cartão parcelado', 'media', true],
          ['Juntar os primeiros R$ 20.000 da entrada', 'dificil'],
          ['Simular financiamento em 3 bancos', 'facil'],
          ['Visitar 5 apartamentos nos bairros escolhidos', 'media'],
          ['Completar a entrada e reunir a documentação', 'dificil'],
        ], { cost: 6000000, vaultId: ape.id, deadline: `${Number(now.slice(0, 4)) + 2}-12`, questId: spending.id, habitDays: 21 }),
      boss('Corpo de Ferro: Shape & Saúde', 'Saúde', 'vitalidade',
        'Construir um corpo forte com treino constante, proteína suficiente e exames em dia.', [
          ['Fazer check-up e exames de sangue', 'facil', true],
          ['Completar 30 treinos', 'media', true],
          ['Manter a dieta por 4 semanas seguidas', 'media'],
          ['Correr 5 km sem parar', 'media'],
        ], { questId: train.id, habitDays: 18 }),
      boss('Mestre dos Códigos & Idiomas', 'Carreira', 'intelecto',
        'Chegar à fluência no inglês técnico e publicar projetos próprios que abram portas para vagas melhores.', [
          ['Concluir o módulo intermediário de inglês', 'media', true],
          ['Publicar um projeto completo no GitHub', 'dificil'],
          ['Fazer 10 conversações de 30 minutos em inglês', 'media'],
          ['Atualizar currículo e LinkedIn em inglês', 'facil'],
          ['Passar por 3 entrevistas em inglês', 'dificil'],
        ], { deadline: addMonths(month, 9), questId: english.id, habitDays: 22 }),
    ],
    alchemy: {
      routine: [
        item('Escovação e fio dental', 'manha', 'Higiene', true),
        item('Copo de água ao acordar', 'manha', 'Hábito', true),
        item('Vitamina D', 'manha', 'Suplemento'),
        item('Treino do dia', 'tarde', 'Treino'),
        item('Creatina 5 g', 'tarde', 'Suplemento'),
        item('Banho e troca de roupa', 'tarde', 'Higiene'),
        item('Alongar por 5 minutos', 'tarde', 'Hábito'),
        item('Escovação e fio dental', 'noite', 'Higiene'),
        item('Telas desligadas 30 min antes de dormir', 'noite', 'Hábito'),
      ],
      water: { ml: 1000, goal: 2500, paid: null },
      meals: [
        { id: uid(), name: 'Café', note: 'Ovos mexidos, pão integral e mamão', paid: { ...MEAL_REWARD }, foods: [
          { id: uid(), name: 'Ovos mexidos (2 un.)', kcal: 180, protein: 13 },
          { id: uid(), name: 'Pão integral (2 fatias)', kcal: 130, protein: 6 },
        ] },
        { id: uid(), name: 'Almoço', note: 'Arroz, feijão, frango grelhado e salada', paid: null, foods: [] },
        { id: uid(), name: 'Lanche', note: 'Iogurte natural com banana e aveia', paid: null, foods: [] },
        { id: uid(), name: 'Jantar', note: '', paid: null, foods: [] },
      ],
      care: { profile: null, skin: null, videos: {}, beginner: false, done: {}, bonus: { manha: null, noite: null } },
      nutrition: { kcalGoal: 2200, proteinGoal: 130, recent: [], focus: 'manter' },
      shopping: [
        buy('Isdin Fusion Water 5 Stars FPS 60 50 ml', 'Protetor Solar', 'alta', 99.9),
        buy('Max Titanium Creatina 300 g', 'Suplemento', 'alta', 79.9),
        buy('Principia Vitamina C-10 Sérum', 'Tratamento', 'media', 59),
        buy('Ovos, aveia e frango da semana', 'Mercado', 'alta', 96.4),
        buy('Par de halteres de 10 kg', 'Equipamento', 'baixa', 219),
        buy('Principia GL-01 Gel de Limpeza 500 g', 'Limpeza', 'media', 69, true),
      ],
    },
    treasury: {
      transactions: [
        tx('entrada', 'Salário', 4800, 'Salário', `${last}-05`),
        tx('saida', 'Aluguel e condomínio', 1450, 'Moradia', `${last}-08`),
        tx('saida', 'Supermercado do mês', 780.35, 'Alimentação', `${last}-12`),
        deposit(reserva, 500, `${last}-15`),
        tx('entrada', 'Salário', 4800, 'Salário', day(5)),
        tx('entrada', 'Freela de landing page', 850, 'Freelance', day(11)),
        rent,
        tx('saida', 'Supermercado', 412.7, 'Alimentação', day(9)),
        net,
        gym,
        tx('saida', 'Transporte por app', 58.4, 'Transporte', day(14)),
        deposit(ape, 900, day(6)),
        deposit(lazer, 150, day(12)),
      ],
      budget: 300000,
      bills: [
        bill('Aluguel e condomínio', 1450, 'Moradia', 8, rent),
        bill('Internet e celular', 164.8, 'Contas', 10, net),
        bill('Academia', 119.9, 'Saúde', 6, gym),
        bill('Assinaturas de streaming', 55.9, 'Lazer', 20),
      ],
      vaults: [ape, reserva, lazer],
      rewards: [
        { id: game, name: '1h livre de game', cost: 80, description: 'Sem culpa e sem olhar o relógio.', stock: null, cooldown: 1 },
        { id: uid(), name: 'Pedir delivery sem culpa', cost: 150, description: 'Pode ser aquele hambúrguer.', stock: null, cooldown: 7 },
        { id: uid(), name: 'Sessão de cinema com pipoca', cost: 220, description: '', stock: 2, cooldown: 0 },
        { id: uid(), name: 'Comprar um jogo em promoção', cost: 500, description: 'Um da lista de desejos, até R$ 100.', stock: 1, cooldown: 0 },
      ],
      purchases: [
        { id: uid(), name: '1h livre de game', cost: 80, date: addDays(now, -9), rewardId: game },
        { id: uid(), name: '1h livre de game', cost: 80, date: addDays(now, -20), rewardId: game },
      ],
    },
    journal: sampleJournal(),
    penalty: null,
    rest: null,
    settings: { resetHour: 4, shoppingToTreasury: true, demo: true, tutorialDone: false },
  };
}

/** Mantém missões, Bosses, rotinas e recompensas, mas zera progresso, finanças e histórico. */
export function freshStart(s: State): State {
  const n = structuredClone(s);
  n.day = gameToday(n.settings.resetHour);
  n.player = { name: n.player.name, level: 1, xp: 0, gold: 0, streak: 0, bestStreak: 0 };
  for (const a of Object.values(n.attributes)) Object.assign(a, { level: 1, xp: 0 });
  for (const q of n.quests) q.paid = null;
  for (const b of n.bosses) {
    b.spoils = null;
    b.defeatedAt = null;
    b.habitDays = 0;
    for (const st of b.steps) st.paid = null;
  }
  for (const r of n.alchemy.routine) r.paid = null;
  Object.assign(n.alchemy.care, { done: {}, bonus: { manha: null, noite: null } });
  for (const m of n.alchemy.meals) Object.assign(m, { paid: null, note: '', foods: [] });
  n.alchemy.nutrition.recent = [];
  Object.assign(n.alchemy.water, { ml: 0, paid: null });
  for (const i of n.alchemy.shopping) Object.assign(i, { bought: false, boughtAt: null, txId: null });
  n.treasury.transactions = [];
  n.treasury.purchases = [];
  for (const b of n.treasury.bills) b.paid = {};
  n.settings.demo = false;
  for (const v of n.treasury.vaults) Object.assign(v, { initial: 0, peak: 0, spoils: null });
  n.journal = [];
  n.penalty = null;
  n.rest = null;
  return n;
}

/** Tira também tudo que veio de exemplo. Ficam só o nome, a meta de água, a Academia (perfil e vídeos) e os ajustes. */
export function blankSlate(s: State): State {
  const n = freshStart(s);
  Object.assign(n.alchemy.nutrition, { kcalGoal: null, proteinGoal: null });
  n.quests = [];
  n.bosses = [];
  n.alchemy.routine = [];
  n.alchemy.shopping = [];
  n.treasury.vaults = [];
  n.treasury.rewards = [];
  n.treasury.budget = null;
  n.treasury.bills = [];
  return n;
}
