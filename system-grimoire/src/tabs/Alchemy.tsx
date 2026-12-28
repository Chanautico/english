import { Droplets, Dumbbell, Leaf, Minus, Moon, Pill, Plus, Settings2, ShowerHead, Sparkles, Sun, Sunset, Undo2, X } from 'lucide-react';
import { useState } from 'react';
import {
  addWater, buyShopping, deleteRoutine, deleteShopping, logFood, removeFood, saveRoutine, saveShopping, setMealNote,
  setNutritionGoals, setWaterGoal, toggleMeal, toggleRoutine, unbuyShopping,
} from '../actions';
import { money, moneyInput, num, parseMoney } from '../format';
import { MEAL_REWARD, nutrition, ROUTINE_REWARD, WATER_REWARD } from '../rules';
import { CARE_KINDS, PRIORITIES, SHOP_CATEGORIES, type CareKind, type Food, type Period, type RoutineItem, type ShoppingItem, type State } from '../schema';
import { tell } from '../store';
import { AddBtn, ask, Bar, CheckRow, Chip, Empty, FormModal, IconBtn, RowActions, Section, Tabs } from '../ui';

const SUGGESTIONS: Record<string, string[]> = {
  Café: ['Ovos mexidos, pão integral e mamão', 'Iogurte natural, aveia e morangos', 'Tapioca com queijo branco e café sem açúcar', 'Panqueca de banana com aveia e ovo'],
  Almoço: ['Arroz, feijão, frango grelhado e salada', 'Peixe assado, batata-doce e brócolis', 'Carne magra, arroz integral, couve e tomate', 'Omelete de legumes com arroz e feijão'],
  Lanche: ['Iogurte natural com banana e aveia', 'Maçã com pasta de amendoim', 'Sanduíche integral de atum', 'Whey com fruta e castanhas'],
  Jantar: ['Sopa de legumes com frango desfiado', 'Omelete com espinafre e salada', 'Salmão ou tilápia com legumes no forno', 'Wrap integral de frango com folhas'],
};
const PERIOD = [['manha', 'Manhã', Sun], ['tarde', 'Pós-Treino / Tarde', Sunset], ['noite', 'Noite', Moon]] as const;
const KIND_ICON: Record<CareKind, typeof Sun> = { Skincare: Sparkles, Suplemento: Pill, Treino: Dumbbell, Higiene: ShowerHead, Hábito: Leaf };
const CATEGORY: Record<ShoppingItem['category'], string> = { Skincare: 'Skincare', Suplemento: 'Suplementos', Mercado: 'Mercado/Dieta', Equipamento: 'Equipamentos' };
/** Valores aproximados, só para agilizar o registro. */
const COMMON: Food[] = [
  { name: 'Ovos cozidos (2 un.)', kcal: 155, protein: 13 },
  { name: 'Frango grelhado (100 g)', kcal: 165, protein: 31 },
  { name: 'Arroz branco (100 g)', kcal: 130, protein: 3 },
  { name: 'Feijão (100 g)', kcal: 76, protein: 5 },
  { name: 'Whey (1 dose)', kcal: 120, protein: 24 },
  { name: 'Banana (1 un.)', kcal: 105, protein: 1 },
  { name: 'Iogurte natural (170 g)', kcal: 105, protein: 6 },
  { name: 'Pão francês (1 un.)', kcal: 150, protein: 4 },
];
const foodPreset = (f: Food) => ({ label: f.name, values: { name: f.name, kcal: f.kcal ? String(f.kcal) : '', protein: f.protein ? String(f.protein) : '' } });
const foodText = (f: Food) => [f.kcal && `${num(f.kcal)} kcal`, f.protein && `${num(f.protein)} g de proteína`].filter(Boolean).join(', ');
const PRIORITY = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };

