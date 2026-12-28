import { Droplets, Dumbbell, Leaf, Minus, Moon, Pill, Plus, Settings2, ShowerHead, Sparkles, Sun, Sunset, X } from 'lucide-react';
import { useState } from 'react';
import {
  addWater, deleteRoutine, logFood, removeFood, saveRoutine, setMealNote,
  setNutritionGoals, setWaterGoal, toggleMeal, toggleRoutine,
} from '../actions';
import { Cart } from '../Cart';
import { GuidedRoutine } from '../GuidedRoutine';
import type { Category } from '../catalog';
import { num } from '../format';
import { MEAL_REWARD, nutrition, ROUTINE_REWARD, WATER_REWARD } from '../rules';
import { CARE_KINDS, type CareKind, type Food, type Period, type RoutineItem, type State } from '../schema';
import { tell } from '../store';
import { AddBtn, ask, Bar, CheckRow, Empty, FormModal, IconBtn, RowActions, Section } from '../ui';

const SUGGESTIONS: Record<string, string[]> = {
  Café: ['Ovos mexidos, pão integral e mamão', 'Iogurte natural, aveia e morangos', 'Tapioca com queijo branco e café sem açúcar', 'Panqueca de banana com aveia e ovo'],
  Almoço: ['Arroz, feijão, frango grelhado e salada', 'Peixe assado, batata-doce e brócolis', 'Carne magra, arroz integral, couve e tomate', 'Omelete de legumes com arroz e feijão'],
  Lanche: ['Iogurte natural com banana e aveia', 'Maçã com pasta de amendoim', 'Sanduíche integral de atum', 'Whey com fruta e castanhas'],
  Jantar: ['Sopa de legumes com frango desfiado', 'Omelete com espinafre e salada', 'Salmão ou tilápia com legumes no forno', 'Wrap integral de frango com folhas'],
};
const PERIOD = [['manha', 'Outros Cuidados da Manhã', Sun], ['tarde', 'Pós-Treino / Tarde', Sunset], ['noite', 'Outros Cuidados da Noite', Moon]] as const;
const KIND_ICON: Record<CareKind, typeof Sun> = { Skincare: Sparkles, Suplemento: Pill, Treino: Dumbbell, Higiene: ShowerHead, Hábito: Leaf };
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

export function Alchemy({ s }: { s: State }) {
  const { routine, water, meals } = s.alchemy;
  const [item, setItem] = useState<RoutineItem | { period: Period } | null>(null);
  const [log, setLog] = useState<string | null>(null);
  const [macros, setMacros] = useState(false);
  /** Busca pedida pela rotina guiada; n novo recria o carrinho já filtrado */
  const [seek, setSeek] = useState<{ category: Category | null; query: string; n: number }>({ category: null, query: '', n: 0 });
  const showProducts = (category: Category, query: string) => {
    setSeek((o) => ({ category, query, n: o.n + 1 }));
    requestAnimationFrame(() => document.getElementById('carrinho-topo')?.scrollIntoView({ behavior: 'smooth' }));
  };
  const [goal, setGoal] = useState(false);
  const editing = item && 'id' in item ? item : null;
  const eaten = nutrition(s);
  const { kcalGoal, proteinGoal, recent } = s.alchemy.nutrition;
  const meal = meals.find((m) => m.id === log);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <GuidedRoutine s={s} onProducts={showProducts} />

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

      <Cart key={seek.n} s={s} start={seek} />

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
      {item && <FormModal title={editing ? 'Editar cuidado' : 'Novo cuidado'} onClose={() => setItem(null)}
        initial={{ name: editing?.name ?? '', period: item.period, kind: editing?.kind ?? 'Hábito' }}
        fields={[{ key: 'name', label: 'Nome' }, { key: 'period', label: 'Período', type: 'select', half: true, options: [['manha', 'Manhã'], ['tarde', 'Pós-Treino / Tarde'], ['noite', 'Noite']] }, { key: 'kind', label: 'Tipo de cuidado', type: 'select', half: true, options: CARE_KINDS.map((k) => [k, k]) }]}
        onSubmit={(v) => saveRoutine(editing?.id ?? null, { name: v.name, period: v.period as Period, kind: v.kind as CareKind })} />}
      {goal && <FormModal title="Meta de água" onClose={() => setGoal(false)} initial={{ goal: String(water.goal) }}
        fields={[{ key: 'goal', label: 'Meta diária em ml', type: 'int', suggestions: ['2000', '2500', '3000', '3500'] }]}
        onSubmit={(v) => {
          const n = Number(v.goal);
          return n < 250 || n > 10000 ? 'Escolha uma meta entre 250 e 10.000 ml.' : setWaterGoal(n);
        }} />}
    </div>
  );
}
