import type { DietFocus } from './schema';

export const FOCUS: Record<DietFocus, { label: string; tip: string }> = {
  emagrecer: { label: 'Emagrecer', tip: 'Proteína e legumes em todas as refeições seguram a fome.' },
  manter: { label: 'Manter', tip: 'Metade do prato de salada e legumes, o resto dividido entre grãos e proteína.' },
  ganhar: { label: 'Ganhar Massa', tip: 'Mais arroz, aveia e batata, com proteína em cada refeição.' },
};
export const SLOTS = ['Café', 'Almoço', 'Lanche', 'Jantar'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_LABEL: Record<Slot, string> = { Café: 'Café da Manhã', Almoço: 'Almoço', Lanche: 'Lanche', Jantar: 'Jantar' };

/** Embalagem comum no mercado e preço médio estimado, em reais. */
const INGREDIENTS = {
  ovos: ['Ovos (dúzia)', 13], aveia: ['Aveia em flocos (500 g)', 9], banana: ['Banana (1 kg)', 7], leite: ['Leite (1 L)', 6],
  iogurte: ['Iogurte natural (500 g)', 9], paoIntegral: ['Pão integral (pacote)', 10], queijo: ['Queijo minas frescal (250 g)', 14],
  mamao: ['Mamão (unidade)', 7], arroz: ['Arroz (1 kg)', 7], feijao: ['Feijão (1 kg)', 8], frango: ['Peito de frango (1 kg)', 22],
  patinho: ['Patinho moído (500 g)', 22], alface: ['Alface (pé)', 4], tomate: ['Tomate (500 g)', 5], batataDoce: ['Batata-doce (1 kg)', 6],
  brocolis: ['Brócolis (maço)', 8], cenoura: ['Cenoura (500 g)', 4], repolho: ['Repolho (unidade)', 5], abobora: ['Abóbora (1 kg)', 6],
  cebola: ['Cebola (500 g)', 4], sardinha: ['Sardinha em lata', 7], atum: ['Atum em lata', 9], macarrao: ['Macarrão (500 g)', 5],
  maca: ['Maçã (1 kg)', 12], amendoim: ['Pasta de amendoim', 18], tapioca: ['Goma de tapioca (500 g)', 8], cuscuz: ['Flocão de milho (500 g)', 4],
} as const satisfies Record<string, readonly [string, number]>;
type IngredientKey = keyof typeof INGREDIENTS;

export interface Meal {
  slot: Slot;
  name: string;
  focus: DietFocus[];
  /** Valores aproximados por porção */
  kcal: number;
  protein: number;
  how: string;
  ingredients: { name: string; cost: number }[];
}
const meal = (slot: Slot, name: string, focus: string, kcal: number, protein: number, how: string, keys: IngredientKey[]): Meal => ({
  slot, name, kcal, protein, how,
  focus: [...focus].map((c) => ({ e: 'emagrecer', m: 'manter', g: 'ganhar' }) [c] as DietFocus),
  ingredients: keys.map((k) => ({ name: INGREDIENTS[k][0], cost: INGREDIENTS[k][1] * 100 })),
});

/** e = emagrecer, m = manter, g = ganhar massa */
export const MEALS: Meal[] = [
  meal('Café', 'Ovos mexidos com pão integral', 'emg', 290, 19, '2 ovos na frigideira antiaderente e 2 fatias de pão.', ['ovos', 'paoIntegral']),
  meal('Café', 'Iogurte com mamão e aveia', 'em', 245, 10, '1 copo de iogurte, 1 fatia de mamão e 2 colheres de aveia.', ['iogurte', 'mamao', 'aveia']),
  meal('Café', 'Tapioca com queijo branco', 'em', 230, 7, '3 colheres de goma na frigideira e 1 fatia de queijo.', ['tapioca', 'queijo']),
  meal('Café', 'Mingau de aveia com banana', 'mg', 380, 13, '4 colheres de aveia em 1 copo de leite, 5 minutos no fogo baixo. Banana por cima.', ['aveia', 'leite', 'banana']),
  meal('Café', 'Cuscuz com ovo', 'mg', 365, 18, 'Hidrate o flocão, cozinhe no vapor e sirva com 2 ovos.', ['cuscuz', 'ovos']),
  meal('Café', 'Vitamina de banana, aveia e amendoim', 'g', 665, 22, 'Bata 300 ml de leite, 2 bananas, 4 colheres de aveia e 1 de pasta de amendoim.', ['leite', 'banana', 'aveia', 'amendoim']),

  meal('Almoço', 'Arroz, feijão, frango e salada', 'emg', 450, 45, '3 colheres de arroz, 1 concha de feijão, 1 filé grelhado e salada à vontade.', ['arroz', 'feijao', 'frango', 'alface', 'tomate']),
  meal('Almoço', 'Frango com batata-doce e brócolis', 'eg', 420, 50, 'Tudo na mesma assadeira, com azeite e sal, por 35 minutos.', ['frango', 'batataDoce', 'brocolis']),
  meal('Almoço', 'Omelete de legumes com feijão', 'em', 350, 26, '3 ovos com cenoura ralada e tomate, e 1 concha de feijão.', ['ovos', 'cenoura', 'tomate', 'feijao']),
  meal('Almoço', 'Carne moída com arroz, feijão e cenoura', 'mg', 550, 42, 'Refogue a carne com cebola e cenoura. Rende marmita para 3 dias.', ['patinho', 'arroz', 'feijao', 'cenoura', 'cebola']),
  meal('Almoço', 'Macarrão com sardinha e tomate', 'mg', 545, 33, '100 g de massa, 1 lata de sardinha e molho de tomate fresco. Pronto em 15 minutos.', ['macarrao', 'sardinha', 'tomate', 'cebola']),

  meal('Lanche', 'Iogurte com banana e aveia', 'emg', 290, 10, '1 copo de iogurte, 1 banana picada e 2 colheres de aveia.', ['iogurte', 'banana', 'aveia']),
  meal('Lanche', 'Maçã com pasta de amendoim', 'em', 175, 4, '1 maçã em fatias e 1 colher de pasta de amendoim.', ['maca', 'amendoim']),
  meal('Lanche', 'Ovos cozidos e uma fruta', 'em', 235, 13, 'Cozinhe 6 ovos de uma vez e guarde na geladeira. Coma 2 com a fruta.', ['ovos', 'maca']),
  meal('Lanche', 'Sanduíche de atum', 'mg', 280, 30, '2 fatias de pão, 1 lata de atum escorrida, tomate e alface.', ['paoIntegral', 'atum', 'tomate', 'alface']),
  meal('Lanche', 'Sanduíche de frango com queijo', 'g', 365, 38, 'Frango desfiado do almoço, 1 fatia de queijo e 2 de pão.', ['paoIntegral', 'frango', 'queijo']),

  meal('Jantar', 'Sopa de abóbora e cenoura com frango', 'em', 260, 34, 'Cozinhe tudo junto, bata os legumes e devolva o frango desfiado. Congela bem.', ['abobora', 'cenoura', 'frango', 'cebola']),
  meal('Jantar', 'Omelete com salada', 'em', 270, 20, '3 ovos e um prato cheio de alface e tomate.', ['ovos', 'alface', 'tomate']),
  meal('Jantar', 'Arroz, feijão, ovo e repolho refogado', 'emg', 400, 22, 'Use o arroz e o feijão do almoço, 2 ovos e repolho com cebola.', ['arroz', 'feijao', 'ovos', 'repolho', 'cebola']),
  meal('Jantar', 'Cuscuz com ovo e sardinha', 'mg', 465, 31, 'Cuscuz no vapor, 1 ovo e 1 lata de sardinha.', ['cuscuz', 'ovos', 'sardinha']),
  meal('Jantar', 'Escondidinho de batata-doce com carne', 'g', 645, 51, 'Purê de batata-doce, carne moída refogada e queijo por cima. 15 minutos no forno.', ['batataDoce', 'patinho', 'queijo', 'cebola']),
];
export const mealsFor = (slot: Slot, focus: DietFocus) => MEALS.filter((m) => m.slot === slot && m.focus.includes(focus));
