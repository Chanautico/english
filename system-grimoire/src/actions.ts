import { addDays, daysBetween, money, today, uid } from './format';
import {
  balance, bossHp, BOSS_SPOILS, depositXp, GameError, gameToday, GRACE_FAILED, graceReward, grant, levelUpGold,
  MEAL_REWARD, QUEST_REWARD, revoke, ROUTINE_REWARD, SPELLS, STEP_REWARD, titleFor, VAULT_SPOILS, vaultSaved, WATER_REWARD, type Spell,
} from './rules';
import { ATTR_META } from './meta';
import type { Attr, Boss, Quest, Reward, RoutineItem, ShoppingItem, ShopReward, State, Transaction, Vault } from './schema';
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
  fx.toasts.push({ kind: 'plain', text: `Desfeito: -${r.xp} XP${r.gold ? ` | -${r.gold} OURO` : ''}` });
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

function closeDay(s: State, fx: Fx, opts: { note: string; auto: boolean; missedDays: number; nextDay: string }) {
  const pending = s.quests.filter((q) => !q.paid);
  const mandatory = pending.filter((q) => q.mandatory).map((q) => q.name);
  const optional = pending.filter((q) => !q.mandatory).map((q) => q.name);
  const success = mandatory.length === 0;
  const p = s.player;
  const before = p.streak;
  if (success) {
    p.streak++;
    p.bestStreak = Math.max(p.bestStreak, p.streak);
  }
  const lost = !success || opts.missedDays > 0;
  const streakLost = lost ? Math.max(before, p.streak) : 0;
  if (lost) p.streak = 0;
  if (!opts.auto) pay(s, fx, success ? graceReward(p.streak) : GRACE_FAILED, { toast: 'Sítio de Graça: ' });
  s.journal.unshift({
    id: uid(), date: s.day, note: opts.note.trim(), done: s.quests.length - pending.length, total: s.quests.length,
    pending: pending.map((q) => q.name), success, streak: p.streak, auto: opts.auto,
  });
  s.penalty = lost ? { date: s.day, mandatory, optional, streakLost, missedDays: opts.missedDays } : null;
  for (const q of s.quests) q.paid = null;
  for (const r of s.alchemy.routine) r.paid = null;
  for (const m of s.alchemy.meals) m.paid = null;
  s.alchemy.water.ml = 0;
  s.alchemy.water.paid = null;
  s.day = opts.nextDay;
}

export const canCheckIn = (s: State) => s.day <= gameToday(s.settings.resetHour);

export const checkIn = (day: string, note: string) =>
  update((s, fx) => {
    if (s.day !== day) throw new GameError('O dia virou enquanto esta janela estava aberta. Feche e confira o resultado.');
    if (!canCheckIn(s)) throw new GameError('Este dia ainda não começou.');
    closeDay(s, fx, { note, auto: false, missedDays: 0, nextDay: addDays(s.day, 1) });
  });

/** Fecha dias que viraram sem check-in. Chamado ao abrir, ao voltar ao app e a cada minuto. */
export function syncDay() {
  const s = getState();
  const now = gameToday(s.settings.resetHour);
  if (s.day < now) {
    update((d, fx) => closeDay(d, fx, { note: '', auto: true, missedDays: daysBetween(d.day, now) - 1, nextDay: now }));
  } else if (daysBetween(now, s.day) > 1) {
    update((d) => void (d.day = now)); // relógio do aparelho esteve adiantado
  }
}
export const dismissPenalty = () => update((s) => void (s.penalty = null));

/* ---------- Missões ---------- */
export const toggleQuest = (id: string) =>
  update((s, fx) => {
    const q = find(s.quests, id);
    toggle(s, fx, q, { attr: q.attr, ...QUEST_REWARD[q.difficulty] });
  });
export const saveQuest = (id: string | null, d: Pick<Quest, 'name' | 'attr' | 'difficulty' | 'mandatory'>) =>
  update((s) => {
    if (id) Object.assign(find(s.quests, id), d);
    else s.quests.push({ id: uid(), ...d, paid: null, spellId: null });
  });
