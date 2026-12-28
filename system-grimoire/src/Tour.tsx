import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { finishTutorial } from './actions';
import { InstallGuide } from './Install';
import { platform } from './install';

interface Stop { tab?: string; target?: string; title: string; text: ReactNode }

const stops = (name: string): Stop[] => [
  { title: `Bem-vindo, ${name}`, text: 'Aqui sua vida real vira jogo: cumprir hábitos dá XP e Ouro, e seus sonhos viram Bosses para derrotar. Vou mostrar o essencial em um minuto.' },
  { tab: 'status', target: 'status', title: 'Este é você', text: 'Cada ação dá XP geral e XP de um dos quatro atributos. Ao encher a barra, você sobe de nível e ganha Ouro.' },
  { tab: 'missoes', target: 'missoes', title: 'Missões Diárias', text: 'Toque em uma missão para concluir. As obrigatórias mantêm seu streak vivo. Nos três pontos, você edita, pausa ou exclui; no botão Missão, cria a sua.' },
  { tab: 'missoes', target: 'bosses', title: 'Bosses', text: 'Seus grandes sonhos. Divida cada um em etapas: concluir uma etapa tira HP do Boss. "Gerar Checklist Base" monta as etapas para você.' },
  { tab: 'alquimia', target: 'alquimia', title: 'Alquimia', text: 'Saúde do dia: skincare passo a passo, água, refeições e lista de compras. Começando do zero? Ligue o Modo Iniciante.' },
  { tab: 'tesouraria', target: 'tesouraria', title: 'Tesouraria', text: 'Comece registrando uma Entrada com o que você tem hoje. Mais abaixo ficam contas fixas, cofres e a loja, onde seu Ouro compra prêmios reais.' },
  { tab: 'status', target: 'fogueira', title: 'Feche o dia na fogueira', text: 'Toda noite, descanse aqui para encerrar o dia e renovar as missões. Se esquecer, o dia fecha sozinho de madrugada.' },
  { title: 'Leve com você', text: <InstallGuide /> },
];

/** Tour guiado sobre a tela real. O diálogo bloqueia o fundo; o recorte destaca a parte explicada. */
export function Tour({ name }: { name: string }) {
  const [all] = useState(() => stops(name).filter((_, i, a) => i < a.length - 1 || platform() !== 'installed'));
  const [i, setI] = useState(0);
  const [spot, setSpot] = useState<{ box: CSSProperties; top: boolean } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const stop = all[i];
  const last = i === all.length - 1;

  useEffect(() => {
    const d = dialog.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);

  useEffect(() => {
    if (stop.tab && location.hash !== `#${stop.tab}`) location.hash = stop.tab;
    card.current?.focus();
    if (!stop.target) return setSpot(null);
    const find = () => document.querySelector<HTMLElement>(`[data-tour="${stop.target}"]`);
    const place = () => {
      const el = find();
      if (!el || !card.current) return;
      const r = el.getBoundingClientRect();
      const free = innerHeight - card.current.offsetHeight - 28;
      // Sem espaço embaixo do alvo, o cartão sobe.
      const top = r.top > free - 56;
      const y = Math.max(r.top - 6, 6);
      const end = Math.min(r.bottom + 6, top ? innerHeight - 6 : free);
      setSpot({ top, box: { left: Math.max(r.left - 6, 3), width: Math.min(r.width + 12, innerWidth - 6), top: y, height: Math.max(end - y, 40) } });
    };
    // Espera a troca de aba e a animação dela antes de medir.
    const aim = setTimeout(() => {
      const el = find();
      if (el) scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - 84), behavior: 'instant' });
      place();
    }, 260);
    addEventListener('resize', place);
    addEventListener('scroll', place, { passive: true });
    return () => {
      clearTimeout(aim);
      removeEventListener('resize', place);
      removeEventListener('scroll', place);
    };
  }, [stop]);

  const end = () => {
    finishTutorial();
    location.hash = 'missoes';
    scrollTo(0, 0);
  };
  return (
    <dialog ref={dialog} aria-label="Tutorial" className="tour" onCancel={(e) => { e.preventDefault(); end(); }}>
      {spot && stop.target ? <div className="tour-spot" style={spot.box} /> : <div className="tour-dim" />}
      <div ref={card} tabIndex={-1} key={i} aria-live="polite" className={`tour-card card ${!stop.target ? 'is-center' : spot?.top ? 'is-top' : ''}`}>
        <h2 className="hud-title">{stop.title}</h2>
        <div className="mt-2 leading-snug">{stop.text}</div>
        <div className="mt-4 flex items-center gap-2">
          <span className="flex flex-1 gap-1.5" role="img" aria-label={`Passo ${i + 1} de ${all.length}`}>{all.map((_, k) => <i key={k} className={`size-2 rotate-45 border border-gold ${k <= i ? 'bg-gold' : 'opacity-50'}`} />)}</span>
          {i > 0 ? <button className="btn btn-line !px-3" onClick={() => setI(i - 1)}>Voltar</button> : <button className="btn btn-line !px-3" onClick={end}>Pular</button>}
          <button className="btn btn-gold !px-4" onClick={() => (last ? end() : setI(i + 1))}>{last ? 'Começar' : i === 0 ? 'Vamos lá' : 'Próximo'}</button>
        </div>
      </div>
    </dialog>
  );
}
