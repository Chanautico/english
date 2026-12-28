import { uid } from './format';
import type { Attr, BossStep, CareProfile, Difficulty, Quest, State } from './schema';
import { blankSlate } from './seed';

export const PATHS = {
  saude: { label: 'Saúde', text: 'Corpo, sono e energia', quests: [
    ['Treinar ou caminhar 30 minutos', 'vitalidade', 'media', true], ['Bater a meta de água', 'vitalidade', 'facil', true],
    ['Fazer a rotina de skincare', 'vitalidade', 'facil', false], ['Dormir antes das 23h30', 'disciplina', 'media', false],
  ] },
  financas: { label: 'Finanças', text: 'Controle e patrimônio', quests: [
    ['Registrar todos os gastos do dia', 'fortuna', 'facil', true], ['Dia sem compra por impulso', 'fortuna', 'media', true],
    ['Levar comida de casa', 'fortuna', 'media', false], ['Estudar finanças por 15 minutos', 'intelecto', 'facil', false],
  ] },
  estudos: { label: 'Estudos e Carreira', text: 'Foco e conhecimento', quests: [
    ['Estudar 30 minutos sem celular', 'intelecto', 'media', true], ['Avançar no projeto principal', 'intelecto', 'dificil', true],
    ['Ler 10 páginas', 'intelecto', 'facil', false], ['Planejar as 3 prioridades de amanhã', 'disciplina', 'facil', false],
  ] },
  equilibrio: { label: 'Equilíbrio', text: 'Um pouco de cada', quests: [
    ['Caminhar 20 minutos', 'vitalidade', 'media', true], ['Estudar 20 minutos', 'intelecto', 'facil', true],
    ['Registrar os gastos do dia', 'fortuna', 'facil', true], ['Arrumar a cama', 'disciplina', 'facil', false],
  ] },
} as const satisfies Record<string, { label: string; text: string; quests: readonly (readonly [string, Attr, Difficulty, boolean])[] }>;
export type Path = keyof typeof PATHS;

export interface Character { name: string; profile: CareProfile; water: number; path: Path }

/** Nível 1, tudo vazio, só com as missões do foco escolhido. */
export function newJourney(s: State, c: Character): State {
  const n = blankSlate(s);
  n.player.name = c.name;
  n.alchemy.care.profile = c.profile;
  n.alchemy.water.goal = c.water;
  n.quests = PATHS[c.path].quests.map(([name, attr, difficulty, mandatory]): Quest => ({
    id: uid(), name, attr, difficulty, mandatory, paid: null, spellId: null, paused: false,
  }));
  return n;
}

export const BOSS_TEMPLATES: { id: string; label: string; category: string; attr: Attr; steps: [string, Difficulty][] }[] = [
  { id: 'financeira', label: 'Financeira / Moradia', category: 'Moradia', attr: 'fortuna', steps: [
    ['Mapear todos os gastos dos últimos 3 meses', 'facil'], ['Definir o valor do aporte mensal', 'facil'],
    ['Montar uma reserva de emergência de 3 meses', 'media'], ['Pesquisar e comparar pelo menos 5 opções', 'media'],
    ['Juntar metade da entrada', 'dificil'], ['Completar a entrada', 'dificil'], ['Reunir documentos e fechar negócio', 'media'],
  ] },
  { id: 'saude', label: 'Saúde / Shape', category: 'Saúde', attr: 'vitalidade', steps: [
    ['Avaliar o estado atual: peso, medidas, fotos e exames', 'facil'], ['Definir a dieta e as refeições da semana', 'facil'],
    ['Treinar 4x por semana durante 1 mês', 'media'], ['Revisar a evolução do primeiro mês', 'facil'],
    ['Manter treino e dieta por 3 meses', 'dificil'], ['Repetir fotos e medidas e definir o próximo alvo', 'media'],
  ] },
  { id: 'carreira', label: 'Carreira / Estudos', category: 'Carreira', attr: 'intelecto', steps: [
    ['Escolher um único foco de estudo', 'facil'], ['Separar 30 minutos por dia na agenda', 'facil'],
    ['Concluir o primeiro curso ou livro', 'media'], ['Fazer um projeto prático do começo ao fim', 'dificil'],
    ['Revisar portfólio, currículo e LinkedIn', 'media'], ['Apresentar o projeto ou se candidatar a 5 vagas', 'dificil'],
  ] },
];
/** Soma o modelo às etapas já escritas, sem repetir nem deixar linhas vazias. */
export function applyTemplate(steps: BossStep[], id: string): BossStep[] {
  const kept = steps.filter((x) => x.name.trim());
  const names = new Set(kept.map((x) => x.name.trim().toLowerCase()));
  const extra = BOSS_TEMPLATES.find((t) => t.id === id)?.steps ?? [];
  return [...kept, ...extra.filter(([n]) => !names.has(n.toLowerCase())).map(([name, difficulty]) => ({ id: uid(), name, difficulty, paid: null }))];
}
