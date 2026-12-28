import type { CareProfile, ShoppingItem, SkinType } from './schema';

export type Category = ShoppingItem['category'];
export const CATEGORY: Record<Category, string> = {
  Limpeza: 'Limpeza', Hidratação: 'Hidratação', 'Protetor Solar': 'Protetor Solar', Tratamento: 'Tratamento',
  'Cabelo/Barba': 'Cabelo/Barba', Suplemento: 'Suplementos', Mercado: 'Mercado/Dieta', Equipamento: 'Equipamentos', Skincare: 'Skincare',
};
export const CATALOG_CATEGORIES = ['Limpeza', 'Hidratação', 'Protetor Solar', 'Tratamento', 'Cabelo/Barba', 'Suplemento'] as const;

export interface Product {
  name: string;
  category: (typeof CATALOG_CATEGORIES)[number];
  /** centavos; estimativa de dezembro de 2026, não é preço de loja */
  price: number;
  /** vazio = todas as peles */
  skin: SkinType[];
  profile: CareProfile | 'unissex';
  /** termos extras para a busca */
  tags: string;
}

const p = (category: Product['category'], name: string, reais: number, skin: SkinType[], profile: Product['profile'], tags = ''): Product =>
  ({ name, category, price: Math.round(reais * 100), skin, profile, tags });

