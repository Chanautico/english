import { safeUrl } from './catalog';
import { addDays, daysBetween, money, today, uid } from './format';
import {
  activeQuests, balance, bossHp, BOSS_SPOILS, depositXp, GameError, gameToday, GRACE_FAILED, graceReward, grant, levelUpGold,
  MEAL_REWARD, QUEST_REWARD, restCovers, revoke, rewardStatus, ROUTINE_REWARD, SPELLS, STEP_REWARD, titleFor, TURN_BONUS, VAULT_SPOILS, vaultSaved, WATER_REWARD, type Spell,
} from './rules';
import { ATTR_META } from './meta';
import type { Attr, Bill, Boss, CareProfile, DietFocus, Food, Quest, Reward, RoutineItem, ShoppingItem, ShopReward, SkinType, State, Transaction, Vault } from './schema';
import { coveredByGuide, guide, TURNS, turnSteps, type Turn } from './skincare';
import { getState, update, type Fx } from './store';

/** Todas as ações do jogador. Cada uma devolve uma mensagem de erro ou null. */

type Announce = 'float' | 'silent' | { toast: string };

function pay(s: State, fx: Fx, r: Reward, how: Announce): Reward {
  const { levels, attrLevels } = grant(s, r);
  const gold = r.gold ? ` | +${r.gold} OURO` : '';
  if (how === 'float') {
    fx.floats.push({ kind: 'xp', text: `+${r.xp} XP` });
    if (r.gold) fx.floats.push({ kind: 'gold', text: `+${r.gold} Ouro` });
  } else if (how !== 'silent') fx.toasts.push({ kind: 'xp', text: `${how.toast}+${r.xp} XP ${r.attr.toUpperCase()}${gold}` });
  if (levels.length) {
    const top = levels[levels.length - 1];
    const bonus = levels.reduce((t, l) => t + levelUpGold(l), 0);
    fx.banners.push({ kind: 'level', title: '[ LEVEL UP! ]', text: 'Você subiu de nível.', detail: `Nível ${top}, ${titleFor(top)}. +${bonus} Ouro` });
  }
  for (const l of attrLevels) {
    const spell = SPELLS[r.attr].find((x) => x.level === l);
    if (spell) fx.toasts.push({ kind: 'gold', text: `Nova página no Grimório: ${spell.name}` });
  }
  return { ...r };
}
function takeBack(s: State, fx: Fx, r: Reward) {
  revoke(s, r);
  fx.toasts.push({ kind: 'plain', text: `Desfeito: ${[r.xp && `-${r.xp} XP`, r.gold && `-${r.gold} OURO`].filter(Boolean).join(' | ')}` });
}
/** Alterna um item pago/pendente. */
function toggle(s: State, fx: Fx, item: { paid: Reward | null }, r: Reward) {
  if (item.paid) {
    takeBack(s, fx, item.paid);
    item.paid = null;
  } else item.paid = pay(s, fx, r, 'float');
}
function find<T extends { id: string }>(list: T[], id: string): T {
  const x = list.find((i) => i.id === id);
  if (!x) throw new GameError('Este item não existe mais.');
  return x;
}
function upsert<T extends { id: string }>(list: T[], id: string | null, data: Omit<T, 'id'>) {
  if (id) Object.assign(find(list, id), data);
  else list.push({ id: uid(), ...data } as T);
}
const without = <T extends { id: string }>(list: T[], id: string) => list.filter((i) => i.id !== id);

/* ---------- Jogador e dia ---------- */
export const renamePlayer = (name: string) => update((s) => void (s.player.name = name));
export const setResetHour = (h: number) => update((s) => void (s.settings.resetHour = h));

