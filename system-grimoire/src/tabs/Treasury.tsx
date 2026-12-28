import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Coins, Skull, Undo2, Vault as VaultIcon } from 'lucide-react';
import { useState } from 'react';
import {
  buyReward, deleteReward, deleteTransaction, deleteVault, moveVault, refundPurchase, saveReward, saveTransaction, saveVault,
} from '../actions';
import { addDays, addMonths, money, moneyInput, monthName, num, parseMoney, shortDate, today } from '../format';
import { Bills, Budget } from '../Ledger';
import { balance, monthTotals, rewardStatus, vaultSaved } from '../rules';
import type { ShopReward, State, Transaction, Vault } from '../schema';
import { tell } from '../store';
import { AddBtn, ask, Bar, Empty, Fields, FormModal, goTo, IconBtn, RowActions, Section, Tabs, type Field, type Values } from '../ui';

const CATEGORIES = {
  entrada: ['Salário', 'Freelance', 'Investimentos', 'Reembolso', 'Presente', 'Outros'],
  saida: ['Alimentação', 'Moradia', 'Transporte', 'Contas', 'Saúde', 'Estudos', 'Lazer', 'Outros'],
};
type Kind = keyof typeof CATEGORIES;
const txFields = (type: Kind): Field[] => [
  { key: 'description', label: 'Descrição' },
  { key: 'amount', label: 'Valor (R$)', type: 'money', half: true },
  { key: 'date', label: 'Data', type: 'date', half: true },
  { key: 'category', label: 'Categoria', suggestions: CATEGORIES[type] },
];
const blank = (): Values => ({ description: '', amount: '', category: '', date: '' });
const BAD_MONEY = 'Valor inválido. Use algo como 1.250,90.';

function submitTx(id: string | null, type: Kind, v: Values) {
  const amount = parseMoney(v.amount);
  if (amount === null) return BAD_MONEY;
  return saveTransaction(id, { type, description: v.description.trim(), amount, category: v.category.trim(), date: v.date || today() });
}

