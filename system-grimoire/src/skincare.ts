import type { Category } from './catalog';
import type { CareKind, CareProfile, Period, SkinType } from './schema';

export interface Step {
  id: string;
  title: string;
  /** Como aplicar, em uma ou duas linhas */
  how: string;
  /** O que escolher para o tipo de pele */
  pick: string;
  search: string;
  routine: { name: string; period: Period; kind: CareKind };
  products: { category: Category; query: string };
}
export const SKIN: Record<SkinType, string> = { oleosa: 'Oleosa', mista: 'Mista', seca: 'Seca' };

const PICK: Record<string, Record<SkinType | 'nenhuma', string>> = {
  limpeza: {
    oleosa: 'Gel de limpeza. Com ácido salicílico, ajuda nos cravos.',
    mista: 'Gel ou espuma suave, que limpe a testa sem repuxar as bochechas.',
    seca: 'Loção ou creme de limpeza, sem espuma forte.',
    nenhuma: 'Na dúvida, um gel suave e sem perfume serve para começar.',
  },
  tratamento: {
    oleosa: 'Niacinamida para oleosidade e poros, ou vitamina C em sérum leve.',
    mista: 'Vitamina C de manhã. Niacinamida, se a testa brilhar muito.',
    seca: 'Vitamina C com ácido hialurônico, em sérum mais hidratante.',
    nenhuma: 'Comece só com vitamina C a 10%. Um ativo novo por vez.',
  },
  hidratacao: {
    oleosa: 'Gel ou gel-creme oil-free. Pele oleosa também precisa hidratar.',
    mista: 'Gel-creme no rosto todo, reforçando as áreas secas.',
    seca: 'Creme mais denso, com ceramidas.',
    nenhuma: 'Gel para pele que brilha, creme para pele que repuxa.',
  },
  protecao: {
    oleosa: 'Toque seco ou "oil control".',
    mista: 'Fluido leve de toque seco.',
    seca: 'Fluido ou creme hidratante com FPS.',
    nenhuma: 'O melhor é aquele que você aguenta usar todos os dias.',
  },
};

/** Os cinco passos na ordem de uso, ajustados ao perfil e ao tipo de pele. */
export function guide(profile: CareProfile, skin: SkinType | null): Step[] {
  const man = profile === 'masculino';
  const s = skin ?? 'nenhuma';
  const search = (topic: string, withSkin = true) => `skincare ${profile} ${topic}${withSkin && skin ? ` pele ${skin}` : ''} iniciante passo a passo`;
  return [
    {
      id: 'limpeza', title: 'Limpeza', pick: PICK.limpeza[s],
      how: man
        ? 'Molhe o rosto, massageie por uns 30 segundos, inclusive na barba, e enxágue com água fria ou morna. De manhã e à noite.'
        : 'Molhe o rosto, massageie por uns 30 segundos e enxágue com água fria ou morna. De manhã e à noite, sempre depois de tirar a maquiagem.',
      search: search('limpeza facial sabonete'), routine: { name: 'Limpeza facial', period: 'manha', kind: 'Skincare' }, products: { category: 'Limpeza', query: '' },
    },
    {
      id: 'tratamento', title: 'Tratamento', pick: PICK.tratamento[s],
      how: `De manhã, com a pele seca, aplique 3 a 4 gotas de vitamina C. Ácidos ficam para a noite, começando com duas vezes por semana${man ? ' e nunca logo após se barbear' : ''}.`,
      search: search('vitamina C sérum ácidos'), routine: { name: 'Vitamina C', period: 'manha', kind: 'Skincare' }, products: { category: 'Tratamento', query: '' },
    },
    {
      id: 'hidratacao', title: 'Hidratação', pick: PICK.hidratacao[s],
      how: 'Espalhe uma camada fina no rosto e no pescoço, depois que o sérum secar. De manhã e à noite.',
      search: search('hidratante facial'), routine: { name: 'Hidratante facial', period: 'manha', kind: 'Skincare' }, products: { category: 'Hidratação', query: '' },
    },
    {
      id: 'protecao', title: 'Proteção Solar', pick: PICK.protecao[s],
      how: 'Último passo da manhã, todo dia: dois dedos de produto para rosto e pescoço, FPS 30 ou mais. No sol, reaplique a cada 2 horas.',
      search: search('protetor solar facial como aplicar'), routine: { name: 'Protetor solar', period: 'manha', kind: 'Skincare' }, products: { category: 'Protetor Solar', query: '' },
    },
    man
      ? {
          id: 'noite', title: 'Noite, Barba e Pós-Barba',
          how: 'À noite: limpeza, ácido se usar, e hidratante. Barbeie no sentido dos pelos, com o rosto molhado, e finalize com um pós-barba calmante.',
          pick: 'Pós-barba sem álcool. No dia em que se barbear, pule o ácido.',
          search: 'como fazer a barba sem irritar a pele pós-barba skincare masculino noite', routine: { name: 'Limpeza e hidratante da noite', period: 'noite', kind: 'Skincare' }, products: { category: 'Cabelo/Barba', query: 'barba' },
        }
      : {
          id: 'noite', title: 'Noite e Remoção de Maquiagem',
          how: 'Pressione o demaquilante por alguns segundos e retire sem esfregar. Depois lave o rosto, use o ácido, se usar, e hidrate.',
          pick: 'Água micelar no dia a dia. Bifásico ou óleo para maquiagem à prova d\'água.',
          search: 'como remover maquiagem corretamente demaquilante skincare feminino noite', routine: { name: 'Demaquilante, limpeza e hidratante', period: 'noite', kind: 'Skincare' }, products: { category: 'Limpeza', query: 'demaquilante' },
        },
  ];
}

export const youtubeSearch = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q).replace(/%20/g, '+')}`;
export const youtubeWatch = (id: string) => `https://www.youtube.com/watch?v=${id}`;

/** Aceita link normal, encurtado, Shorts, embed, live ou o próprio ID. */
export function youtubeId(raw: string): string | null {
  const text = raw.trim();
  const ok = (id: string | null | undefined) => (id && /^[\w-]{11}$/.test(id) ? id : null);
  if (ok(text)) return text;
  try {
    const u = new URL(/^https?:/i.test(text) ? text : `https://${text}`);
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    if (host === 'youtu.be') return ok(u.pathname.split('/')[1]);
    if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return null;
    const [, kind, id] = u.pathname.split('/');
    return kind === 'watch' ? ok(u.searchParams.get('v')) : ['shorts', 'embed', 'live', 'v'].includes(kind) ? ok(id) : null;
  } catch {
    return null;
  }
}
