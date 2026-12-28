import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as act from './actions';
import { CATALOG, mercadoLivre, safeUrl, searchCatalog, suits } from './catalog';
import { parseMoney } from './format';
import { attrXpUntil, balance, bossHp, bossPlan, budgetStatus, calendar, gameToday, grant, nutrition, penaltyRisk, revoke, rewardStatus, titleFor, vaultSaved, xpToNext } from './rules';
import original from './fixtures/save-v1-original.json';
import { DIET_FOCUS, parseState, stateSchema } from './schema';
import { blankSlate, freshStart, seed } from './seed';
import { applyTemplate, BOSS_TEMPLATES, newJourney, PATHS, type Path } from './journey';
import { detect } from './install';
import { mealsFor, SLOTS } from './meals';
import { coveredByGuide, guide, turnSteps, youtubeId, youtubeSearch } from './skincare';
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
    act.saveReward(null, { name: 'Café', cost: 30, description: '', stock: null, cooldown: 0 });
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
    act.checkout([i.id], 5000, true);
    expect(balance(s())).toBe(bal - 5000);
    act.unbuyShopping(i.id);
    expect(balance(s())).toBe(bal);
    act.checkout([i.id], 5000, false);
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

describe('dados salvos antes da Parte 2', () => {
  it('abrem sem perder nada e ganham os campos novos', () => {
    const r = parseState(structuredClone(original));
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject(original);
    expect(r.data!.rest).toBeNull();
    expect(r.data!.quests.every((q) => q.paused === false)).toBe(true);
    const kinds = Object.fromEntries(r.data!.alchemy.routine.map((i) => [i.name, i.kind]));
    expect(kinds).toMatchObject({ 'Limpeza facial': 'Skincare', 'Creatina 5 g': 'Suplemento', 'Treino do dia': 'Treino', 'Escovação e fio dental': 'Higiene' });
  });
  it('também entram como backup', () => {
    expect(parseBackup(JSON.stringify(original)).player).toEqual(original.player);
  });
});

describe('descanso e pausa', () => {
  it('descanso congela o streak, inclusive em dias sem abrir', () => {
    act.startRest('2026-05-22');
    vi.setSystemTime(new Date(2026, 4, 23, 9, 0));
    act.syncDay();
    expect(s().player.streak).toBe(6);
    expect(s().penalty).toBeNull();
    expect(s().rest).toBeNull();
    expect(calendar(s()).cells.filter((c) => c.date >= '2026-05-20' && c.date <= '2026-05-23').map((c) => c.status)).toEqual(['rest', 'rest', 'rest', 'open']);
  });
  it('dias depois do fim do descanso voltam a contar', () => {
    act.startRest('2026-05-21');
    vi.setSystemTime(new Date(2026, 4, 24, 9, 0));
    act.syncDay();
    expect(s().player.streak).toBe(0);
    expect(s().penalty).toMatchObject({ mandatory: [], missedDays: 2 });
  });
  it('missão pausada não quebra o streak; sem nenhuma ativa ele congela', () => {
    for (const q of s().quests) if (!q.paid) act.pauseQuest(q.id, true);
    act.checkIn(s().day, '');
    expect(s().player.streak).toBe(7);
    replaceState(blankSlate(s()));
    s().player.streak = 3;
    act.checkIn(s().day, '');
    expect(s().player.streak).toBe(3);
    expect(s().penalty).toBeNull();
  });
});

it('calendário cobre 28 dias ou mais e separa os estados', () => {
  const { cells, won, counted } = calendar(s());
  expect(cells).toHaveLength(35);
  expect(cells.filter((c) => c.date <= '2026-05-20').length).toBeGreaterThanOrEqual(28);
  expect(cells.find((c) => c.date === '2026-05-20')!.status).toBe('open');
  expect(cells.find((c) => c.date === '2026-05-13')!.status).toBe('failed');
  expect(cells.at(-1)!.status).toBe('future');
  expect([won, counted]).toEqual([22, 24]);
});

it('alimentos somam no dia, ficam nos recentes e zeram na virada', () => {
  const m = s().alchemy.meals[1];
  const before = nutrition(s());
  act.logFood(m.id, { name: 'Whey', kcal: 120, protein: 24 });
  expect(nutrition(s())).toEqual({ kcal: before.kcal + 120, protein: before.protein + 24 });
  act.checkIn(s().day, '');
  expect(nutrition(s())).toEqual({ kcal: 0, protein: 0 });
  expect(s().alchemy.nutrition.recent[0].name).toBe('Whey');
});