function closeDay(s: State, fx: Fx, opts: { note: string; auto: boolean; nextDay: string }) {
  const active = activeQuests(s);
  const pending = active.filter((q) => !q.paid);
  const mandatory = pending.filter((q) => q.mandatory).map((q) => q.name);
  const optional = pending.filter((q) => !q.mandatory).map((q) => q.name);
  const success = active.length > 0 && mandatory.length === 0;
  // Descanso, ou nenhuma missão ativa: o streak congela em vez de quebrar.
  const frozen = !success && (restCovers(s, s.day) || active.length === 0);
  const missed: string[] = [];
  for (let d = addDays(s.day, 1); d < opts.nextDay; d = addDays(d, 1)) missed.push(d);
  const missedDays = missed.filter((d) => !restCovers(s, d)).length;

  const p = s.player;
  const before = p.streak;
  if (success) {
    p.streak++;
    p.bestStreak = Math.max(p.bestStreak, p.streak);
  }
  const lost = (!success && !frozen) || missedDays > 0;
  const streakLost = lost ? Math.max(before, p.streak) : 0;
  if (lost) p.streak = 0;
  if (!opts.auto) pay(s, fx, success ? graceReward(p.streak) : GRACE_FAILED, { toast: 'Sítio de Graça: ' });
  s.journal.unshift({
    id: uid(), date: s.day, note: opts.note.trim(), done: active.length - pending.length, total: active.length,
    pending: pending.map((q) => q.name), success, streak: p.streak, auto: opts.auto, rest: frozen, missed: false,
  });
  for (const date of missed.slice(-60)) {
    s.journal.unshift({
      id: uid(), date, note: '', done: 0, total: active.length, pending: [], success: false, streak: p.streak,
      auto: true, rest: restCovers(s, date), missed: true,
    });
  }
  s.penalty = lost ? { date: s.day, mandatory: frozen ? [] : mandatory, optional: frozen ? [] : optional, streakLost, missedDays } : null;
  for (const b of s.bosses) if (s.quests.some((q) => q.id === b.questId && q.paid)) b.habitDays++;
  for (const q of s.quests) q.paid = null;
  for (const r of s.alchemy.routine) r.paid = null;
  Object.assign(s.alchemy.care, { done: {}, bonus: { manha: null, noite: null } });
  for (const m of s.alchemy.meals) Object.assign(m, { paid: null, foods: [] });
  s.alchemy.water.ml = 0;
  s.alchemy.water.paid = null;
  s.day = opts.nextDay;
  if (s.rest?.until && s.day > s.rest.until) {
    s.rest = null;
    fx.toasts.push({ kind: 'gold', text: 'O descanso terminou. Sua jornada continua' });
  }
}

export const canCheckIn = (s: State) => s.day <= gameToday(s.settings.resetHour);

export const checkIn = (day: string, note: string) =>
  update((s, fx) => {
    if (s.day !== day) throw new GameError('O dia virou enquanto esta janela estava aberta. Feche e confira o resultado.');
    if (!canCheckIn(s)) throw new GameError('Este dia ainda não começou.');
    closeDay(s, fx, { note, auto: false, nextDay: addDays(s.day, 1) });
  });

/** Fecha dias que viraram sem check-in. Chamado ao abrir, ao voltar ao app e a cada minuto. */
export function syncDay() {
  const s = getState();
  const now = gameToday(s.settings.resetHour);
  if (s.day < now) {
    update((d, fx) => closeDay(d, fx, { note: '', auto: true, nextDay: now }), true);
  } else if (daysBetween(now, s.day) > 1) {
    update((d) => void (d.day = now), true); // relógio do aparelho esteve adiantado
  }
}
export const startRest = (until: string | null) =>
  update((s, fx) => {
    if (until && until < s.day) throw new GameError('A volta precisa ser hoje ou depois.');
    s.rest = { since: s.day, until };
    fx.toasts.push({ kind: 'gold', text: 'Modo Descanso ativo. Seu streak está protegido' });
  });
export const endRest = () =>
  update((s, fx) => {
    s.rest = null;
    fx.toasts.push({ kind: 'good', text: 'Bem-vindo de volta. O streak volta a valer hoje' });
  });
export const finishTutorial = () => update((s) => void (s.settings.tutorialDone = true));
export const replayTutorial = () => update((s) => void (s.settings.tutorialDone = false));
export const endDemo = () => update((s) => void (s.settings.demo = false));
export const dismissPenalty = () => update((s) => void (s.penalty = null));

/* ---------- Missões ---------- */
export const toggleQuest = (id: string) =>
  update((s, fx) => {
    const q = find(s.quests, id);
    if (q.paused) throw new GameError('Missão pausada. Retome antes de concluir.');
    toggle(s, fx, q, { attr: q.attr, ...QUEST_REWARD[q.difficulty] });
  });
export const saveQuest = (id: string | null, d: Pick<Quest, 'name' | 'attr' | 'difficulty' | 'mandatory'>) =>
  update((s) => {
    if (id) Object.assign(find(s.quests, id), d);
    else s.quests.push({ id: uid(), ...d, paid: null, spellId: null, paused: false });
  });
