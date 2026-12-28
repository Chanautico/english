import { Pencil, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { deleteBill, saveBill, setBudget, toggleBill } from './actions';
import { monthName, money, moneyInput, parseMoney, today, toDate } from './format';
import { budgetStatus } from './rules';
import type { Bill, State } from './schema';
import { tell } from './store';
import { AddBtn, ask, Bar, CheckRow, Empty, FormModal, IconBtn, RowActions, Section } from './ui';

const BAD_MONEY = 'Valor inválido. Use algo como 1.250,90.';

/** Teto de gastos do mês exibido: verde, dourado a partir de 75%, vermelho pulsante acima de 95%. */
export function Budget({ s, month }: { s: State; month: string }) {
  const [editing, setEditing] = useState(false);
  const b = budgetStatus(s, month);
  const hot = b?.level === 'danger' || b?.level === 'over';
  const current = month === today().slice(0, 7);
  const end = toDate(`${month}-28`);
  const daysLeft = current ? new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate() - new Date().getDate() + 1 : 0;
  return (
    <div className="mt-5 border-t border-gold/25 pt-4">
      {b ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <h2 className="font-sans text-base font-semibold !text-ink">Orçamento Mensal</h2>
            <span className="flex items-center text-[15px] whitespace-nowrap max-sm:flex-1"><b>{money(b.spent)}</b><span className="ml-1 text-soft">de {money(b.budget)}</span><span className="ml-auto" /><IconBtn label="Editar teto de gastos" onClick={() => setEditing(true)}><Pencil size={16} /></IconBtn></span>
          </div>
          <div className={hot ? 'budget-hot' : ''}><Bar value={Math.min(b.spent, b.budget)} max={b.budget} tone={hot ? 'blood' : b.level === 'warn' ? 'gold' : 'gain'} label="Orçamento usado" thick /></div>
          {hot && <p role="alert" className="mt-3 flex items-start gap-2 font-semibold text-[#ff8a8a]"><TriangleAlert size={20} className="shrink-0" />Alerta de Tesouraria: {b.level === 'over' ? `Orçamento estourado em ${money(-b.left)}` : 'Orçamento quase estourado'}</p>}
          <p className="mt-2 text-sm text-soft">{Math.round(b.pct)}% usado.{b.left > 0 && ` Restam ${money(b.left)}`}{b.left > 0 && current && `, ou ${money(Math.floor(b.left / daysLeft))} por dia até o fim do mês`}{b.left > 0 && '.'}</p>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="min-w-52 flex-1 text-soft">Defina um teto e veja quanto ainda pode gastar no mês.</p><button className="btn btn-rim" onClick={() => setEditing(true)}>Definir Teto de Gastos</button></div>
      )}
      {editing && <FormModal title="Teto de Gastos" onClose={() => setEditing(false)} initial={{ budget: s.treasury.budget ? moneyInput(s.treasury.budget) : '' }}
        presets={[{ title: 'Quanto você pode gastar, no máximo, por mês?', items: [1500, 2500, 4000].map((n) => ({ label: money(n * 100).replace(',00', ''), values: { budget: moneyInput(n * 100) } })) }]}
        fields={[{ key: 'budget', label: 'Teto mensal (R$)', type: 'money', optional: true, hint: 'Vazio = sem teto. Aportes em cofres não contam como gasto.' }]}
        onSubmit={(v) => {
          const n = v.budget ? parseMoney(v.budget) : null;
          return v.budget && !n ? BAD_MONEY : setBudget(n);
        }} />}
    </div>
  );
}

const COMMON: [string, string][] = [['Aluguel', 'Moradia'], ['Internet', 'Contas'], ['Energia', 'Contas'], ['Academia', 'Saúde'], ['Assinaturas', 'Lazer']];

export function Bills({ s }: { s: State }) {
  /** id null = nova */
  const [form, setForm] = useState<{ bill: Bill | null } | null>(null);
  const month = today().slice(0, 7);
  const day = new Date().getDate();
  const bills = [...s.treasury.bills].sort((a, b) => (a.dueDay ?? 99) - (b.dueDay ?? 99));
  const open = bills.filter((b) => !b.paid[month]);
  const b = form?.bill;
  return (
    <Section title="Contas Fixas do Mês" action={<AddBtn onClick={() => setForm({ bill: null })}>Conta</AddBtn>}
      note={bills.length ? `${monthName(month).replace(/^./, (c) => c.toUpperCase())}: ${bills.length - open.length} de ${bills.length} pagas${open.length ? `, faltam ${money(open.reduce((t, x) => t + x.amount, 0))}` : ''}` : 'Marque como paga e a saída é lançada sozinha.'}>
      {bills.length === 0 ? <Empty>Cadastre aluguel, internet, academia, assinaturas...</Empty> : (
        <>
          <Bar value={bills.length - open.length} max={bills.length} tone="gain" label="Contas pagas" />
          <ul className="mt-2">
            {bills.map((x) => {
              const paid = !!x.paid[month];
              const late = !paid && x.dueDay !== null && x.dueDay < day;
              return <CheckRow key={x.id} done={paid} title={x.name} onToggle={() => tell(toggleBill(x.id))}
                detail={<><span className="text-ink">{money(x.amount)}</span>, {paid ? <span className="font-semibold text-gain">Pago</span> : x.dueDay ? <span className={late ? 'text-[#ff8a8a]' : ''}>{late ? 'venceu' : 'vence'} dia {x.dueDay}</span> : 'em aberto'}</>}
                actions={<RowActions name={x.name} onEdit={() => setForm({ bill: x })} onDelete={() => ask({ title: 'Excluir conta fixa?', text: `"${x.name}" sai da lista. Pagamentos já lançados continuam no histórico.`, confirm: 'Excluir', run: () => tell(deleteBill(x.id)) })} />} />;
            })}
          </ul>
        </>
      )}
      {form && <FormModal title={b ? 'Editar conta fixa' : 'Nova conta fixa'} onClose={() => setForm(null)}
        initial={{ name: b?.name ?? '', amount: b ? moneyInput(b.amount) : '', category: b?.category ?? '', due: b?.dueDay ? String(b.dueDay) : '' }}
        presets={b ? undefined : [{ title: 'Comuns', items: COMMON.map(([name, category]) => ({ label: name, values: { name, category } })) }]}
        fields={[
          { key: 'name', label: 'Nome' },
          { key: 'amount', label: 'Valor (R$)', type: 'money', half: true },
          { key: 'due', label: 'Dia do vencimento', type: 'int', half: true, optional: true },
          { key: 'category', label: 'Categoria', suggestions: ['Moradia', 'Contas', 'Saúde', 'Lazer', 'Transporte', 'Estudos', 'Outros'] },
        ]}
        onSubmit={(v) => {
          const amount = parseMoney(v.amount);
          const due = v.due ? Number(v.due) : null;
          if (!amount) return BAD_MONEY;
          if (due !== null && (!Number.isInteger(due) || due < 1 || due > 31)) return 'O vencimento vai do dia 1 ao 31.';
          return saveBill(b?.id ?? null, { name: v.name, amount, category: v.category, dueDay: due });
        }} />}
    </Section>
  );
}