it('estoque e espera travam a compra, e o estorno devolve ao estoque', () => {
  replaceState({ ...s(), player: { ...s().player, gold: 5000 } });
  act.saveReward(null, { name: 'Raro', cost: 10, description: '', stock: 1, cooldown: 3 });
  const r = () => s().treasury.rewards.at(-1)!;
  expect(act.buyReward(r().id)).toBeNull();
  expect(rewardStatus(s(), r())).toMatchObject({ soldOut: true, wait: 3, times: 1 });
  expect(act.buyReward(r().id)).toMatch(/esgotado/);
  act.refundPurchase(s().treasury.purchases[0].id);
  expect(r().stock).toBe(1);
  expect(act.buyReward(r().id)).toBeNull();
});

it('saldo de um mês passado ignora o que veio depois', () => {
  expect(balance(s(), '2026-04-30')).toBe(480000 - 145000 - 78035 - 50000);
});

it('reset de exemplos deixa tudo vazio e válido', () => {
  const b = blankSlate(s());
  expect(stateSchema.safeParse(b).success).toBe(true);
  expect(b.player).toMatchObject({ level: 1, xp: 0, gold: 0, streak: 0 });
  expect([b.quests, b.bosses, b.alchemy.routine, b.alchemy.shopping, b.treasury.vaults, b.treasury.rewards, b.treasury.transactions, b.journal].flat()).toEqual([]);
});

describe('carrinho', () => {
  const cart = () => s().alchemy.shopping.filter((x) => !x.bought);
  it('a lista antiga vira carrinho com quantidade 1', () => {
    const r = parseState(structuredClone(original)).data!;
    expect(r.alchemy.shopping).toHaveLength(original.alchemy.shopping.length);
    expect(r.alchemy.shopping[0]).toMatchObject({ name: 'Protetor solar facial FPS 50', qty: 1, link: '', category: 'Skincare' });
    expect(r.alchemy.care).toMatchObject({ profile: null, skin: null, videos: {}, beginner: false, done: {} });
  });
  it('adicionar de novo soma quantidade', () => {
    const { name, category, price } = CATALOG[0];
    act.addToCart({ name, category, cost: price });
    act.addToCart({ name, category, cost: price });
    expect(cart().filter((x) => x.name === name)).toMatchObject([{ qty: 2 }]);
  });
  it('compra conjunta lança uma saída e cada devolução desconta a sua parte', () => {
    const bal = balance(s());
    const [a, b] = cart();
    act.setQty(a.id, 2);
    const total = a.cost * 2 + b.cost + 1500; // frete
    act.checkout([a.id, b.id], total, true);
    expect(balance(s())).toBe(bal - total);
    act.unbuyShopping(a.id);
    expect(balance(s())).toBe(bal - b.cost - 1500);
    act.unbuyShopping(b.id);
    expect(balance(s())).toBe(bal);
  });
  it('busca ignora acento e ordem, e o filtro respeita perfil e pele', () => {
    expect(searchCatalog('hialuronico serum', null).map((x) => x.name)).toContain("L'Oréal Paris Revitalift Hialurônico Sérum 30 ml");
    expect(searchCatalog('xyz inexistente', null)).toEqual([]);
    const mine = CATALOG.filter((x) => suits(x, 'feminino', 'seca'));
    expect(mine.some((x) => x.profile === 'masculino' || (x.skin.length > 0 && !x.skin.includes('seca')))).toBe(false);
    expect(new Set(CATALOG.map((x) => x.name)).size).toBe(CATALOG.length);
  });
  it('só aceita links http e monta buscas válidas', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('amazon.com.br/dp/1')).toBe('https://amazon.com.br/dp/1');
    expect(mercadoLivre('Creme A/B 50%')).toBe('https://lista.mercadolivre.com.br/Creme-A-B-50%25');
  });
});

describe('academia', () => {
  it('reconhece os formatos de link do YouTube', () => {
    const id = 'aB3_-xYz901';
    for (const u of [id, `https://www.youtube.com/watch?v=${id}&t=10s`, `youtu.be/${id}?si=x`, `https://m.youtube.com/shorts/${id}`, `https://youtube.com/embed/${id}`]) expect(youtubeId(u)).toBe(id);
    for (const u of ['https://vimeo.com/123', 'https://youtube.com/@canal', `https://evil.com/watch?v=${id}`, '']) expect(youtubeId(u)).toBeNull();
  });
  it('cada passo tem busca e leva a produtos do catálogo', () => {
    for (const p of ['masculino', 'feminino'] as const) for (const skin of [null, 'oleosa', 'mista', 'seca'] as const) {
      const steps = guide(p, skin);
      expect(steps.map((x) => x.id)).toEqual(['limpeza', 'tratamento', 'hidratacao', 'protecao', 'noite', 'noite-limpeza', 'noite-tratamento', 'noite-hidratacao']);
      for (const st of steps) expect(searchCatalog(st.products.query, st.products.category).filter((x) => suits(x, p, skin)).length).toBeGreaterThan(0);
    }
    expect(youtubeSearch('skincare masculino passo')).toBe('https://www.youtube.com/results?search_query=skincare+masculino+passo');
  });
});