export const pauseQuest = (id: string, paused: boolean) =>
  update((s, fx) => {
    find(s.quests, id).paused = paused;
    fx.toasts.push({ kind: 'plain', text: paused ? 'Missão pausada. Ela não conta para o streak' : 'Missão de volta à rotina' });
  });
export const deleteQuest = (id: string) => update((s) => void (s.quests = without(s.quests, id)));
export const inscribeSpell = (attr: Attr, spell: Spell) =>
  update((s, fx) => {
    if (s.attributes[attr].level < spell.level) throw new GameError('Página ainda selada.');
    if (s.quests.some((q) => q.spellId === spell.id)) throw new GameError('Esta página já está nas suas missões.');
    s.quests.push({ id: uid(), name: spell.name, attr, difficulty: spell.difficulty, mandatory: false, paid: null, spellId: spell.id, paused: false });
    fx.toasts.push({ kind: 'good', text: 'Rotina adicionada às missões diárias' });
  });

/* ---------- Bosses ---------- */
const spoilsText = (r: Reward) => `+${r.xp} XP de ${ATTR_META[r.attr].name} e +${r.gold} Ouro`;
function settleBoss(s: State, fx: Fx, b: Boss) {
  const dead = bossHp(b).hp === 0;
  if (dead && !b.spoils) {
    // A faixa do Boss vem antes de um eventual Level Up da mesma ação.
    fx.banners.unshift({ kind: 'boss', title: 'INIMIGO ABATIDO', text: b.name, detail: spoilsText(BOSS_SPOILS) });
    b.spoils = pay(s, fx, BOSS_SPOILS, 'silent');
    b.defeatedAt = today();
  } else if (!dead) b.defeatedAt = null;
  else b.defeatedAt ??= today();
}
export const toggleStep = (bossId: string, stepId: string) =>
  update((s, fx) => {
    const b = find(s.bosses, bossId);
    const st = find(b.steps, stepId);
    if (st.paid && b.spoils) {
      takeBack(s, fx, b.spoils);
      b.spoils = null;
    }
    const { xp, gold } = STEP_REWARD[st.difficulty];
    toggle(s, fx, st, { attr: b.attr, xp, gold });
    settleBoss(s, fx, b);
  });
export const NEW_VAULT = 'novo';
type BossData = Pick<Boss, 'name' | 'category' | 'attr' | 'description' | 'steps' | 'cost' | 'vaultId' | 'deadline' | 'questId'>;
/** vaultId NEW_VAULT cria um cofre com o custo do sonho como meta. */
export const saveBoss = (id: string | null, data: BossData) =>
  update((s, fx) => {
    const d = { ...data };
    if (!d.steps.length) throw new GameError('Um Boss precisa de pelo menos uma etapa.');
    if (d.cost !== null && d.cost <= 0) d.cost = null;
    if (d.vaultId === NEW_VAULT) {
      if (!d.cost) throw new GameError('Informe o custo estimado para criar o cofre.');
      d.vaultId = openVault(s, d.name, d.cost);
    }
    if (id) {
      const b = find(s.bosses, id);
      if (b.questId !== d.questId) b.habitDays = 0;
      Object.assign(b, d);
      settleBoss(s, fx, b);
    } else s.bosses.push({ id: uid(), ...d, spoils: null, defeatedAt: null, habitDays: 0 });
  });
function openVault(s: State, name: string, target: number) {
  const id = uid();
  s.treasury.vaults.push({ id, name, target, initial: 0, peak: 0, spoils: null });
  return id;
}
export const vaultForBoss = (id: string) =>
  update((s, fx) => {
    const b = find(s.bosses, id);
    if (!b.cost) throw new GameError('Informe o custo estimado primeiro.');
    b.vaultId = openVault(s, b.name, b.cost);
    fx.toasts.push({ kind: 'gold', text: 'Cofre criado e vinculado ao Boss' });
  });
export const deleteBoss = (id: string) => update((s) => void (s.bosses = without(s.bosses, id)));

/* ---------- Alquimia ---------- */
export const toggleRoutine = (id: string) =>
  update((s, fx) => toggle(s, fx, find(s.alchemy.routine, id), ROUTINE_REWARD));