export const deleteQuest = (id: string) => update((s) => void (s.quests = without(s.quests, id)));
export const inscribeSpell = (attr: Attr, spell: Spell) =>
  update((s, fx) => {
    if (s.attributes[attr].level < spell.level) throw new GameError('Página ainda selada.');
    if (s.quests.some((q) => q.spellId === spell.id)) throw new GameError('Esta página já está nas suas missões.');
    s.quests.push({ id: uid(), name: spell.name, attr, difficulty: spell.difficulty, mandatory: false, paid: null, spellId: spell.id });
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
export const saveBoss = (id: string | null, d: Pick<Boss, 'name' | 'category' | 'attr' | 'description' | 'steps'>) =>
  update((s, fx) => {
    if (!d.steps.length) throw new GameError('Um Boss precisa de pelo menos uma etapa.');
    if (id) {
      const b = find(s.bosses, id);
      Object.assign(b, d);
      settleBoss(s, fx, b);
    } else s.bosses.push({ id: uid(), ...d, spoils: null, defeatedAt: null });
  });
export const deleteBoss = (id: string) => update((s) => void (s.bosses = without(s.bosses, id)));

/* ---------- Alquimia ---------- */
export const toggleRoutine = (id: string) =>
  update((s, fx) => toggle(s, fx, find(s.alchemy.routine, id), ROUTINE_REWARD));
export const saveRoutine = (id: string | null, d: Pick<RoutineItem, 'name' | 'period'>) =>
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

export const saveShopping = (id: string | null, d: Pick<ShoppingItem, 'name' | 'category' | 'priority' | 'cost'>) =>
  update((s) => {
    if (id) Object.assign(find(s.alchemy.shopping, id), d);
    else s.alchemy.shopping.unshift({ id: uid(), ...d, bought: false, txId: null });
  });
export const deleteShopping = (id: string) => update((s) => void (s.alchemy.shopping = without(s.alchemy.shopping, id)));
export const setShoppingToTreasury = (on: boolean) => update((s) => void (s.settings.shoppingToTreasury = on));
export const toggleShopping = (id: string) =>
  update((s, fx) => {
    const i = find(s.alchemy.shopping, id);
    const t = s.treasury;
    i.bought = !i.bought;
    if (!i.bought) {
      if (i.txId) t.transactions = without(t.transactions, i.txId);
      i.txId = null;
      return;
    }
    if (s.settings.shoppingToTreasury && i.cost > 0) {
      i.txId = uid();
      t.transactions.push({
        id: i.txId, type: 'saida', description: i.name, amount: i.cost,
        category: i.category === 'Mercado' ? 'Alimentação' : 'Saúde', date: today(), vaultId: null, paid: null, peakGain: 0,
      });
      fx.toasts.push({ kind: 'good', text: `Comprado. Saída de ${money(i.cost)} na Tesouraria` });
    } else fx.toasts.push({ kind: 'good', text: 'Item comprado' });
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

export const saveReward = (id: string | null, d: Omit<ShopReward, 'id'>) => update((s) => upsert(s.treasury.rewards, id, d));
export const deleteReward = (id: string) => update((s) => void (s.treasury.rewards = without(s.treasury.rewards, id)));
export const buyReward = (id: string) =>
  update((s, fx) => {
    const r = find(s.treasury.rewards, id);
    if (s.player.gold < r.cost) throw new GameError(`Faltam ${r.cost - s.player.gold} de Ouro.`);
    s.player.gold -= r.cost;
    s.treasury.purchases.unshift({ id: uid(), name: r.name, cost: r.cost, date: today() });
    fx.toasts.push({ kind: 'gold', text: `${r.name} | -${r.cost} OURO` });
  });
export const refundPurchase = (id: string) =>
  update((s, fx) => {
    const p = find(s.treasury.purchases, id);
    s.player.gold += p.cost;
    s.treasury.purchases = without(s.treasury.purchases, id);
    fx.toasts.push({ kind: 'gold', text: `Compra estornada | +${p.cost} OURO` });
  });