export function Treasury({ s }: { s: State }) {
  const { transactions, vaults, rewards, purchases } = s.treasury;
  const [month, setMonth] = useState(today().slice(0, 7));
  const [filter, setFilter] = useState<'todas' | Transaction['type']>('todas');
  const [kind, setKind] = useState<Kind>('saida');
  const [form, setForm] = useState(blank);
  const [error, setError] = useState<string | null>(null);
  const [tx, setTx] = useState<Transaction | null>(null);
  const [vault, setVault] = useState<Vault | 'new' | null>(null);
  const [move, setMove] = useState<{ v: Vault; sign: 1 | -1 } | null>(null);
  const [reward, setReward] = useState<ShopReward | 'new' | null>(null);
  const current = today().slice(0, 7);
  const totals = monthTotals(s, month);
  const result = totals.entrada - totals.saida;
  const closing = month === current ? balance(s) : balance(s, addDays(`${addMonths(month, 1)}-01`, -1));
  // Todos os meses entre o primeiro registro e o último, sem buracos.
  const known = [current, month, ...transactions.map((x) => x.date.slice(0, 7))].sort();
  const months: string[] = [];
  for (let m = known[known.length - 1]; m >= known[0] && months.length < 240; m = addMonths(m, -1)) months.push(m);
  const spent = purchases.reduce((t, x) => t + x.cost, 0);
  const list = transactions
    .map((x, i) => ({ x, i }))
    .filter(({ x }) => x.date.startsWith(month) && (filter === 'todas' || x.type === filter))
    .sort((a, b) => b.x.date.localeCompare(a.x.date) || b.i - a.i)
    .map(({ x }) => x);
  const v = vault === 'new' ? null : vault;
  const r = reward === 'new' ? null : reward;
  const now = today();

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className="card card-gold lg:col-span-2" aria-label="Visão mensal">
        <div className="-mx-2 mb-4 flex items-center justify-between gap-x-2 border-b border-gold/25 pb-3">
          <div className="flex items-center">
            <IconBtn label="Mês anterior" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft size={20} /></IconBtn>
            <select aria-label="Mês exibido" className="field !w-auto font-semibold" value={month} onChange={(e) => setMonth(e.target.value)}>
              {months.map((m) => <option key={m} value={m}>{monthName(m).replace(/^./, (c) => c.toUpperCase())}</option>)}
            </select>
            <IconBtn label="Próximo mês" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight size={20} /></IconBtn>
          </div>
          {month !== current && <button className="btn btn-line !px-3 text-sm" aria-label="Voltar ao mês atual" onClick={() => setMonth(current)}>Hoje</button>}
        </div>
        <div key={month} className="page-in grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)] lg:items-end">
          <div><h1 className="text-lg">{month === current ? 'Saldo Atual' : month < current ? 'Saldo no fim do mês' : 'Saldo previsto'}</h1><p className={`mt-1 font-hud text-4xl font-bold ${closing < 0 ? 'text-[#ff8a8a]' : ''}`}>{money(closing)}</p></div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4">
            {([
              [<><ArrowDownLeft size={16} className="text-gain" />Entradas</>, totals.entrada, 'text-gain'],
              [<><ArrowUpRight size={16} className="text-blood" />Saídas</>, totals.saida, 'text-[#ff8a8a]'],
              ['Resultado', result, result < 0 ? 'text-[#ff8a8a]' : 'text-gain'],
              [totals.cofre >= 0 ? 'Guardado em cofres' : 'Resgatado de cofres', Math.abs(totals.cofre), 'text-gold'],
            ] as const).map(([label, value, cls], i) => <div key={i}><p className="flex items-center gap-1 text-sm text-soft">{label}</p><p className={`mt-0.5 text-lg font-semibold sm:text-xl ${cls}`}>{money(value)}</p></div>)}
          </div>
        </div>
        <Budget s={s} month={month} />
      </section>

      <div className="space-y-4">
      <Section tour="tesouraria" title="Registro Rápido">
        <form onSubmit={(e) => {
          e.preventDefault();
          const err = !form.description.trim() || !form.category.trim() ? 'Preencha descrição e categoria.' : submitTx(null, kind, form);
          setError(err);
          if (!err) {
            setMonth((form.date || today()).slice(0, 7));
            setForm(blank());
          }
        }}>
          <div className="mb-4"><Tabs label="Tipo de registro" value={kind} onChange={(k) => { setKind(k); setForm((f) => ({ ...f, category: '' })); }} options={[['saida', 'Saída'], ['entrada', 'Entrada']]} /></div>
          <Fields fields={txFields(kind).map((f) => (f.type === 'date' ? { ...f, optional: true, hint: 'Vazia = hoje' } : f))} values={form} set={(k, val) => { setError(null); setForm((o) => ({ ...o, [k]: val })); }} />
          {error && <p role="alert" className="mt-3 text-[#ff8a8a]">{error}</p>}
          <button className="btn btn-gold mt-4 w-full">Registrar {kind === 'entrada' ? 'entrada' : 'saída'}</button>
        </form>
      </Section>
      <Bills s={s} />
      </div>

      <Section title="Transações">
        <Tabs label="Filtrar transações" value={filter} onChange={setFilter} options={[['todas', 'Todas'], ['entrada', 'Entradas'], ['saida', 'Saídas'], ['cofre', 'Cofres']]} />
        {list.length === 0 && <Empty>Nada registrado em {monthName(month)}.</Empty>}
        <ul className="mt-2 max-h-[26rem] lg:max-h-[48rem] overflow-y-auto">
          {list.map((x) => (
            <li key={x.id} className="flex items-center gap-2 border-b border-line py-2 last:border-0">
              <div className="min-w-0 flex-1">
                <p className="font-medium break-words">{x.description}</p>
                <p className="text-sm text-soft">{shortDate(x.date)}, {x.category}{x.date > now && ' (agendada)'}</p>
              </div>
              <span className={`shrink-0 font-semibold ${x.type === 'entrada' ? 'text-gain' : x.type === 'saida' ? 'text-[#ff8a8a]' : 'text-gold'}`}>{x.type === 'entrada' || x.amount < 0 ? '+' : '-'}{money(Math.abs(x.amount))}</span>
              <span className="-mr-2 flex max-sm:flex-col"><RowActions name={x.description} onEdit={x.type === 'cofre' ? undefined : () => setTx(x)}
                onDelete={() => ask({ title: 'Excluir transação?', text: x.type === 'cofre' ? 'O valor e o XP deste movimento são desfeitos.' : `"${x.description}" sai do cálculo do saldo.`, confirm: 'Excluir', run: () => tell(deleteTransaction(x.id)) })} /></span>
            </li>
          ))}
        </ul>
      </Section>

      <Section className="lg:col-span-2" tone="gold" title="Cofres de Metas" note="Aportar sai do saldo e dá XP de Fortuna: 1 XP a cada R$ 10, de 5 a 100 por aporte." action={<AddBtn onClick={() => setVault('new')}>Cofre</AddBtn>}>
        {vaults.length === 0 && <Empty>Crie um cofre para o seu próximo objetivo.</Empty>}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {vaults.map((x) => {
            const saved = vaultSaved(s, x);
            const full = saved >= x.target;
            const boss = s.bosses.find((k) => k.vaultId === x.id);
            return (
              <article key={x.id} id={`cofre-${x.id}`} className="flex flex-col inner p-4">
                <div className="flex items-center gap-2"><VaultIcon size={20} className="shrink-0 text-gold" /><h3 className="min-w-0 flex-1 text-base break-words">{x.name}</h3><RowActions name={x.name} onEdit={() => setVault(x)}
                  onDelete={() => ask({ title: 'Excluir cofre?', text: `Os movimentos de "${x.name}" são apagados e os aportes voltam ao saldo.`, confirm: 'Excluir', run: () => tell(deleteVault(x.id)) })} /></div>
                <p className="mt-1 text-2xl font-semibold">{money(saved)}</p>
                <p className="mb-3 text-sm text-soft">de {money(x.target)} ({Math.floor((saved / x.target) * 100)}%)</p>
                <Bar value={saved} max={x.target} tone={full ? 'gain' : 'gold'} label={`Progresso de ${x.name}`} />
                {boss && <button className="mt-2 flex min-h-11 items-center gap-1.5 text-left text-sm text-gold hover:text-ink" onClick={() => goTo('missoes', `boss-${boss.id}`)}><Skull size={16} className="shrink-0" /><span className="truncate">Boss: {boss.name}</span></button>}
                <div className="mt-auto flex gap-2 pt-4"><button className="btn btn-rim flex-1" onClick={() => setMove({ v: x, sign: 1 })}>Aportar</button><button className="btn btn-line" disabled={saved <= 0} onClick={() => setMove({ v: x, sign: -1 })}>Resgatar</button></div>
              </article>
            );
          })}
        </div>
      </Section>

      <Section className="lg:col-span-2" tone="gold" title="Loja de Recompensas" action={<AddBtn onClick={() => setReward('new')}>Prêmio</AddBtn>}
        note={<span className="flex items-center gap-1.5"><Coins size={16} className="text-gold" />Você tem <b className="text-gold">{num(s.player.gold)}</b> de Ouro</span>}>
        {rewards.length === 0 && <Empty>Cadastre algo que você queira merecer.</Empty>}
        <ul className="grid gap-x-8 lg:grid-cols-2">
          {rewards.map((x) => {
            const { times, last, wait, soldOut, missing } = rewardStatus(s, x);
            const state = soldOut ? 'Esgotado' : wait ? `De novo em ${wait} ${wait === 1 ? 'dia' : 'dias'}` : missing ? `Faltam ${num(missing)} de Ouro` : 'Disponível';
            return (
              <li key={x.id} className="flex flex-wrap items-center gap-x-1 border-b border-line py-2">
                <div className="min-w-40 flex-1"><p className="font-medium break-words">{x.name}</p>
                  {x.description && <p className="text-sm leading-snug break-words text-ink/80">{x.description}</p>}
                  <p className="text-sm text-soft"><span className={state === 'Disponível' ? 'text-gain' : ''}>{state}</span>{x.stock !== null && !soldOut && `, ${x.stock} em estoque`}{times > 0 && last && `, resgatado ${times}x (último em ${shortDate(last)})`}</p></div>
                <span className="ml-auto flex items-center"><RowActions name={x.name} onEdit={() => setReward(x)} onDelete={() => ask({ title: 'Excluir prêmio?', text: `"${x.name}" sai da loja. O histórico continua.`, confirm: 'Excluir', run: () => tell(deleteReward(x.id)) })} />
                  <button className="btn btn-rim min-w-24 !px-3" aria-label={`Comprar ${x.name} por ${x.cost} de Ouro`} disabled={state !== 'Disponível'}
                    onClick={() => ask({ title: 'Comprar prêmio?', text: `"${x.name}" custa ${num(x.cost)} de Ouro. Sobram ${num(s.player.gold - x.cost)}.`, confirm: 'Comprar', run: () => tell(buyReward(x.id)) })}><Coins size={16} />{num(x.cost)}</button></span>
              </li>
            );
          })}
        </ul>
        <h3 className="mt-5 font-sans text-sm font-semibold !text-soft">Prêmios conquistados</h3>
        {purchases.length > 0 && <p className="mt-0.5">{purchases.length} {purchases.length === 1 ? 'prêmio resgatado' : 'prêmios resgatados'}, <b className="text-gold">{num(spent)}</b> de Ouro investido em você.</p>}
        {purchases.length === 0 ? <Empty>Nenhum prêmio resgatado ainda.</Empty> : (
          <ul className="max-h-64 overflow-y-auto">
            {purchases.map((x) => (
              <li key={x.id} className="flex items-center gap-2 border-b border-line last:border-0">
                <span className="w-12 shrink-0 text-sm text-soft">{shortDate(x.date)}</span><span className="min-w-0 flex-1 break-words">{x.name}</span><span className="text-gold">-{num(x.cost)}</span>
                <IconBtn label={`Estornar ${x.name}`} onClick={() => ask({ title: 'Estornar compra?', text: `Você recebe ${num(x.cost)} de Ouro de volta e o registro some.`, confirm: 'Estornar', run: () => tell(refundPurchase(x.id)) })}><Undo2 size={17} /></IconBtn>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {tx && tx.type !== 'cofre' && <FormModal title={`Editar ${tx.type === 'entrada' ? 'entrada' : 'saída'}`} onClose={() => setTx(null)}
        initial={{ description: tx.description, amount: moneyInput(tx.amount), category: tx.category, date: tx.date }}
        fields={txFields(tx.type)} onSubmit={(val) => submitTx(tx.id, tx.type as Kind, val)} />}
      {vault && <FormModal title={v ? 'Editar cofre' : 'Novo cofre'} onClose={() => setVault(null)}
        initial={{ name: v?.name ?? '', target: v ? moneyInput(v.target) : '', initial: v ? moneyInput(v.initial) : '0,00' }}
        fields={[
          { key: 'name', label: 'Objetivo' },
          { key: 'target', label: 'Meta (R$)', type: 'money' },
          { key: 'initial', label: 'Já guardado antes do app (R$)', type: 'money', hint: 'Não sai do saldo nem dá XP.' },
        ]}
        onSubmit={(val) => {
          const target = parseMoney(val.target), initial = parseMoney(val.initial);
          return target === null || initial === null ? BAD_MONEY : saveVault(v?.id ?? null, { name: val.name, target, initial });
        }} />}
      {move && <FormModal title={`${move.sign > 0 ? 'Aportar em' : 'Resgatar de'} ${move.v.name}`} submit={move.sign > 0 ? 'Aportar' : 'Resgatar'} onClose={() => setMove(null)}
        initial={{ amount: '' }} fields={[{ key: 'amount', label: 'Valor (R$)', type: 'money', hint: move.sign > 0 ? `Saldo disponível: ${money(balance(s))}` : `No cofre: ${money(vaultSaved(s, move.v))}` }]}
        onSubmit={(val) => {
          const cents = parseMoney(val.amount);
          return cents === null ? BAD_MONEY : moveVault(move.v.id, cents * move.sign);
        }} />}
      {reward && <FormModal title={r ? 'Editar prêmio' : 'Novo prêmio'} onClose={() => setReward(null)}
        initial={{ name: r?.name ?? '', description: r?.description ?? '', cost: r ? String(r.cost) : '', stock: r && r.stock !== null ? String(r.stock) : '', cooldown: r?.cooldown ? String(r.cooldown) : '' }}
        fields={[
          { key: 'name', label: 'Prêmio' },
          { key: 'description', label: 'Descrição', optional: true },
          { key: 'cost', label: 'Preço em Ouro', type: 'int', hint: 'Um dia cheio de missões rende perto de 100 de Ouro.' },
          { key: 'stock', label: 'Estoque', half: true, optional: true, hint: 'Vazio = ilimitado' },
          { key: 'cooldown', label: 'Espera (dias)', half: true, optional: true, hint: 'Entre um resgate e outro' },
        ]}
        onSubmit={(val) => {
          if (!/^[1-9]\d{0,6}$/.test(val.cost)) return 'O preço precisa ser um número inteiro maior que zero.';
          if (!/^\d{0,4}$/.test(val.stock) || !/^\d{0,3}$/.test(val.cooldown)) return 'Estoque e espera precisam ser números inteiros.';
          return saveReward(r?.id ?? null, { name: val.name, description: val.description, cost: Number(val.cost), stock: val.stock === '' ? null : Number(val.stock), cooldown: Number(val.cooldown) });
        }} />}
    </div>
  );
}
