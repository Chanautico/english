import { Droplets, Minus, Moon, Plus, Settings2, Sparkles, Sun } from 'lucide-react';
import { useState } from 'react';
import {
  addWater, deleteRoutine, deleteShopping, saveRoutine, saveShopping, setMealNote, setShoppingToTreasury, setWaterGoal,
  toggleMeal, toggleRoutine, toggleShopping,
} from '../actions';
import { money, moneyInput, num, parseMoney } from '../format';
import { MEAL_REWARD, ROUTINE_REWARD, WATER_REWARD } from '../rules';
import { PRIORITIES, SHOP_CATEGORIES, type RoutineItem, type ShoppingItem, type State } from '../schema';
import { tell } from '../store';
import { AddBtn, ask, Bar, CheckRow, Empty, FormModal, IconBtn, RowActions, Section, Tabs } from '../ui';

const SUGGESTIONS: Record<string, string[]> = {
  Café: ['Ovos mexidos, pão integral e mamão', 'Iogurte natural, aveia e morangos', 'Tapioca com queijo branco e café sem açúcar', 'Panqueca de banana com aveia e ovo'],
  Almoço: ['Arroz, feijão, frango grelhado e salada', 'Peixe assado, batata-doce e brócolis', 'Carne magra, arroz integral, couve e tomate', 'Omelete de legumes com arroz e feijão'],
  Lanche: ['Iogurte natural com banana e aveia', 'Maçã com pasta de amendoim', 'Sanduíche integral de atum', 'Whey com fruta e castanhas'],
  Jantar: ['Sopa de legumes com frango desfiado', 'Omelete com espinafre e salada', 'Salmão ou tilápia com legumes no forno', 'Wrap integral de frango com folhas'],
};
const PRIORITY = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };

export function Alchemy({ s }: { s: State }) {
  const { routine, water, meals, shopping } = s.alchemy;
  const [item, setItem] = useState<RoutineItem | { period: 'manha' | 'noite' } | null>(null);
  const [goal, setGoal] = useState(false);
  const [buy, setBuy] = useState<ShoppingItem | 'new' | null>(null);
  const [filter, setFilter] = useState<'pendentes' | 'comprados'>('pendentes');
  const editing = item && 'id' in item ? item : null;
  const b = buy === 'new' ? null : buy;
  const shown = shopping
    .filter((x) => x.bought === (filter === 'comprados'))
    .sort((x, y) => PRIORITIES.indexOf(x.priority) - PRIORITIES.indexOf(y.priority));
  const pendingCost = shopping.reduce((t, x) => t + (x.bought ? 0 : x.cost), 0);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      {([['manha', 'Rotina da Manhã', Sun], ['noite', 'Rotina da Noite', Moon]] as const).map(([period, title, Icon]) => {
        const list = routine.filter((r) => r.period === period);
        const done = list.filter((r) => r.paid).length;
        return (
          <Section key={period} title={title} action={<AddBtn onClick={() => setItem({ period })}>Item</AddBtn>}
            note={<span className="flex items-center gap-1.5"><Icon size={16} />{done} de {list.length} feitos, +{ROUTINE_REWARD.xp} XP cada</span>}>
            <Bar value={done} max={list.length} label={title} />
            {list.length === 0 && <Empty>Nenhum cuidado aqui ainda.</Empty>}
            <ul className="mt-2">
              {list.map((r) => <CheckRow key={r.id} done={!!r.paid} title={r.name} onToggle={() => tell(toggleRoutine(r.id))}
                actions={<RowActions name={r.name} onEdit={() => setItem(r)} onDelete={() => ask({ title: 'Excluir item?', text: `"${r.name}" sai da rotina.`, confirm: 'Excluir', run: () => tell(deleteRoutine(r.id)) })} />} />)}
            </ul>
          </Section>
        );
      })}

      <Section title="Hidratação" note={`Bater a meta vale +${WATER_REWARD.xp} XP e +${WATER_REWARD.gold} Ouro.`} action={<IconBtn label="Configurar meta de água" onClick={() => setGoal(true)}><Settings2 size={19} /></IconBtn>}>
        <p className="flex items-baseline gap-2"><Droplets size={22} className="self-center text-system" /><span className="font-hud text-4xl font-bold">{num(water.ml)}</span><span className="text-soft">de {num(water.goal)} ml</span></p>
        <div className="my-4"><Bar value={water.ml} max={water.goal} label="Água do dia" thick /></div>
        <p className="mb-3 text-sm text-soft">{water.ml >= water.goal ? 'Meta do dia batida.' : `Faltam ${num(water.goal - water.ml)} ml.`}</p>
        <div className="grid grid-cols-3 gap-2">
          <button className="btn btn-line !px-2" disabled={water.ml === 0} onClick={() => tell(addWater(-250))}><Minus size={16} />250 ml</button>
          <button className="btn !px-2 border-system bg-system text-void hover:bg-[#5ce4ff]" onClick={() => tell(addWater(250))}><Plus size={16} />250 ml</button>
          <button className="btn btn-line !px-2" onClick={() => tell(addWater(500))}><Plus size={16} />500 ml</button>
        </div>
      </Section>

      <Section title="Refeições" note={`+${MEAL_REWARD.xp} XP por refeição feita. As anotações ficam de um dia para o outro.`}>
        <ul>
          {meals.map((m) => (
            <li key={m.id} className="border-b border-line pb-3 last:border-0 last:pb-0">
              <ul><CheckRow done={!!m.paid} title={m.name} onToggle={() => tell(toggleMeal(m.id))}
                actions={<IconBtn label={`Sugestão saudável para ${m.name}`} onClick={() => {
                  const list = SUGGESTIONS[m.name] ?? SUGGESTIONS.Almoço;
                  tell(setMealNote(m.id, list[(list.indexOf(m.note) + 1) % list.length]));
                }}><Sparkles size={18} /></IconBtn>} /></ul>
              <input id={`meal-${m.id}`} aria-label={`O que comer: ${m.name}`} className="field" value={m.note} maxLength={200} placeholder="O que comer? Toque no brilho para uma sugestão" onChange={(e) => tell(setMealNote(m.id, e.target.value))} />
            </li>
          ))}
        </ul>
      </Section>

      <Section className="lg:col-span-2" tone="gold" title="Grimório de Compras" note={`Pendente: ${money(pendingCost)} estimados`} action={<AddBtn onClick={() => setBuy('new')}>Item</AddBtn>}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs label="Filtrar compras" value={filter} onChange={setFilter} options={[['pendentes', 'Pendentes'], ['comprados', 'Comprados']]} />
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" className="size-5 accent-[#d4af37]" checked={s.settings.shoppingToTreasury} onChange={(e) => tell(setShoppingToTreasury(e.target.checked))} />
            Lançar a compra como saída na Tesouraria
          </label>
        </div>
        {shown.length === 0 && <Empty>{filter === 'pendentes' ? 'Nada para comprar.' : 'Nenhuma compra feita ainda.'}</Empty>}
        <ul className="mt-2">
          {shown.map((x) => <CheckRow key={x.id} done={x.bought} title={x.name} onToggle={() => tell(toggleShopping(x.id))}
            detail={<>{x.category}, prioridade {PRIORITY[x.priority].toLowerCase()}, <span className="text-ink">{money(x.cost)}</span></>}
            actions={<RowActions name={x.name} onEdit={() => setBuy(x)} onDelete={() => ask({ title: 'Excluir item?', text: `"${x.name}" sai da lista. Uma saída já lançada continua na Tesouraria.`, confirm: 'Excluir', run: () => tell(deleteShopping(x.id)) })} />} />)}
        </ul>
      </Section>

      {item && <FormModal title={editing ? 'Editar cuidado' : 'Novo cuidado'} onClose={() => setItem(null)}
        initial={{ name: editing?.name ?? '', period: item.period }}
        fields={[{ key: 'name', label: 'Nome' }, { key: 'period', label: 'Período', type: 'select', options: [['manha', 'Manhã'], ['noite', 'Noite']] }]}
        onSubmit={(v) => saveRoutine(editing?.id ?? null, { name: v.name, period: v.period as 'manha' | 'noite' })} />}
      {goal && <FormModal title="Meta de água" onClose={() => setGoal(false)} initial={{ goal: String(water.goal) }}
        fields={[{ key: 'goal', label: 'Meta diária em ml', type: 'int', suggestions: ['2000', '2500', '3000', '3500'] }]}
        onSubmit={(v) => {
          const n = Number(v.goal);
          return n < 250 || n > 10000 ? 'Escolha uma meta entre 250 e 10.000 ml.' : setWaterGoal(n);
        }} />}
      {buy && <FormModal title={b ? 'Editar item' : 'Novo item'} onClose={() => setBuy(null)}
        initial={{ name: b?.name ?? '', category: b?.category ?? 'Skincare', priority: b?.priority ?? 'media', cost: b ? moneyInput(b.cost) : '' }}
        fields={[
          { key: 'name', label: 'Nome' },
          { key: 'category', label: 'Categoria', type: 'select', half: true, options: SHOP_CATEGORIES.map((c) => [c, c]) },
          { key: 'priority', label: 'Prioridade', type: 'select', half: true, options: PRIORITIES.map((p) => [p, PRIORITY[p]]) },
          { key: 'cost', label: 'Custo estimado (R$)', type: 'money' },
        ]}
        onSubmit={(v) => {
          const cost = parseMoney(v.cost);
          if (cost === null) return 'Valor inválido. Use algo como 89,90.';
          return saveShopping(b?.id ?? null, { name: v.name, category: v.category as ShoppingItem['category'], priority: v.priority as ShoppingItem['priority'], cost });
        }} />}
    </div>
  );
}