export const CATALOG: Product[] = [
  p('Limpeza', 'CeraVe Gel de Limpeza Pele Normal a Oleosa 454 g', 99.9, ['oleosa', 'mista'], 'unissex', 'sabonete facial espumante'),
  p('Limpeza', 'Principia GL-01 Gel de Limpeza 500 g', 69, ['oleosa', 'mista'], 'unissex', 'sabonete facial'),
  p('Limpeza', 'La Roche-Posay Effaclar Concentrado Gel 300 g', 139.9, ['oleosa'], 'unissex', 'sabonete facial acne cravos'),
  p('Limpeza', 'Principia GL-03 Gel de Limpeza Pele Sensível 350 g', 54, [], 'unissex', 'sabonete facial suave'),
  p('Limpeza', 'Dermotivin Soft Espuma de Limpeza 130 ml', 79.9, ['mista', 'seca'], 'unissex', 'sabonete facial'),
  p('Limpeza', 'CeraVe Loção de Limpeza Hidratante 200 ml', 74.9, ['seca'], 'unissex', 'sabonete facial ceramidas'),
  p('Limpeza', 'Cetaphil Loção de Limpeza 300 ml', 84.9, ['seca', 'mista'], 'unissex', 'sabonete facial sensível'),
  p('Limpeza', 'Bioderma Sensibio H2O Água Micelar 500 ml', 119.9, [], 'unissex', 'demaquilante maquiagem sensível'),
  p('Limpeza', 'Garnier Água Micelar Antioleosidade com Vitamina C', 36.8, ['oleosa', 'mista'], 'unissex', 'demaquilante maquiagem'),
  p('Limpeza', 'Nivea Água Micelar 7 em 1 200 ml', 32.9, [], 'unissex', 'demaquilante maquiagem'),
  p('Limpeza', 'Bioderma Sensibio Óleo Micelar Demaquilante 150 ml', 89.9, ['seca', 'mista'], 'feminino', 'cleansing oil maquiagem'),
  p('Limpeza', 'Bioderma Sensibio H2O Eye Bifásico 125 ml', 105.9, [], 'feminino', 'demaquilante olhos rímel prova d água'),

  p('Hidratação', 'Neutrogena Hydro Boost Water Gel 50 g', 54.9, ['oleosa', 'mista'], 'unissex', 'hidratante facial ácido hialurônico'),
  p('Hidratação', 'Granado Hidratante Facial Antioleosidade 50 g', 58.5, ['oleosa'], 'unissex', 'gel'),
  p('Hidratação', 'Isdin Acniben Hidratante 40 ml', 109.9, ['oleosa'], 'unissex', 'acne gel creme'),
  p('Hidratação', 'CeraVe Loção Hidratante 473 ml', 99.9, ['mista', 'seca'], 'unissex', 'corpo rosto ceramidas'),
  p('Hidratação', 'CeraVe Creme Hidratante 454 g', 109.9, ['seca'], 'unissex', 'corpo rosto ceramidas'),
  p('Hidratação', 'Cetaphil Creme Hidratante 453 g', 129.9, ['seca'], 'unissex', 'corpo rosto sensível'),
  p('Hidratação', 'Nivea Creme Lata 145 g', 29.9, ['seca'], 'unissex', 'corpo barato'),

  p('Protetor Solar', 'La Roche-Posay Anthelios Airlicium FPS 80', 79.9, ['oleosa', 'mista'], 'unissex', 'toque seco antioleosidade'),
  p('Protetor Solar', 'La Roche-Posay Anthelios UVMune 400 FPS 60', 109.9, [], 'unissex', 'fluido'),
  p('Protetor Solar', 'Isdin Fusion Water 5 Stars FPS 60 50 ml', 99.9, [], 'unissex', 'fluido leve'),
  p('Protetor Solar', 'Episol Sec OC FPS 60', 85.9, ['oleosa'], 'unissex', 'mantecorp toque seco'),
  p('Protetor Solar', 'Neutrogena Sun Fresh Facial FPS 70', 54.9, ['oleosa', 'mista'], 'unissex', 'toque seco'),
  p('Protetor Solar', 'Nivea Sun Toque Seco FPS 50 200 ml', 49.9, [], 'unissex', 'corpo praia'),

  p('Tratamento', 'Principia Vitamina C-10 Sérum', 59, [], 'unissex', 'antioxidante manchas'),
  p('Tratamento', 'Principia NC-10 Niacinamida Sérum', 49.9, ['oleosa', 'mista'], 'unissex', 'poros oleosidade'),
  p('Tratamento', 'Creamy Vitamina C 10% Sérum', 79.9, [], 'unissex', 'antioxidante manchas'),
  p('Tratamento', 'Creamy Ácido Salicílico 30 ml', 69.9, ['oleosa', 'mista'], 'unissex', 'acne cravos noite'),
  p('Tratamento', 'Garnier Uniform & Matte Vitamina C Sérum', 44.9, ['oleosa', 'mista'], 'unissex', 'manchas barato'),
  p('Tratamento', 'Payot Complexo Vitamina C 30 ml', 64.9, [], 'unissex', 'sérum manchas'),
  p('Tratamento', "L'Oréal Paris Revitalift Hialurônico Sérum 30 ml", 89.9, ['seca', 'mista'], 'unissex', 'ácido hialurônico hidratação'),
  p('Tratamento', 'Vichy Liftactiv Supreme Vitamina C', 231.3, [], 'unissex', 'sérum antioxidante'),

  p('Cabelo/Barba', 'Granado Balm Pós-Barba 60 ml', 77.5, [], 'masculino', 'pós barba'),
  p('Cabelo/Barba', 'Nivea Men Deep Comfort Loção Pós-Barba 100 ml', 29.9, [], 'masculino', 'pós barba'),
  p('Cabelo/Barba', 'Bozzano Bálsamo Pós-Barba Hidratação 100 g', 33.7, [], 'masculino', 'pós barba'),
  p('Cabelo/Barba', 'Gillette Mach3 Carga 4 unidades', 52.9, [], 'masculino', 'lâmina barbear'),
  p('Cabelo/Barba', 'Clear Men Shampoo Anticaspa 400 ml', 34.9, [], 'masculino', 'cabelo'),
  p('Cabelo/Barba', 'Head & Shoulders Shampoo Anticaspa 400 ml', 36.9, [], 'unissex', 'cabelo'),
  p('Cabelo/Barba', 'Elseve Reparação Total 5 Shampoo 400 ml', 29.9, [], 'unissex', 'cabelo danificado loreal'),
  p('Cabelo/Barba', 'Lola Meu Cacho Minha Vida Máscara 450 g', 44.9, [], 'unissex', 'cabelo cacheado creme'),

  p('Suplemento', 'Max Titanium Creatina 300 g', 79.9, [], 'unissex', 'monohidratada'),
  p('Suplemento', 'Growth Creatina 250 g', 59.9, [], 'unissex', 'monohidratada'),
  p('Suplemento', 'Integralmédica Creatina 300 g', 89.9, [], 'unissex', 'monohidratada'),
  p('Suplemento', 'Max Titanium Whey Concentrado 900 g', 142.9, [], 'unissex', 'proteína protein'),
  p('Suplemento', 'Sundown Ômega 3 1000 mg 120 cápsulas', 99.9, [], 'unissex', 'óleo de peixe'),
  p('Suplemento', 'Lavitan Homem 60 comprimidos', 29.9, [], 'masculino', 'multivitamínico cimed'),
  p('Suplemento', 'Lavitan Mulher 60 comprimidos', 29.9, [], 'feminino', 'multivitamínico cimed'),
];

const fold = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Todas as palavras precisam aparecer, sem ligar para acento, ordem ou maiúsculas. */
export function searchCatalog(query: string, category: Category | null) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return CATALOG.filter((x) => {
    const text = fold(`${x.name} ${x.category} ${x.tags} ${x.skin.length ? `pele ${x.skin.join(' ')}` : ''}`);
    return (!category || x.category === category) && words.every((w) => text.includes(w));
  });
}
export const suits = (x: Product, profile: CareProfile | null, skin: SkinType | null) =>
  (!profile || x.profile === 'unissex' || x.profile === profile) && (!skin || !x.skin.length || x.skin.includes(skin));

export const mercadoLivre = (q: string) => `https://lista.mercadolivre.com.br/${encodeURIComponent(q.trim().replace(/[\s/]+/g, '-'))}`;
export const googleShopping = (q: string) => `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q.trim())}`;

/** Só http(s): um backup adulterado não consegue injetar outro tipo de link. */
export function safeUrl(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null;
  } catch {
    return null;
  }
}
