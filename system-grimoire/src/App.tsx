import { BookOpenText, Coins, Flame, FlaskConical, Landmark, Settings as Gear, Swords, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { dismissPenalty, syncDay } from './actions';
import { CloudBadge, ConflictDialog, Feedback } from './Cloud';
import { num, shortDate } from './format';
import { titleFor, xpToNext } from './rules';
import type { State } from './schema';
import { Backdrop } from './Scene';
import { NewJourney } from './NewJourney';
import { Settings } from './Settings';
import { tell, useGame, useBanner, useFloats, useToasts, type ToastKind } from './store';
import { flush, pull, syncView, useSync } from './sync';
import { Tour } from './Tour';
import { Alchemy } from './tabs/Alchemy';
import { Quests } from './tabs/Quests';
import { Status } from './tabs/Status';
import { Treasury } from './tabs/Treasury';
import { Bar, ConfirmHost, IconBtn, Modal } from './ui';

const TABS = [
  { id: 'status', label: 'Status', icon: BookOpenText },
  { id: 'missoes', label: 'Missões', icon: Swords },
  { id: 'alquimia', label: 'Alquimia', icon: FlaskConical },
  { id: 'tesouraria', label: 'Tesouraria', icon: Landmark },
] as const;
type TabId = (typeof TABS)[number]['id'];
const fromHash = (): TabId => TABS.find((t) => `#${t.id}` === location.hash)?.id ?? 'status';

export function App({ fresh }: { fresh: boolean }) {
  const s = useGame();
  const [tab, setTab] = useState(fromHash);
  const [settings, setSettings] = useState(false);
  const [creating, setCreating] = useState(fresh);
  const [feedback, setFeedback] = useState(false);

  useEffect(() => {
    const onHash = () => { setTab(fromHash()); window.scrollTo(0, 0); };
    let alive = true;
    // Busca a nuvem antes de virar o dia, para não fechar um dia que outro aparelho já fechou.
    const tick = async () => {
      await pull();
      if (alive && !syncView().conflict) syncDay();
    };
    const onShow = () => void (document.hidden ? flush() : tick());
    const onHide = () => void flush();
    void tick();
    const timer = setInterval(() => { if (!document.hidden) void tick(); }, 60_000);
    addEventListener('online', tick);
    addEventListener('pagehide', onHide);
    addEventListener('hashchange', onHash);
    document.addEventListener('visibilitychange', onShow);
    return () => {
      alive = false;
      clearInterval(timer);
      removeEventListener('online', tick);
      removeEventListener('pagehide', onHide);
      removeEventListener('hashchange', onHash);
      document.removeEventListener('visibilitychange', onShow);
    };
  }, []);

  // O tutorial espera a tela ficar livre: sem janelas abertas nem faixa passando.
  const banner = useBanner();
  const { conflict } = useSync();
  const busy = settings || creating || feedback || !!s.penalty || !!banner || !!conflict;
  const [touring, setTouring] = useState(false);
  useEffect(() => {
    if (s.settings.tutorialDone) return setTouring(false);
    if (busy) return;
    const t = setTimeout(() => setTouring(true), 1200);
    return () => clearTimeout(t);
  }, [busy, s.settings.tutorialDone]);

  const go = (id: string) => { location.hash = id; };
  const nav = (cls: string) => TABS.map(({ id, label, icon: Icon }) => (
    <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined} className={`${cls} ${tab === id ? 'text-gold' : 'text-soft hover:text-ink'}`}><Icon size={21} />{label}</a>
  ));

  return (
    <div className="relative isolate lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <Backdrop />
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-gold/30 bg-[#0c0d14] p-4 lg:flex">
        <p className="px-3 pt-2 font-title text-2xl leading-tight text-gold">GRIMOIRE</p>
        <nav aria-label="Principal" className="mt-8 space-y-1">{nav('flex min-h-12 items-center gap-3 px-3 font-semibold transition-colors aria-[current=page]:bg-gold/10 aria-[current=page]:shadow-[inset_0_0_0_1px_rgb(212_175_55/0.45)]')}</nav>
        <div className="mt-auto border-t border-line px-3 pt-4">
          <p className="truncate font-semibold">{s.player.name}</p>
          <p className="mb-3 text-sm text-soft">{titleFor(s.player.level)}</p>
          <Hud s={s} />
          <div className="mt-3"><CloudBadge text /></div>
          <button className="mt-1 flex min-h-11 items-center gap-2 text-soft hover:text-ink" onClick={() => setSettings(true)}><Gear size={18} />Configurações</button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-gold/30 bg-[#0c0d14] pt-[env(safe-area-inset-top)] lg:hidden">
          <div className="flex items-center gap-2 pr-1 pl-4"><div className="min-w-0 flex-1 py-2"><Hud s={s} cloud /></div><IconBtn label="Configurações" onClick={() => setSettings(true)}><Gear size={20} /></IconBtn></div>
        </header>
        <main className="mx-auto max-w-6xl pt-4 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] pb-[calc(6rem+env(safe-area-inset-bottom))] lg:px-8 lg:py-8">
          <div key={tab} className="page-in">
          {tab === 'status' && <Status s={s} go={go} onNewJourney={() => setCreating(true)} />}
          {tab === 'missoes' && <Quests s={s} />}
          {tab === 'alquimia' && <Alchemy s={s} />}
          {tab === 'tesouraria' && <Treasury s={s} />}
          </div>
        </main>
      </div>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-gold/40 bg-[#0c0d14] pb-[env(safe-area-inset-bottom)] lg:hidden">
        {nav('flex min-h-15 flex-col items-center justify-center gap-1 text-[13px] font-semibold transition-colors aria-[current=page]:bg-[linear-gradient(rgb(212_175_55/0.2),transparent)]')}
      </nav>

      {settings && <Settings s={s} onClose={() => setSettings(false)} onNewJourney={() => setCreating(true)} onFeedback={() => setFeedback(true)} />}
      {feedback && <Feedback onClose={() => setFeedback(false)} />}
      {creating && <NewJourney onClose={() => setCreating(false)} />}
      <ConfirmHost />
      <ConflictDialog device={s} />
      {s.penalty && <Penalty p={s.penalty} />}
      <Toasts />
      <Floats />
      <Cinema />
      {touring && !busy && <Tour name={s.player.name} />}
    </div>
  );
}

function Hud({ s, cloud }: { s: State; cloud?: boolean }) {
  const p = s.player;
  return (
    <>
      <div className="mb-1.5 flex items-center gap-4 text-sm font-semibold">
        <span className="text-gold">Nível {p.level}</span>
        {cloud && <CloudBadge />}
        <span className="ml-auto flex items-center gap-1"><Coins size={15} className="text-gold" aria-label="Ouro" />{num(p.gold)}</span>
        <span className="flex items-center gap-1"><Flame size={15} className="text-gold" aria-label="Streak" />{p.streak}</span>
      </div>
      <Bar value={p.xp} max={xpToNext(p.level)} label="XP para o próximo nível" />
    </>
  );
}

function Penalty({ p }: { p: NonNullable<State['penalty']> }) {
  const close = () => tell(dismissPenalty());
  return (
    <Modal title="Juramento Quebrado" onClose={close} className="penalty !border-blood [&_h2]:!text-[#ff6b6b] [&_h2]:uppercase">
      <p className="flex items-start gap-3"><TriangleAlert className="mt-0.5 shrink-0 text-blood" /><span>
        {p.mandatory.length > 0 ? `Você não cumpriu as missões obrigatórias de ${shortDate(p.date)}.` : `Você passou ${p.missedDays} ${p.missedDays === 1 ? 'dia' : 'dias'} sem abrir o Sistema.`}{' '}
        {p.streakLost > 0 ? `Seu streak de ${p.streakLost} ${p.streakLost === 1 ? 'dia' : 'dias'} foi perdido.` : 'Seu streak continua em zero.'}
      </span></p>
      {p.mandatory.length > 0 && <><h3 className="mt-5 font-sans text-sm font-semibold !text-[#ff8a8a]">Obrigatórias pendentes</h3><ul className="mt-1 list-disc pl-5">{p.mandatory.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
      {p.optional.length > 0 && <><h3 className="mt-4 font-sans text-sm font-semibold !text-soft">Opcionais pendentes</h3><ul className="mt-1 list-disc pl-5 text-soft">{p.optional.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
      {p.mandatory.length > 0 && p.missedDays > 0 && <p className="mt-4 text-soft">Além disso, {p.missedDays} {p.missedDays === 1 ? 'dia passou' : 'dias passaram'} sem registro.</p>}
      <button className="btn btn-red mt-6 w-full" onClick={close}>Aceitar e recomeçar</button>
    </Modal>
  );
}

const TONE: Record<ToastKind, string> = {
  xp: 'border-system/70 text-system', good: 'border-gain/70 text-[#5fe0b4]', gold: 'border-gold/70 text-gold', bad: 'border-blood/70 text-[#ff8a8a]', plain: 'border-line text-ink',
};
function Toasts() {
  const list = useToasts();
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-center gap-2 lg:right-6 lg:bottom-6 lg:left-auto lg:items-end">
      {list.map((t) => <p key={t.id} className={`toast max-w-full rounded-xs font-hud border bg-raised px-4 py-2.5 text-sm font-semibold shadow-lg shadow-black/50 ${TONE[t.kind]}`}>{t.text}</p>)}
    </div>
  );
}
function Floats() {
  const list = useFloats();
  return (
    <div role="status" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {list.map((f) => <span key={f.id} className={`float ${f.kind === 'xp' ? 'text-system' : 'text-gold'}`} style={{ left: f.x, top: f.y }}>{f.text}</span>)}
    </div>
  );
}

/** Faixa central. Usa popover para aparecer também por cima de janelas abertas. */
function Cinema() {
  const b = useBanner();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (b) ref.current?.showPopover?.(); }, [b]);
  if (!b) return null;
  return (
    <div key={b.id} ref={ref} popover="manual" role="status" className={`cinema ${b.kind === 'level' ? 'cinema-system' : 'cinema-epic'}`}>
      <div className="cinema-band">
        <p className="cinema-title">{b.title}</p>
        <p className="mt-2 text-lg font-medium">{b.text}</p>
        <p className="mt-0.5 text-[15px] text-soft">{b.detail}</p>
      </div>
    </div>
  );
}