export const saveRoutine = (id: string | null, d: Pick<RoutineItem, 'name' | 'period' | 'kind'>) =>
  update((s) => {
    if (id) Object.assign(find(s.alchemy.routine, id), d);
    else s.alchemy.routine.push({ id: uid(), ...d, paid: null });
  });
export const deleteRoutine = (id: string) => update((s) => void (s.alchemy.routine = without(s.alchemy.routine, id)));

function settleWater(s: State, fx: Fx) {
  const w = s.alchemy.water;
  if (w.ml >= w.goal !== !!w.paid) toggle(s, fx, w, WATER_REWARD);
}
export const addWater = (ml: number) =>
  update((s, fx) => {
    s.alchemy.water.ml = Math.min(20000, Math.max(0, s.alchemy.water.ml + ml));
    settleWater(s, fx);
  });
export const setWaterGoal = (goal: number) =>
  update((s, fx) => {
    s.alchemy.water.goal = goal;
    settleWater(s, fx);
  });
export const toggleMeal = (id: string) => update((s, fx) => toggle(s, fx, find(s.alchemy.meals, id), MEAL_REWARD));
export const setMealNote = (id: string, note: string) => update((s) => void (find(s.alchemy.meals, id).note = note));

export const setNutritionGoals = (kcalGoal: number | null, proteinGoal: number | null) =>
  update((s) => void Object.assign(s.alchemy.nutrition, { kcalGoal, proteinGoal }));
export const setDietFocus = (focus: DietFocus) => update((s) => void (s.alchemy.nutrition.focus = focus));
/** Põe no carrinho só o que ainda não está lá. */
export const addIngredients = (list: { name: string; cost: number }[]) =>
  update((s, fx) => {
    const cart = new Set(s.alchemy.shopping.filter((x) => !x.bought).map((x) => x.name));
    const fresh = list.filter((x) => !cart.has(x.name));
    for (const x of fresh) {
      s.alchemy.shopping.unshift({ id: uid(), ...x, category: 'Mercado', priority: 'media', qty: 1, link: '', bought: false, boughtAt: null, txId: null });
    }
    const had = list.length - fresh.length;
    const added = `${fresh.length} ${fresh.length === 1 ? 'ingrediente' : 'ingredientes'} no carrinho`;
    fx.toasts.push({ kind: 'good', text: !fresh.length ? 'Tudo isso já está no carrinho' : had ? `${added}. ${had} já ${had === 1 ? 'estava' : 'estavam'} lá` : added });
  });
export const logFood = (mealId: string, food: Food) =>
  update((s, fx) => {
    const m = find(s.alchemy.meals, mealId);
    m.foods.push({ id: uid(), ...food });
    const n = s.alchemy.nutrition;
    n.recent = [food, ...n.recent.filter((f) => f.name.toLowerCase() !== food.name.toLowerCase())].slice(0, 6);
    fx.toasts.push({ kind: 'good', text: `${food.name} registrado em ${m.name}` });
  });
export const removeFood = (mealId: string, foodId: string) =>
  update((s) => {
    const m = find(s.alchemy.meals, mealId);
    m.foods = without(m.foods, foodId);
  });

/* ---------- Academia e carrinho ---------- */
export const setCareProfile = (profile: CareProfile) => update((s) => void (s.alchemy.care.profile = profile));
export const setSkinType = (skin: SkinType | null) => update((s) => void (s.alchemy.care.skin = skin));
export const setBeginner = (on: boolean) =>
  update((s, fx) => {
    s.alchemy.care.beginner = on;
    // Esconder os avançados pode deixar o turno completo na hora.
    for (const t of TURNS) settleTurn(s, fx, t.id);
  });
