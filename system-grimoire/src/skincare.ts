import type { Category } from './catalog';
import type { CareProfile, RoutineItem, SkinType, State } from './schema';

export type Turn = 'manha' | 'noite';
export interface Step {
  /** Também é a chave do vídeo salvo: não renomear */
  id: string;
  turn: Turn;
  title: string;
  /** O que fazer, em uma linha */
  what: string;
  /** Como fazer, na ordem */
  how: string[];
  /** O que escolher para o tipo de pele */
  pick: string;
  badge?: 'Obrigatório' | 'Opcional';
  warning?: string;
  /** Some no Modo Iniciante */
  advanced?: boolean;
  search: string;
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

const BASICS_FIRST = 'Apenas depois de dominar o básico';

/** Todos os passos, manhã e noite, na ordem exata de aplicação. */
export function guide(profile: CareProfile, skin: SkinType | null): Step[] {
  const man = profile === 'masculino';
  const s = skin ?? 'nenhuma';
  const forSkin = skin ? ` pele ${skin}` : '';
  const cream = { oleosa: 'hidratante em gel', mista: 'hidratante em gel-creme', seca: 'hidratante em creme', nenhuma: 'hidratante facial' }[s];
  return [
    {
      id: 'limpeza', turn: 'manha', title: 'Limpeza', pick: PICK.limpeza[s],
      what: `Lave o rosto com sabonete facial${skin ? ` para pele ${skin}` : ' adequado à sua pele'}.`,
      how: ['Molhe o rosto com água fria ou morna.', `Ensaboe por 30 a 60 segundos, sem esfregar forte${man ? ', inclusive na barba' : ''}.`, 'Enxágue e seque dando batidinhas com uma toalha limpa.'],
      search: `skincare ${profile} passo 1 como lavar o rosto${forSkin}`, products: { category: 'Limpeza', query: '' },
    },
    {
      id: 'tratamento', turn: 'manha', title: 'Tratamento', badge: 'Opcional', warning: BASICS_FIRST, advanced: true, pick: PICK.tratamento[s],
      what: 'Sérum ou vitamina C, com a pele seca.',
      how: ['Pingue 3 a 4 gotas na palma da mão.', 'Espalhe no rosto e no pescoço com leves batidinhas.', 'Espere cerca de um minuto, até secar. Se arder ou descamar, pare de usar.'],
      search: `skincare ${profile} como usar vitamina C no rosto iniciante`, products: { category: 'Tratamento', query: '' },
    },
    {
      id: 'hidratacao', turn: 'manha', title: 'Hidratação', pick: PICK.hidratacao[s],
      what: `Aplique ${cream} no rosto e no pescoço.`,
      how: ['Use uma quantidade do tamanho de uma ervilha.', 'Espalhe de dentro para fora, sem esquecer o pescoço.', 'Espere absorver antes do protetor solar.'],
      search: `skincare ${profile} como passar hidratante facial${forSkin}`, products: { category: 'Hidratação', query: '' },
    },
    {
      id: 'protecao', turn: 'manha', title: 'Proteção Solar', badge: 'Obrigatório', pick: PICK.protecao[s],
      what: 'Protetor FPS 30+ ou 50+, com a regra dos 2 dedos.',
      how: ['Faça duas linhas de protetor, no dedo indicador e no médio. É a dose para rosto e pescoço.', 'Espalhe por tudo, incluindo orelhas e nuca.', 'No sol, reaplique a cada 2 horas. Use mesmo em dia nublado.'],
      search: `skincare ${profile} como passar protetor solar quantidade correta`, products: { category: 'Protetor Solar', query: '' },
    },
    man
      ? {
          id: 'noite', turn: 'noite', title: 'Limpeza Extra / Pré-Barba', advanced: true,
          what: 'Tire a sujeira e o protetor solar do dia antes do sabonete.',
          how: ['Passe um algodão com água micelar no rosto todo, sem esfregar.', 'Troque o algodão até ele sair limpo.', 'Vai se barbear? Molhe a barba com água morna por um ou dois minutos para amaciar os pelos.'],
          pick: 'Água micelar resolve. O óleo de limpeza é bom para protetor resistente à água.',
          search: 'skincare masculino como tirar protetor solar do rosto água micelar', products: { category: 'Limpeza', query: 'micelar' },
        }
      : {
          id: 'noite', turn: 'noite', title: 'Remoção de Maquiagem', advanced: true,
          what: 'Remova a maquiagem e o protetor solar antes do sabonete.',
          how: ['Pressione o algodão com demaquilante sobre os olhos por alguns segundos.', 'Retire deslizando, sem esfregar. Depois passe no resto do rosto.', 'Com cleansing oil: massageie no rosto seco, molhe para emulsionar e enxágue.'],
          pick: 'Água micelar no dia a dia. Bifásico ou óleo para maquiagem à prova d\'água.',
          search: 'skincare feminino como remover maquiagem demaquilante cleansing oil', products: { category: 'Limpeza', query: 'demaquilante' },
        },
    {
      id: 'noite-limpeza', turn: 'noite', title: 'Limpeza', pick: PICK.limpeza[s],
      what: `Lave o rosto com o sabonete facial${man ? '' : '. Se usou maquiagem, retire-a antes'}.`,
      how: ['Molhe o rosto com água fria ou morna.', 'Ensaboe por 30 a 60 segundos, sem esfregar forte. Capriche no contorno do nariz.', 'Enxágue bem e seque dando batidinhas com uma toalha limpa.'],
      search: `skincare ${profile} como lavar o rosto à noite${forSkin}`, products: { category: 'Limpeza', query: '' },
    },
    {
      id: 'noite-tratamento', turn: 'noite', title: man ? 'Tratamento / Pós-Barba' : 'Tratamento / Cuidado Extra', badge: 'Opcional', warning: BASICS_FIRST, advanced: true,
      what: man ? 'Sérum, creme para olheiras ou pós-barba calmante.' : 'Sérum ou creme para olheiras.',
      how: man
        ? ['Barbeou hoje? Aplique só o pós-barba calmante e pule os ácidos.', 'Não barbeou? Espalhe 3 a 4 gotas de sérum no rosto seco.', 'Creme para olheiras: batidinhas leves com o dedo anelar.']
        : ['Espalhe 3 a 4 gotas de sérum no rosto seco.', 'Creme para olheiras: batidinhas leves com o dedo anelar.', 'Usa ácido? Comece com duas noites por semana e nunca pule o protetor de manhã.'],
      pick: man ? 'Pós-barba sem álcool, que não arde nem resseca.' : PICK.tratamento[s],
      search: man ? 'skincare masculino pós-barba calmante como usar sérum à noite' : 'skincare feminino sérum e creme para olheiras à noite como usar',
      products: man ? { category: 'Cabelo/Barba', query: 'pós barba' } : { category: 'Tratamento', query: '' },
    },
    {
      id: 'noite-hidratacao', turn: 'noite', title: 'Hidratação Reparadora', pick: PICK.hidratacao[s],
      what: `Aplique ${cream} antes de dormir.`,
      how: ['Espere o passo anterior secar.', 'Espalhe uma camada fina no rosto e no pescoço.', 'Aplique uns 20 minutos antes de deitar, para não ficar no travesseiro.'],
      search: `skincare ${profile} hidratante noturno como aplicar${forSkin}`, products: { category: 'Hidratação', query: '' },
    },
  ];
}

export const TURNS: { id: Turn; title: string }[] = [
  { id: 'manha', title: 'Rotina da Manhã' },
  { id: 'noite', title: 'Rotina da Noite' },
];

/** Passos visíveis de um turno e qual vem agora. Sem perfil escolhido não há passos. */
export function turnSteps(s: State, turn: Turn) {
  const { profile, skin, beginner, done } = s.alchemy.care;
  const steps = profile ? guide(profile, skin).filter((x) => x.turn === turn && !(beginner && x.advanced)) : [];
  const open = steps.filter((x) => !done[x.id]);
  // Um opcional que já ficou para trás não trava a fila; volta a ser sugerido só no fim.
  const skipped = (x: Step) => x.badge === 'Opcional' && steps.slice(steps.indexOf(x) + 1).some((y) => done[y.id]);
  const next = open.find((x) => !skipped(x)) ?? open[0] ?? null;
  return { steps, next, count: steps.length - open.length, complete: steps.length > 0 && !open.length };
}

/** Itens do checklist antigo que a rotina guiada já cobre. */
export const coveredByGuide = (routine: RoutineItem[]) =>
  routine.filter((i) => i.kind === 'Skincare' && i.period !== 'tarde' && /limpeza|hidrat|solar|vitamina c|s[eé]rum|demaquil|[aá]cido/i.test(i.name));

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
