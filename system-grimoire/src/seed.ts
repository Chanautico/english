import { addMonths, today, uid } from './format';
import { gameToday, QUEST_REWARD, ROUTINE_REWARD, MEAL_REWARD, STEP_REWARD } from './rules';
import type { Attr, Boss, Difficulty, Quest, State, Transaction } from './schema';

const quest = (name: string, attr: Attr, difficulty: Difficulty, mandatory: boolean, done = false): Quest => ({
  id: uid(), name, attr, difficulty, mandatory, spellId: null,
  paid: done ? { attr, ...QUEST_REWARD[difficulty] } : null,
});

const boss = (name: string, category: string, attr: Attr, description: string, steps: [string, Difficulty, boolean?][]): Boss => ({
  id: uid(), name, category, attr, description, spoils: null, defeatedAt: null,
  steps: steps.map(([n, difficulty, done]) => {
    const { xp, gold } = STEP_REWARD[difficulty];
    return { id: uid(), name: n, difficulty, paid: done ? { attr, xp, gold } : null };
  }),
});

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
  const item = (name: string, period: 'manha' | 'noite', done = false) => ({
    id: uid(), name, period, paid: done ? { ...ROUTINE_REWARD } : null,
  });
  const buy = (
    name: string, category: 'Skincare' | 'Suplemento' | 'Mercado' | 'Equipamento',
    priority: 'alta' | 'media' | 'baixa', reais: number, bought = false,
  ) => ({ id: uid(), name, category, priority, cost: Math.round(reais * 100), bought, txId: null });

  return {
    version: 1,
    day: gameToday(4),
    player: { name: 'Jogador', level: 4, xp: 415, gold: 265, streak: 6, bestStreak: 11 },
    attributes: {
      vitalidade: { level: 3, xp: 180 },
      intelecto: { level: 3, xp: 95 },
      fortuna: { level: 2, xp: 120 },
      disciplina: { level: 2, xp: 60 },
    },
    quests: [
      quest('Treinar 45 minutos', 'vitalidade', 'dificil', true),
      quest('Estudar inglês por 30 minutos', 'intelecto', 'media', true, true),
      quest('Uma hora de foco no projeto principal', 'intelecto', 'media', true),
      quest('Registrar os gastos do dia', 'fortuna', 'facil', true, true),
      quest('Organizar o quarto antes de dormir', 'disciplina', 'facil', false),
    ],
    bosses: [
      boss('Castelo nas Alturas: Comprar Apê', 'Moradia', 'fortuna',
        'Juntar a entrada, limpar o nome de dívidas e chegar ao banco com a documentação pronta para financiar.', [
          ['Mapear todos os gastos e definir quanto guardar por mês', 'facil', true],
          ['Quitar o cartão parcelado', 'media', true],
          ['Juntar os primeiros R$ 20.000 da entrada', 'dificil'],
          ['Simular financiamento em 3 bancos', 'facil'],
          ['Visitar 5 apartamentos nos bairros escolhidos', 'media'],
          ['Completar a entrada e reunir a documentação', 'dificil'],
        ]),
      boss('Corpo de Ferro: Shape & Saúde', 'Saúde', 'vitalidade',
        'Construir um corpo forte com treino constante, proteína suficiente e exames em dia.', [
          ['Fazer check-up e exames de sangue', 'facil', true],
          ['Completar 30 treinos', 'media', true],
          ['Manter a dieta por 4 semanas seguidas', 'media'],
          ['Correr 5 km sem parar', 'media'],
        ]),
      boss('Mestre dos Códigos & Idiomas', 'Carreira', 'intelecto',
        'Chegar à fluência no inglês técnico e publicar projetos próprios que abram portas para vagas melhores.', [
          ['Concluir o módulo intermediário de inglês', 'media', true],
          ['Publicar um projeto completo no GitHub', 'dificil'],
          ['Fazer 10 conversações de 30 minutos em inglês', 'media'],
          ['Atualizar currículo e LinkedIn em inglês', 'facil'],
          ['Passar por 3 entrevistas em inglês', 'dificil'],
        ]),
    ],
    alchemy: {
      routine: [
        item('Limpeza facial', 'manha', true),
        item('Vitamina C e hidratante', 'manha', true),
        item('Protetor solar FPS 50', 'manha'),
        item('Escovação e fio dental', 'manha', true),
        item('Creatina 5 g', 'manha'),
        item('Treino do dia', 'noite'),
        item('Limpeza facial noturna', 'noite'),
        item('Hidratante reparador', 'noite'),
        item('Escovação e fio dental', 'noite'),
      ],
      water: { ml: 1000, goal: 2500, paid: null },
      meals: [
        { id: uid(), name: 'Café', note: 'Ovos mexidos, pão integral e mamão', paid: { ...MEAL_REWARD } },
        { id: uid(), name: 'Almoço', note: 'Arroz, feijão, frango grelhado e salada', paid: null },
        { id: uid(), name: 'Lanche', note: 'Iogurte natural com banana e aveia', paid: null },
        { id: uid(), name: 'Jantar', note: '', paid: null },
      ],
      shopping: [
        buy('Protetor solar facial FPS 50', 'Skincare', 'alta', 69.9),
        buy('Creatina monohidratada 300 g', 'Suplemento', 'alta', 89.9),
        buy('Sérum de vitamina C 10%', 'Skincare', 'media', 74.5),
        buy('Whey protein 900 g', 'Suplemento', 'media', 139.9),
        buy('Ovos, aveia e frango da semana', 'Mercado', 'alta', 96.4),
        buy('Par de halteres de 10 kg', 'Equipamento', 'baixa', 219),
        buy('Gel de limpeza facial', 'Skincare', 'media', 42.9, true),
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
        tx('saida', 'Aluguel e condomínio', 1450, 'Moradia', day(8)),
        tx('saida', 'Supermercado', 412.7, 'Alimentação', day(9)),
        tx('saida', 'Internet e celular', 164.8, 'Contas', day(10)),
        tx('saida', 'Academia', 119.9, 'Saúde', day(6)),
        tx('saida', 'Transporte por app', 58.4, 'Transporte', day(14)),
        deposit(ape, 900, day(6)),
        deposit(lazer, 150, day(12)),
      ],
      vaults: [ape, reserva, lazer],
      rewards: [
        { id: uid(), name: '1h livre de game', cost: 80 },
        { id: uid(), name: 'Pedir delivery sem culpa', cost: 150 },
        { id: uid(), name: 'Sessão de cinema com pipoca', cost: 220 },
        { id: uid(), name: 'Comprar um jogo em promoção', cost: 500 },
      ],
      purchases: [{ id: uid(), name: '1h livre de game', cost: 80, date: `${last}-20` }],
    },
    journal: [],
    penalty: null,
    settings: { resetHour: 4, shoppingToTreasury: true },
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
    for (const st of b.steps) st.paid = null;
  }
  for (const r of n.alchemy.routine) r.paid = null;
  for (const m of n.alchemy.meals) Object.assign(m, { paid: null, note: '' });
  Object.assign(n.alchemy.water, { ml: 0, paid: null });
  for (const i of n.alchemy.shopping) Object.assign(i, { bought: false, txId: null });
  n.treasury.transactions = [];
  n.treasury.purchases = [];
  for (const v of n.treasury.vaults) Object.assign(v, { initial: 0, peak: 0, spoils: null });
  n.journal = [];
  n.penalty = null;
  return n;
}