function settleTurn(s: State, fx: Fx, turn: Turn) {
  const { care } = s.alchemy;
  if (care.bonus[turn] || !turnSteps(s, turn).complete) return;
  care.bonus[turn] = pay(s, fx, TURN_BONUS, 'silent');
  const title = TURNS.find((t) => t.id === turn)!.title.toUpperCase();
  fx.toasts.push({ kind: 'gold', text: `[ ${title} COMPLETA! ] +${TURN_BONUS.gold} OURO` });
}
/** Marca um passo de skincare. Fora de ordem funciona, mas avisa. */
export const toggleCare = (id: string) =>
  update((s, fx) => {
    const { care } = s.alchemy;
    const step = care.profile && guide(care.profile, care.skin).find((x) => x.id === id);
    if (!step) throw new GameError('Escolha um perfil antes de começar.');
    const paid = care.done[id];
    if (paid) {
      const bonus = care.bonus[step.turn];
      if (bonus) takeBack(s, fx, bonus);
      care.bonus[step.turn] = null;
      takeBack(s, fx, paid);
      delete care.done[id];
      return;
    }
    const { steps, next } = turnSteps(s, step.turn);
    const at = (x: string) => steps.findIndex((y) => y.id === x);
    if (next && at(next.id) < at(id) && next.badge !== 'Opcional') {
      const n = at(next.id) + 1;
      fx.toasts.push({ kind: 'plain', text: `Dica: o ideal é ${n === 1 ? 'começar pelo' : 'fazer antes o'} Passo ${n} (${next.title}) para o produto absorver direito!` });
    }
    care.done[id] = pay(s, fx, ROUTINE_REWARD, 'float');
    settleTurn(s, fx, step.turn);
  });
export const dropCovered = () =>
  update((s) => {
    const gone = new Set(coveredByGuide(s.alchemy.routine).map((i) => i.id));
    s.alchemy.routine = s.alchemy.routine.filter((i) => !gone.has(i.id));
  });
export const saveVideo = (key: string, video: { id: string; title: string } | null) =>
  update((s, fx) => {
    if (video) s.alchemy.care.videos[key] = video;
    else delete s.alchemy.care.videos[key];
    fx.toasts.push({ kind: 'good', text: video ? 'Vídeo salvo na sua biblioteca' : 'Vídeo removido' });
  });

export const saveShopping = (id: string | null, d: Pick<ShoppingItem, 'name' | 'category' | 'priority' | 'cost' | 'qty' | 'link'>) =>
  update((s, fx) => {
    if (id) Object.assign(find(s.alchemy.shopping, id), d);
    else {
      s.alchemy.shopping.unshift({ id: uid(), ...d, bought: false, boughtAt: null, txId: null });
      fx.toasts.push({ kind: 'good', text: `${d.name} no carrinho` });
    }
  });
/** Se o produto já está no carrinho, soma uma unidade. */
export const addToCart = (d: Pick<ShoppingItem, 'name' | 'category' | 'cost'> & Partial<Pick<ShoppingItem, 'link' | 'priority'>>) =>
  update((s) => {
    const same = s.alchemy.shopping.find((x) => !x.bought && x.name === d.name);
    if (same) same.qty = Math.min(99, same.qty + 1);
    else {
      s.alchemy.shopping.unshift({
        id: uid(), name: d.name, category: d.category, cost: d.cost, link: d.link ?? '', priority: d.priority ?? 'media',
        qty: 1, bought: false, boughtAt: null, txId: null,
      });
    }
  });
export const setQty = (id: string, qty: number) =>
  update((s) => void (find(s.alchemy.shopping, id).qty = Math.min(99, Math.max(1, qty))));
export const setLink = (id: string, raw: string) =>
  update((s) => {
    const link = raw.trim() ? safeUrl(raw) : '';
    if (link === null) throw new GameError('Link inválido.');
    find(s.alchemy.shopping, id).link = link;
  });
export const deleteShopping = (id: string) => update((s) => void (s.alchemy.shopping = without(s.alchemy.shopping, id)));

/** Fecha a compra dos itens escolhidos e, se pedido, lança uma única saída com o total pago. */
export const checkout = (ids: string[], total: number, toTreasury: boolean) =>
  update((s, fx) => {
    const items = ids.map((id) => find(s.alchemy.shopping, id));
    if (!items.length) throw new GameError('Marque pelo menos um item.');
    if (items.some((i) => i.bought)) throw new GameError('Um desses itens já foi comprado.');
    s.settings.shoppingToTreasury = toTreasury;
    const txId = toTreasury && total > 0 ? uid() : null;
    for (const i of items) Object.assign(i, { bought: true, boughtAt: today(), txId });
    const [first] = items;
    // Com um item só, o valor pago vira o preço dele no histórico.
    if (items.length === 1) first.cost = Math.round(total / first.qty);
    if (txId) {
      s.treasury.transactions.push({
        id: txId, type: 'saida', amount: total, date: today(), vaultId: null, paid: null, peakGain: 0,
        description: items.length === 1 ? first.name : `Carrinho de Alquimia (${items.length} itens)`,
        category: items.every((i) => i.category === 'Mercado') ? 'Alimentação' : 'Saúde',
      });
    }
    const what = items.length === 1 ? 'Item adquirido' : `${items.length} itens adquiridos`;
    fx.toasts.push({ kind: 'good', text: txId ? `${what}. Saída de ${money(total)} na Tesouraria` : what });
  });
