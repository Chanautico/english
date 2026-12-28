import { Flame } from 'lucide-react';
import { useState } from 'react';
import { longDate, toDate } from './format';
import { calendar, type DayStatus } from './rules';
import type { State } from './schema';
import { Section } from './ui';

const LOOK: Record<DayStatus, { cls: string; label: string }> = {
  perfect: { cls: 'border-gold bg-gold text-[#17120a]', label: 'Todas as missões' },
  cleared: { cls: 'border-system/70 bg-system/70 text-[#04161d]', label: 'Obrigatórias cumpridas' },
  failed: { cls: 'border-[#a32626] bg-[#5c1212] text-[#ffc9c9]', label: 'Falhou' },
  rest: { cls: 'border-gold/60 bg-gold/10 text-[#f0d68a]', label: 'Descanso' },
  none: { cls: 'border-line bg-raised/60 text-soft', label: 'Sem registro' },
  open: { cls: 'border-system bg-transparent text-ink shadow-[0_0_10px_rgb(0_212_255/0.35)]', label: 'Hoje, em andamento' },
  future: { cls: 'border-dashed border-line bg-transparent text-soft/70', label: 'Dia futuro' },
};

export function Heatmap({ s }: { s: State }) {
  const { cells, won, counted } = calendar(s);
  const [picked, setPicked] = useState<string | null>(null);
  const cell = cells.find((c) => c.date === picked);
  return (
    <Section title="Calendário de Consistência" note={counted ? `${won} de ${counted} dias cumpridos (${Math.round((won / counted) * 100)}%). Recorde: ${s.player.bestStreak} dias seguidos.` : 'Cada dia encerrado acende um quadrado.'}>
      <div className="mx-auto grid max-w-md grid-cols-7 gap-1.5">
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <span key={i} aria-hidden className="text-center text-[13px] text-soft">{d}</span>)}
        {cells.map((c) => (
          <button key={c.date} onClick={() => setPicked(c.date === picked ? null : c.date)} aria-pressed={c.date === picked}
            aria-label={`${longDate(c.date)}: ${LOOK[c.status].label}`}
            className={`grid aspect-square place-items-center rounded-xs border text-sm font-semibold transition-transform active:scale-95 ${LOOK[c.status].cls} ${c.date === picked ? 'outline-2 outline-offset-1 outline-ink' : ''}`}>
            {c.status === 'rest' ? <Flame size={16} /> : toDate(c.date).getDate()}
          </button>
        ))}
      </div>
      {cell ? (
        <div role="status" className="mt-4 border-t border-line pt-3">
          <p><b className="inline-block first-letter:uppercase">{longDate(cell.date)}</b><span className="text-soft">, {LOOK[cell.status].label.toLowerCase()}</span></p>
          {cell.entry && !cell.entry.missed && <p className="text-sm text-soft">{cell.entry.done} de {cell.entry.total} missões, streak {cell.entry.streak}{cell.entry.pending.length > 0 && `. Pendentes: ${cell.entry.pending.join('; ')}`}</p>}
          {cell.entry?.missed && <p className="text-sm text-soft">O app não foi aberto neste dia.</p>}
          {cell.entry?.note && <p className="mt-1 break-words">{cell.entry.note}</p>}
        </div>
      ) : (
        <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-sm text-soft">
          {(['perfect', 'cleared', 'failed', 'rest', 'future'] as const).map((k) => <li key={k} className="flex items-center gap-1.5"><i className={`size-3.5 rounded-xs border ${LOOK[k].cls}`} />{LOOK[k].label}</li>)}
        </ul>
      )}
    </Section>
  );
}