describe('rotina guiada', () => {
  const care = () => s().alchemy.care;
  beforeEach(() => void act.setCareProfile('masculino'));
  it('completar o turno paga o bônus uma vez, e desfazer devolve tudo', () => {
    const before = structuredClone(s());
    const ids = turnSteps(s(), 'manha').steps.map((x) => x.id);
    ids.forEach((id) => act.toggleCare(id));
    expect(care().bonus.manha).toMatchObject({ gold: 20 });
    expect(care().bonus.noite).toBeNull();
    expect(s().player.gold).toBeGreaterThanOrEqual(before.player.gold + 28);
    act.toggleCare(ids[0]);
    expect(care().bonus.manha).toBeNull();
    ids.slice(1).forEach((id) => act.toggleCare(id));
    expect(s()).toEqual(before);
  });
  it('fora de ordem marca mesmo assim, e o opcional pulado não trava a fila', () => {
    expect(turnSteps(s(), 'manha').next?.id).toBe('limpeza');
    expect(act.toggleCare('hidratacao')).toBeNull();
    expect(care().done.hidratacao).toBeTruthy();
    expect(turnSteps(s(), 'manha').next?.id).toBe('limpeza');
    act.toggleCare('limpeza');
    expect(turnSteps(s(), 'manha').next?.id).toBe('protecao');
    act.toggleCare('protecao');
    expect(turnSteps(s(), 'manha').next?.id).toBe('tratamento');
  });
  it('Modo Iniciante deixa 3 passos de manhã e 2 à noite, e fecha o turno se já estava feito', () => {
    ['limpeza', 'hidratacao', 'protecao'].forEach((id) => act.toggleCare(id));
    expect(care().bonus.manha).toBeNull();
    act.setBeginner(true);
    expect(turnSteps(s(), 'manha').steps.map((x) => x.id)).toEqual(['limpeza', 'hidratacao', 'protecao']);
    expect(turnSteps(s(), 'noite').steps.map((x) => x.id)).toEqual(['noite-limpeza', 'noite-hidratacao']);
    const gold = s().player.gold;
    expect(care().bonus.manha).not.toBeNull();
    act.setBeginner(false);
    act.setBeginner(true);
    expect(s().player.gold).toBe(gold);
  });
  it('zera na virada do dia, mas guarda vídeos e preferências', () => {
    act.saveVideo('masculino-limpeza', { id: 'aB3_-xYz901', title: '' });
    act.toggleCare('limpeza');
    act.checkIn(s().day, '');
    expect(care()).toMatchObject({ profile: 'masculino', done: {}, videos: { 'masculino-limpeza': { id: 'aB3_-xYz901' } } });
  });
  it('acha só os itens antigos que a rotina já cobre', () => {
    const old = parseState(structuredClone(original)).data!.alchemy.routine;
    expect(coveredByGuide(old).map((i) => i.name)).toEqual(['Limpeza facial', 'Vitamina C e hidratante', 'Protetor solar FPS 50', 'Limpeza facial noturna', 'Hidratante reparador']);
  });
});

describe('sugestor de refeições', () => {
  it('tem pelo menos 3 opções por refeição e foco', () => {
    for (const slot of SLOTS) for (const f of DIET_FOCUS) expect(mealsFor(slot, f).length, `${slot} ${f}`).toBeGreaterThanOrEqual(3);
  });
  it('põe no carrinho só o que falta', () => {
    const m = mealsFor('Almoço', 'manter')[0];
    const count = () => s().alchemy.shopping.filter((x) => !x.bought).length;
    const before = count();
    act.addIngredients(m.ingredients);
    act.addIngredients(m.ingredients);
    expect(count()).toBe(before + m.ingredients.length);
    expect(s().alchemy.shopping[0]).toMatchObject({ category: 'Mercado', qty: 1 });
  });
});