/** Devolve ao carrinho e desconta o item da saída; o último item leva a saída junto. */
export const unbuyShopping = (id: string) =>
  update((s, fx) => {
    const i = find(s.alchemy.shopping, id);
    const t = s.treasury;
    const tx = t.transactions.find((x) => x.id === i.txId);
    if (tx) {
      if (s.alchemy.shopping.some((x) => x.id !== id && x.txId === tx.id)) tx.amount = Math.max(0, tx.amount - i.cost * i.qty);
      else t.transactions = without(t.transactions, tx.id);
    }
    fx.toasts.push({ kind: 'plain', text: tx ? 'De volta ao carrinho. A saída foi ajustada na Tesouraria' : 'De volta ao carrinho' });
    Object.assign(i, { bought: false, boughtAt: null, txId: null });
  });

/* ---------- Tesouraria ---------- */
export const saveTransaction = (id: string | null, d: Pick<Transaction, 'type' | 'description' | 'amount' | 'category' | 'date'>) =>
  update((s, fx) => {
    if (d.amount <= 0) throw new GameError('Informe um valor maior que zero.');
    upsert<Transaction>(s.treasury.transactions, id, { ...d, vaultId: null, paid: null, peakGain: 0 });
    if (!id) fx.toasts.push({ kind: 'good', text: `${d.type === 'entrada' ? 'Entrada' : 'Saída'} registrada: ${money(d.amount)}` });
  });

export const deleteTransaction = (id: string) =>
  update((s, fx) => {
    const t = s.treasury;
    const x = find(t.transactions, id);
    t.transactions = without(t.transactions, id);
    for (const i of s.alchemy.shopping) if (i.txId === id) i.txId = null;
    for (const b of t.bills) for (const ym of Object.keys(b.paid)) if (b.paid[ym] === id) delete b.paid[ym];
    const v = t.vaults.find((k) => k.id === x.vaultId);
    if (!v) return;
    const saved = vaultSaved(s, v);
    if (saved < 0) throw new GameError('Parte desse aporte já foi resgatada. Exclua o resgate primeiro.');
    if (x.paid) takeBack(s, fx, x.paid);
    v.peak = Math.max(0, v.peak - x.peakGain);
    if (v.spoils && v.peak < v.target) {
      takeBack(s, fx, v.spoils);
      v.spoils = null;
    }
  });

function settleVault(s: State, fx: Fx, v: Vault) {
  if (v.spoils || vaultSaved(s, v) < v.target) return;
  fx.banners.unshift({ kind: 'goal', title: 'GRANDE META CONQUISTADA', text: v.name, detail: spoilsText(VAULT_SPOILS) });
  v.spoils = pay(s, fx, VAULT_SPOILS, 'silent');
}
export const saveVault = (id: string | null, d: Pick<Vault, 'name' | 'target' | 'initial'>) =>
  update((s, fx) => {
    if (d.target <= 0) throw new GameError('A meta precisa ser maior que zero.');
    if (!id) {
      if (d.initial >= d.target) throw new GameError('O valor já guardado precisa ser menor que a meta.');
      s.treasury.vaults.push({ id: uid(), ...d, peak: d.initial, spoils: null });
      return;
    }
    const v = find(s.treasury.vaults, id);
    Object.assign(v, d);
    const saved = vaultSaved(s, v);
    if (saved < 0) throw new GameError('Os resgates já feitos passam desse valor inicial.');
    v.peak = Math.max(v.peak, saved);
    settleVault(s, fx, v);
  });
export const deleteVault = (id: string) =>
  update((s) => {
    s.treasury.vaults = without(s.treasury.vaults, id);
    s.treasury.transactions = s.treasury.transactions.filter((x) => x.vaultId !== id);
    for (const b of s.bosses) if (b.vaultId === id) b.vaultId = null;
  });

