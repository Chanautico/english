import { Check, ClipboardPen, ShoppingBasket, Utensils } from 'lucide-react';
import { useState } from 'react';
import { addIngredients, logFood, setDietFocus, setMealNote } from './actions';
import { money, num } from './format';
import { FOCUS, mealsFor, SLOT_LABEL, SLOTS, type Slot } from './meals';
import { DIET_FOCUS, type State } from './schema';
import { tell } from './store';
import { Chip, Section, Tabs } from './ui';

export function MealSuggester({ s, slot, onSlot }: { s: State; slot: Slot; onSlot: (slot: Slot) => void }) {
  const { focus } = s.alchemy.nutrition;
  const [all, setAll] = useState(false);
  const options = mealsFor(slot, focus);
  const plan = s.alchemy.meals.find((m) => m.name === slot);
  const cart = new Set(s.alchemy.shopping.filter((x) => !x.bought).map((x) => x.name));
  return (
    <Section className="lg:col-span-2" title="Sugestor de Refeições" note="Simples, saudável e barato. Escolha seu foco e a refeição.">
      <div id="sugestor" className="scroll-mt-32" />
      <Tabs label="Foco da alimentação" value={focus} onChange={(f) => tell(setDietFocus(f))} options={DIET_FOCUS.map((f) => [f, FOCUS[f].label])} />
      <p className="mt-2 text-sm text-soft">{FOCUS[focus].tip}</p>
      <div role="group" aria-label="Refeição" className="mt-3 flex flex-wrap gap-2">
        {SLOTS.map((x) => <Chip key={x} on={slot === x} onClick={() => onSlot(x)}>{SLOT_LABEL[x]}</Chip>)}
      </div>
      <ul key={slot + focus} className="page-in mt-4 grid gap-3 lg:grid-cols-3">
        {(all ? options : options.slice(0, 3)).map((m) => {
          const missing = m.ingredients.filter((i) => !cart.has(i.name));
          return (
            <li key={m.name} className="inner flex flex-col p-4">
              <p className="text-[17px] leading-tight font-semibold">{m.name}</p>
              <p className="mt-0.5 text-sm"><span className="text-gold">~{num(m.kcal)} kcal</span>, <span className="text-system">{m.protein} g de proteína</span></p>
              <p className="mt-1.5 leading-snug">{m.how}</p>
              <p className="mt-1.5 text-sm leading-snug text-soft">{m.ingredients.map((i) => i.name).join(', ')}. Compra: ~{money(m.ingredients.reduce((t, i) => t + i.cost, 0))}, rende vários dias.</p>
              <span className="h-3" />
              <button className={`btn mt-auto w-full !px-2 text-[15px] ${missing.length ? 'btn-rim' : 'btn-line'}`} onClick={() => tell(addIngredients(m.ingredients))}>
                {missing.length ? <><ShoppingBasket size={18} className="shrink-0" /><span className="leading-tight">+ Adicionar ingredientes à Lista de Compras</span></> : <><Check size={18} className="text-gain" />Ingredientes no carrinho</>}
              </button>
              {plan && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button className="btn btn-line !px-2 text-sm" disabled={plan.note === m.name} onClick={() => tell(setMealNote(plan.id, m.name))}><ClipboardPen size={16} />{plan.note === m.name ? 'No plano' : 'Pôr no plano'}</button>
                  <button className="btn btn-line !px-2 text-sm" onClick={() => tell(logFood(plan.id, { name: m.name, kcal: m.kcal, protein: m.protein }))}><Utensils size={16} />Comi isso</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {options.length > 3 && <button className="btn btn-line mt-3 w-full text-sm" onClick={() => setAll(!all)}>{all ? 'Mostrar menos' : `Ver mais ${options.length - 3} ${options.length === 4 ? 'opção' : 'opções'}`}</button>}
      <p className="mt-4 text-sm text-soft">Valores aproximados por porção. Não substitui nutricionista, principalmente com diabetes, gravidez, alergias ou outra condição de saúde.</p>
    </Section>
  );
}
