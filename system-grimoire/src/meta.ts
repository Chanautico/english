import { Brain, Coins, Flame, HeartPulse } from 'lucide-react';
import type { Attr } from './schema';

export const ATTR_META: Record<Attr, { name: string; icon: typeof Brain; text: string }> = {
  vitalidade: { name: 'Vitalidade', icon: HeartPulse, text: 'Saúde, treino, skincare, água e alimentação' },
  intelecto: { name: 'Intelecto', icon: Brain, text: 'Estudos, trabalho, idiomas, leitura e projetos' },
  fortuna: { name: 'Fortuna', icon: Coins, text: 'Controle financeiro, economia e aportes' },
  disciplina: { name: 'Disciplina', icon: Flame, text: 'Consistência, streak diário e metas concluídas' },
};
export const ATTR_OPTIONS = Object.entries(ATTR_META).map(([k, v]) => [k, v.name] as const);