describe('plano dos Bosses', () => {
  const base = { name: 'Viagem', category: 'Viagem', attr: 'fortuna' as const, description: '', steps: applyTemplate([], 'financeira'), cost: 1200000, vaultId: act.NEW_VAULT, deadline: '2027-04', questId: null };
  it('cria o cofre ligado e calcula o aporte mensal', () => {
    expect(act.saveBoss(null, base)).toBeNull();
    const b = s().bosses.at(-1)!;
    const plan = bossPlan(s(), b);
    expect(plan.vault).toMatchObject({ name: 'Viagem', target: 1200000 });
    expect(plan.monthsLeft).toBe(11);
    expect(plan.perMonth).toBe(100000);
    act.moveVault(plan.vault!.id, 30000);
    expect(bossPlan(s(), b).saved).toBe(30000);
    act.deleteVault(plan.vault!.id);
    expect(s().bosses.at(-1)!.vaultId).toBeNull();
  });
  it('cofre novo exige custo', () => expect(act.saveBoss(null, { ...base, cost: null })).toMatch(/custo/));
  it('conta os dias em que o hábito ligado foi feito', () => {
    const b = () => s().bosses[2];
    const before = b().habitDays;
    act.checkIn(s().day, ''); // inglês já vem feito no exemplo
    expect(b().habitDays).toBe(before + 1);
  });
  it('modelos somam sem repetir e sem linhas vazias', () => {
    const own = { id: 'x', name: 'Minha etapa', difficulty: 'facil' as const, paid: null };
    const once = applyTemplate([own, { ...own, id: 'y', name: ' ' }], 'saude');
    expect(once).toHaveLength(1 + BOSS_TEMPLATES[1].steps.length);
    expect(applyTemplate(once, 'saude')).toHaveLength(once.length);
  });
});

describe('orçamento e contas fixas', () => {
  it('muda de nível em 75%, acima de 95% e acima do teto', () => {
    replaceState(blankSlate(s()));
    act.setBudget(100000);
    const at = (amount: number) => {
      replaceState({ ...s(), treasury: { ...s().treasury, transactions: [] } });
      act.saveTransaction(null, { type: 'saida', description: 'x', amount, category: 'x', date: '2026-05-10' });
      return budgetStatus(s(), '2026-05')!.level;
    };
    expect([74999, 75000, 95000, 95001, 100000, 100001].map(at)).toEqual(['ok', 'warn', 'warn', 'danger', 'danger', 'over']);
  });
  it('pagar lança a saída uma vez por mês e desfazer remove', () => {
    act.saveBill(null, { name: 'Luz', amount: 15000, category: 'Contas', dueDay: 12 });
    const bill = () => s().treasury.bills.at(-1)!;
    const bal = balance(s());
    act.toggleBill(bill().id);
    expect(balance(s())).toBe(bal - 15000);
    act.toggleBill(bill().id);
    expect(balance(s())).toBe(bal);
    act.toggleBill(bill().id);
    act.deleteTransaction(bill().paid['2026-05']);
    expect(bill().paid).toEqual({});
    act.toggleBill(bill().id);
    vi.setSystemTime(new Date(2026, 5, 2, 12));
    expect(bill().paid['2026-06']).toBeUndefined();
  });
});

it('nova jornada começa vazia, no nível 1, com as missões do foco', () => {
  act.saveVideo('feminino-limpeza', { id: 'aB3_-xYz901', title: '' });
  for (const path of Object.keys(PATHS) as Path[]) {
    const n = newJourney(s(), { name: 'Ana', profile: 'feminino', water: 2000, path });
    expect(stateSchema.safeParse(n).success).toBe(true);
    expect(n.player).toMatchObject({ name: 'Ana', level: 1, xp: 0, gold: 0 });
    expect(n.quests).toHaveLength(4);
    expect(n.quests.some((q) => q.mandatory)).toBe(true);
    expect([n.bosses, n.treasury.transactions, n.treasury.vaults, n.treasury.bills, n.journal, n.alchemy.shopping].flat()).toEqual([]);
    expect(n.alchemy).toMatchObject({ water: { goal: 2000, ml: 0 }, care: { profile: 'feminino', videos: { 'feminino-limpeza': {} } } });
    expect(n.settings.demo).toBe(false);
  }
});

it('reconhece onde o app está aberto para ensinar a instalar', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ';
  const android = 'Mozilla/5.0 (Linux; Android 15; Pixel 9';
  expect(detect(`${ios}Version/26.0 Mobile/15E148 Safari/604.1`, 5, false)).toBe('ios-safari');
  expect(detect(`${ios}CriOS/140.0 Mobile/15E148 Safari/604.1`, 5, false)).toBe('ios-other');
  expect(detect(`${ios}Mobile/15E148 Instagram 390.0`, 5, false)).toBe('inapp');
  expect(detect(`${ios}Mobile/15E148`, 5, false)).toBe('inapp');
  expect(detect(`${android}) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36`, 5, false)).toBe('android');
  expect(detect(`${android}; wv) AppleWebKit/537.36 Version/4.0 Chrome/140.0 Mobile Safari/537.36`, 5, false)).toBe('inapp');
  expect(detect('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15', 5, false)).toBe('ios-safari');
  expect(detect('Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36', 0, false)).toBe('desktop');
  expect(detect(ios, 5, true)).toBe('installed');
});