export function Alchemy({ s }: { s: State }) {
  const { routine, water, meals, shopping } = s.alchemy;
  const [item, setItem] = useState<RoutineItem | { period: Period } | null>(null);
  const [log, setLog] = useState<string | null>(null);
  const [macros, setMacros] = useState(false);
  const [paying, setPaying] = useState<ShoppingItem | null>(null);
  const [category, setCategory] = useState<ShoppingItem['category'] | null>(null);
  const [goal, setGoal] = useState(false);
  const [buy, setBuy] = useState<ShoppingItem | 'new' | null>(null);
  const [filter, setFilter] = useState<'pendentes' | 'comprados'>('pendentes');
  const editing = item && 'id' in item ? item : null;
  const b = buy === 'new' ? null : buy;
  const inCategory = shopping.filter((x) => !category || x.category === category);
  const shown = inCategory
    .filter((x) => x.bought === (filter === 'comprados'))
    .sort((x, y) => PRIORITIES.indexOf(x.priority) - PRIORITIES.indexOf(y.priority));
  const eaten = nutrition(s);
  const { kcalGoal, proteinGoal, recent } = s.alchemy.nutrition;
  const meal = meals.find((m) => m.id === log);
  const pendingCost = inCategory.reduce((t, x) => t + (x.bought ? 0 : x.cost), 0);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="grid items-start gap-4 lg:col-span-2 xl:grid-cols-3">
        {PERIOD.map(([period, title, Icon]) => {
          const list = routine.filter((r) => r.period === period);
          const done = list.filter((r) => r.paid).length;
          return (
            <Section key={period} title={title} action={<AddBtn onClick={() => setItem({ period })}>Item</AddBtn>}
              note={<span className="flex items-center gap-1.5"><Icon size={16} />{done} de {list.length} feitos, +{ROUTINE_REWARD.xp} XP cada</span>}>
              <Bar value={done} max={list.length} label={title} />
              {list.length === 0 && <Empty>Nenhum cuidado aqui ainda.</Empty>}
              <ul className="mt-2">
                {list.map((r) => {
                  const Kind = KIND_ICON[r.kind];
                  return <CheckRow key={r.id} done={!!r.paid} title={r.name} onToggle={() => tell(toggleRoutine(r.id))}
                    detail={<span className="flex items-center gap-1.5"><Kind size={14} className="text-system" />{r.kind}</span>}
                    actions={<RowActions name={r.name} onEdit={() => setItem(r)} onDelete={() => ask({ title: 'Excluir item?', text: `"${r.name}" sai da rotina.`, confirm: 'Excluir', run: () => tell(deleteRoutine(r.id)) })} />} />;
                })}
              </ul>
            </Section>
          );
        })}
      </div>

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

      <Section title="Plano Alimentar" note={`+${MEAL_REWARD.xp} XP por refeição feita. O plano fica de um dia para o outro; o que você comeu zera.`}
        action={<IconBtn label="Configurar metas de calorias e proteína" onClick={() => setMacros(true)}><Settings2 size={19} /></IconBtn>}>
        {kcalGoal || proteinGoal ? (
          <div className="mb-3 grid gap-3 sm:grid-cols-2">
            {([['Calorias', eaten.kcal, kcalGoal, 'kcal', 'gold'], ['Proteína', eaten.protein, proteinGoal, 'g', 'system']] as const).map(([label, value, max, unit, tone]) => max ? (
              <div key={label}>
                <p className="mb-1.5 flex justify-between gap-2 text-sm"><b>{label}</b><span>{num(value)} / {num(max)} {unit}</span></p>
                <Bar value={value} max={max} tone={tone} label={`${label} do dia`} />
                {value > max && label === 'Calorias' && <p className="mt-1 text-sm text-soft">{num(value - max)} kcal acima da meta</p>}
                {value >= max && label === 'Proteína' && <p className="mt-1 text-sm text-gain">Meta batida</p>}
              </div>
            ) : null)}
          </div>
        ) : (
          <button className="btn btn-line mb-2 w-full text-sm" onClick={() => setMacros(true)}>Definir meta de calorias ou proteína</button>
        )}
        <ul>
          {meals.map((m) => (
            <li key={m.id} className="border-b border-line pb-3 last:border-0 last:pb-0">
              <ul><CheckRow done={!!m.paid} title={m.name} onToggle={() => tell(toggleMeal(m.id))}
                actions={<><IconBtn label={`Sugestão saudável para ${m.name}`} onClick={() => {
                  const list = SUGGESTIONS[m.name] ?? SUGGESTIONS.Almoço;
                  tell(setMealNote(m.id, list[(list.indexOf(m.note) + 1) % list.length]));
                }}><Sparkles size={18} /></IconBtn>
                <button className="btn btn-line !px-3 text-sm" aria-label={`Registrar o que comi: ${m.name}`} onClick={() => setLog(m.id)}><Plus size={16} />Comi</button></>} /></ul>
              <input id={`meal-${m.id}`} aria-label={`Plano: ${m.name}`} className="field" value={m.note} maxLength={200} placeholder="Plano para esta refeição" onChange={(e) => tell(setMealNote(m.id, e.target.value))} />
              {m.foods.length > 0 && <ul className="mt-1.5 border-l-2 border-system/40 pl-3">
                {m.foods.map((f) => (
                  <li key={f.id} className="flex items-center gap-2 text-[15px]"><span className="min-w-0 flex-1 leading-snug break-words">{f.name}{foodText(f) && <span className="block text-sm text-soft">{foodText(f)}</span>}</span>
                    <IconBtn label={`Remover ${f.name}`} onClick={() => tell(removeFood(m.id, f.id))}><X size={16} /></IconBtn></li>
                ))}
              </ul>}
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="gold" className="lg:col-span-2" title="Grimório de Compras" note="Sua lista de desejos de saúde" action={<AddBtn onClick={() => setBuy('new')}>Item</AddBtn>}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div><p className="text-sm text-soft">Total estimado que falta{category && ` em ${CATEGORY[category]}`}</p><p className="font-hud text-3xl font-bold">{money(pendingCost)}</p></div>
          <div className="w-full sm:w-72"><Tabs label="Situação" value={filter} onChange={setFilter} options={[['pendentes', 'Faltam'], ['comprados', 'Comprados']]} /></div>
        </div>
        <div role="group" aria-label="Filtrar por categoria" className="mt-3 flex flex-wrap gap-2">
          <Chip on={!category} onClick={() => setCategory(null)}>Todas</Chip>
          {SHOP_CATEGORIES.map((c) => <Chip key={c} on={category === c} onClick={() => setCategory(c)}>{CATEGORY[c]}</Chip>)}
        </div>
        {shown.length === 0 && <Empty>{filter === 'pendentes' ? 'Nada para comprar aqui.' : 'Nenhuma compra feita aqui ainda.'}</Empty>}
        <ul className="mt-2 grid gap-x-8 lg:grid-cols-2">
          {shown.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center gap-x-1 border-b border-line py-2">
              <div className="min-w-44 flex-1"><p className="font-medium break-words">{x.name}</p><p className="text-sm text-soft">{CATEGORY[x.category]}, prioridade {PRIORITY[x.priority].toLowerCase()}, <span className="text-ink">{money(x.cost)}</span>{x.txId && ', na Tesouraria'}</p></div>
              <span className="ml-auto flex items-center"><RowActions name={x.name} onEdit={x.bought ? undefined : () => setBuy(x)} onDelete={() => ask({ title: 'Excluir item?', text: `"${x.name}" sai da lista. Uma saída já lançada continua na Tesouraria.`, confirm: 'Excluir', run: () => tell(deleteShopping(x.id)) })} />
                {x.bought ? <button className="btn btn-line !px-3 text-sm" onClick={() => tell(unbuyShopping(x.id))}><Undo2 size={16} />Desfazer</button>
                  : <button className="btn btn-rim !px-3" aria-label={`Comprei ${x.name}`} onClick={() => setPaying(x)}>Comprei</button>}</span>
            </li>
          ))}
        </ul>
      </Section>

      {meal && <FormModal title={`O que comi: ${meal.name}`} submit="Registrar" onClose={() => setLog(null)} initial={{ name: '', kcal: '', protein: '' }}
        presets={[{ title: 'Recentes', items: recent.map(foodPreset) }, { title: 'Comuns (valores aproximados)', items: COMMON.filter((c) => !recent.some((x) => x.name === c.name)).map(foodPreset) }]}
        fields={[
          { key: 'name', label: 'Alimento' },
          { key: 'kcal', label: 'Calorias (kcal)', type: 'int', half: true, optional: true },
          { key: 'protein', label: 'Proteína (g)', type: 'int', half: true, optional: true },
        ]}
        onSubmit={(v) => logFood(meal.id, { name: v.name, kcal: Number(v.kcal) || 0, protein: Number(v.protein) || 0 })} />}
      {macros && <FormModal title="Metas do dia" onClose={() => setMacros(false)} initial={{ kcal: kcalGoal ? String(kcalGoal) : '', protein: proteinGoal ? String(proteinGoal) : '' }}
        fields={[
          { key: 'kcal', label: 'Calorias (kcal)', type: 'int', half: true, optional: true },
          { key: 'protein', label: 'Proteína (g)', type: 'int', half: true, optional: true, hint: 'Vazio = sem meta' },
        ]}
        onSubmit={(v) => setNutritionGoals(Number(v.kcal) || null, Number(v.protein) || null)} />}
      {paying && <FormModal title="Comprei!" submit="Confirmar compra" onClose={() => setPaying(null)}
        initial={{ cost: moneyInput(paying.cost), tx: s.settings.shoppingToTreasury ? '1' : '' }}
        fields={[
          { key: 'cost', label: `Quanto custou ${paying.name}? (R$)`, type: 'money' },
          { key: 'tx', label: 'Lançar como Saída na Tesouraria', type: 'check', hint: 'Desconta do seu saldo com a data de hoje.' },
        ]}
        onSubmit={(v) => {
          const cost = parseMoney(v.cost);
          return cost === null ? 'Valor inválido. Use algo como 89,90.' : buyShopping(paying.id, cost, v.tx === '1');
        }} />}
      {item && <FormModal title={editing ? 'Editar cuidado' : 'Novo cuidado'} onClose={() => setItem(null)}
        initial={{ name: editing?.name ?? '', period: item.period, kind: editing?.kind ?? 'Skincare' }}
        fields={[{ key: 'name', label: 'Nome' }, { key: 'period', label: 'Período', type: 'select', half: true, options: PERIOD.map(([k, t]) => [k, t]) }, { key: 'kind', label: 'Tipo de cuidado', type: 'select', half: true, options: CARE_KINDS.map((k) => [k, k]) }]}
        onSubmit={(v) => saveRoutine(editing?.id ?? null, { name: v.name, period: v.period as Period, kind: v.kind as CareKind })} />}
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
          { key: 'category', label: 'Categoria', type: 'select', half: true, options: SHOP_CATEGORIES.map((c) => [c, CATEGORY[c]]) },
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