export const moveVault = (id: string, cents: number) =>
  update((s, fx) => {
    const v = find(s.treasury.vaults, id);
    if (cents === 0) throw new GameError('Informe um valor maior que zero.');
    if (cents > 0 && cents > balance(s)) throw new GameError(`Saldo insuficiente: você tem ${money(balance(s))} disponível.`);
    if (cents < 0 && -cents > vaultSaved(s, v)) throw new GameError(`O cofre tem só ${money(vaultSaved(s, v))}.`);
    const peakGain = Math.max(0, vaultSaved(s, v) + cents - v.peak);
    const xp = depositXp(peakGain);
    v.peak += peakGain;
    s.treasury.transactions.push({
      id: uid(), type: 'cofre', description: `${cents > 0 ? 'Aporte' : 'Resgate'}: ${v.name}`, amount: cents, category: 'Cofre',
      date: today(), vaultId: v.id, peakGain, paid: xp ? pay(s, fx, { attr: 'fortuna', xp, gold: Math.ceil(xp / 4) }, { toast: '' }) : null,
    });
    if (!xp) fx.toasts.push({ kind: 'plain', text: cents > 0 ? 'Guardado. Só valores acima do seu recorde no cofre dão XP' : `Resgatado: ${money(-cents)} voltou ao saldo` });
    settleVault(s, fx, v);
  });

export const setBudget = (cents: number | null) =>
  update((s, fx) => {
    s.treasury.budget = cents;
    fx.toasts.push({ kind: 'good', text: cents ? `Teto do mês: ${money(cents)}` : 'Teto removido' });
  });
export const saveBill = (id: string | null, d: Pick<Bill, 'name' | 'amount' | 'category' | 'dueDay'>) =>
  update((s) => {
    if (d.amount <= 0) throw new GameError('Informe um valor maior que zero.');
    if (id) Object.assign(find(s.treasury.bills, id), d);
    else s.treasury.bills.push({ id: uid(), ...d, paid: {} });
  });
export const deleteBill = (id: string) => update((s) => void (s.treasury.bills = without(s.treasury.bills, id)));
/** Marca a conta como paga no mês atual lançando a saída; desmarcar remove a saída. */
export const toggleBill = (id: string) =>
  update((s, fx) => {
    const b = find(s.treasury.bills, id);
    const ym = today().slice(0, 7);
    const t = s.treasury;
    if (b.paid[ym]) {
      t.transactions = without(t.transactions, b.paid[ym]);
      delete b.paid[ym];
      fx.toasts.push({ kind: 'plain', text: `${b.name}: pagamento desfeito` });
      return;
    }
    const txId = uid();
    b.paid[ym] = txId;
    t.transactions.push({ id: txId, type: 'saida', description: b.name, amount: b.amount, category: b.category, date: today(), vaultId: null, paid: null, peakGain: 0 });
    fx.toasts.push({ kind: 'good', text: `${b.name} paga. Saída de ${money(b.amount)}` });
  });

export const saveReward = (id: string | null, d: Omit<ShopReward, 'id'>) => update((s) => upsert(s.treasury.rewards, id, d));
export const deleteReward = (id: string) => update((s) => void (s.treasury.rewards = without(s.treasury.rewards, id)));
export const buyReward = (id: string) =>
  update((s, fx) => {
    const r = find(s.treasury.rewards, id);
    const { missing, soldOut, wait } = rewardStatus(s, r);
    if (soldOut) throw new GameError('Prêmio esgotado.');
    if (wait) throw new GameError(`Disponível de novo em ${wait} ${wait === 1 ? 'dia' : 'dias'}.`);
    if (missing) throw new GameError(`Faltam ${missing} de Ouro.`);
    if (r.stock !== null) r.stock--;
    s.player.gold -= r.cost;
    s.treasury.purchases.unshift({ id: uid(), name: r.name, cost: r.cost, date: today(), rewardId: r.id });
    fx.toasts.push({ kind: 'gold', text: `${r.name} | -${r.cost} OURO` });
  });
export const refundPurchase = (id: string) =>
  update((s, fx) => {
    const p = find(s.treasury.purchases, id);
    s.player.gold += p.cost;
    const r = s.treasury.rewards.find((x) => x.id === p.rewardId);
    if (r && r.stock !== null) r.stock++;
    s.treasury.purchases = without(s.treasury.purchases, id);
    fx.toasts.push({ kind: 'gold', text: `Compra estornada | +${p.cost} OURO` });
  });
