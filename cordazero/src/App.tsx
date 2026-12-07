import { useCallback, useEffect, useState } from 'react';
import { StoreProvider, useStore } from './store/store';
import { GlossaryProvider, Icon, Btn } from './components/ui';
import { useWakeLock } from './hooks/useWakeLock';
import { flatLessons, findLesson } from './data/curriculum';
import { TrilhaScreen } from './screens/TrilhaScreen';
import { LessonScreen } from './screens/LessonScreen';
import { RepertorioScreen } from './screens/RepertorioScreen';
import { SongScreen } from './screens/SongScreen';
import { EditorScreen } from './screens/EditorScreen';
import { PraticaScreen } from './screens/PraticaScreen';
import { ProgressoScreen } from './screens/ProgressoScreen';
import { unlockAudio } from './audio/engine';
import type { Track } from './data/types';

type Tab = 'trilha' | 'repertorio' | 'pratica' | 'progresso';
type View = { kind: 'lesson'; id: string } | { kind: 'song'; id: string } | { kind: 'editor'; id?: string } | null;

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'trilha', label: 'Trilha', icon: 'path' },
  { id: 'repertorio', label: 'Repertório', icon: 'music' },
  { id: 'pratica', label: 'Prática Livre', icon: 'practice' },
  { id: 'progresso', label: 'Progresso', icon: 'chart' },
];

export default function App() {
  return (
    <StoreProvider>
      <GlossaryProvider>
        <Shell />
      </GlossaryProvider>
    </StoreProvider>
  );
}

function Shell() {
  const { s, setTrack, toasts, allSongs, isSongUnlocked } = useStore();
  const [tab, setTabState] = useState<Tab>(() => (location.hash.slice(1) as Tab) || 'trilha');
  const [view, setView] = useState<View>(null);
  const wake = useWakeLock(s.settings.wakeLock);

  // Botão "voltar" do Android/navegador fecha a tela aberta (lição, música, editor)
  const open = useCallback((v: View) => {
    history.pushState({ v }, '');
    setView(v);
    window.scrollTo({ top: 0 });
  }, []);
  const close = useCallback(() => {
    if (history.state?.v) history.back();
    else setView(null);
  }, []);
  useEffect(() => {
    const onPop = (e: PopStateEvent) => setView(e.state?.v ?? null);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const setTab = (t: Tab) => {
    setTabState(t);
    if (view) { history.replaceState(null, '', `#${t}`); setView(null); }
    else history.replaceState(null, '', `#${t}`);
    window.scrollTo({ top: 0 });
  };

  if (!s.track) return <Onboarding onPick={(t) => { unlockAudio(); setTrack(t); }} />;
  const track = s.track;

  let content: React.ReactNode;
  if (view?.kind === 'lesson') {
    const found = findLesson(view.id);
    const list = flatLessons(found?.track ?? track);
    const idx = list.findIndex((l) => l.id === view.id);
    const nextL = list[idx + 1];
    content = found ? (
      <LessonScreen key={view.id} lesson={found.lesson} track={found.track} onExit={close} onNext={nextL ? () => { setView({ kind: 'lesson', id: nextL.id }); history.replaceState({ v: { kind: 'lesson', id: nextL.id } }, ''); } : undefined} />
    ) : null;
  } else if (view?.kind === 'song') {
    const song = allSongs.find((x) => x.id === view.id);
    content = song && isSongUnlocked(song) ? <SongScreen key={song.id} song={song} track={track} onBack={close} onEdit={song.custom ? () => open({ kind: 'editor', id: song.id }) : undefined} /> : null;
  } else if (view?.kind === 'editor') {
    content = <EditorScreen key={view.id ?? 'new'} editId={view.id} track={track} onBack={close} onSaved={(id) => { setView({ kind: 'song', id }); history.replaceState({ v: { kind: 'song', id } }, ''); }} />;
  } else if (tab === 'trilha') content = <TrilhaScreen track={track} openLesson={(id) => open({ kind: 'lesson', id })} />;
  else if (tab === 'repertorio') content = <RepertorioScreen track={track} openSong={(id) => open({ kind: 'song', id })} openEditor={(id) => open({ kind: 'editor', id })} switchTrack={() => setTrack('violino')} />;
  else if (tab === 'pratica') content = <PraticaScreen track={track} wake={wake} />;
  else content = <ProgressoScreen />;

  return (
    <div data-track={track} className="min-h-dvh bg-ebony text-ink">
      <header className="sticky top-0 z-30 bg-ebony/90 backdrop-blur border-b border-line pt-safe">
        <div className="max-w-5xl mx-auto px-3 sm:px-5 h-16 flex items-center gap-2">
          <div className="flex items-center gap-2 mr-auto min-w-0">
            <Logo />
            <span className="font-extrabold text-xl tracking-tight hidden min-[380px]:inline">Corda<span className="text-[var(--acc)]">Zero</span></span>
          </div>
          <nav className="hidden md:flex items-center gap-1 mr-2" aria-label="Seções">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} className={`min-h-11 px-3 rounded-xl flex items-center gap-2 ${tab === t.id && !view ? 'bg-panel2 text-[var(--acc)]' : 'text-mute hover:text-ink'}`} aria-current={tab === t.id ? 'page' : undefined}>
                <Icon name={t.icon} size={18} /> {t.label}
              </button>
            ))}
          </nav>
          <button
            onClick={() => setTrack(track === 'violino' ? 'guitarra' : 'violino')}
            className="min-h-11 px-3 rounded-xl bg-panel2 border border-line flex items-center gap-1.5 text-sm font-semibold"
            aria-label={`Trilha atual: ${track}. Toque para trocar.`}
          >
            <Icon name={track === 'violino' ? 'violin' : 'guitar'} size={18} className="text-[var(--acc)]" />
            {track === 'violino' ? 'Violino' : 'Guitarra'}
          </button>
          <div className="min-h-11 px-2 flex items-center gap-1 text-warn font-bold tabular-nums" title="Ofensiva (dias seguidos)" aria-label={`Ofensiva: ${s.streak.count} dias`}>
            <Icon name="flame" size={20} />{s.streak.count}
          </div>
          <div className="hidden min-[420px]:flex min-h-11 px-1 items-center text-sm font-bold tabular-nums text-[var(--acc)]" aria-label={`${s.xp} XP`}>{s.xp} XP</div>
          <WakeButton wake={wake} />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-3 sm:px-5 pt-4 nav-pad">{content}</main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-panel/95 backdrop-blur border-t border-line pb-safe" aria-label="Navegação principal">
        <div className="grid grid-cols-4 h-[72px]">
          {TABS.map((t) => {
            const on = tab === t.id && !view;
            return (
              <button key={t.id} onClick={() => setTab(t.id)} className={`flex flex-col items-center justify-center gap-1 text-[11.5px] font-medium ${on ? 'text-[var(--acc)]' : 'text-mute'}`} aria-current={on ? 'page' : undefined}>
                <span className={`px-4 py-1 rounded-full ${on ? 'bg-[var(--acc)]/15' : ''}`}><Icon name={t.icon} size={22} /></span>
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="fixed top-[calc(72px+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-50 space-y-2 w-[min(92vw,420px)] pointer-events-none" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-in rounded-2xl px-4 py-3 font-semibold shadow-xl border ${t.kind === 'xp' ? 'bg-[var(--acc)] text-ebony border-transparent' : t.kind === 'unlock' ? 'bg-warn text-ebony border-transparent' : 'bg-panel2 border-line'}`} style={{ transform: 'translateX(0)' }}>
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}

function WakeButton({ wake }: { wake: { supported: boolean; active: boolean } }) {
  const { s, setSettings, toast } = useStore();
  return (
    <button
      onClick={() => {
        if (!wake.supported) { toast('Tela sempre ligada não é suportada neste navegador.'); return; }
        const v = !s.settings.wakeLock;
        setSettings({ wakeLock: v });
        toast(v ? 'Tela sempre ligada: ativada' : 'Tela sempre ligada: desativada');
      }}
      className={`min-h-11 min-w-11 rounded-xl grid place-items-center ${wake.active ? 'bg-warn text-ebony' : 'bg-panel2 border border-line text-mute'}`}
      aria-pressed={wake.active}
      aria-label="Manter a tela ligada"
      title="Manter a tela ligada"
    >
      <Icon name="sun" size={20} />
    </button>
  );
}

function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#28211e" />
      <circle cx="32" cy="32" r="16" fill="none" stroke="var(--acc)" strokeWidth="6" />
      <path d="M15 49 49 15" stroke="#f7f0ea" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function Onboarding({ onPick }: { onPick: (t: Track) => void }) {
  return (
    <div className="min-h-dvh bg-ebony text-ink flex flex-col pt-safe pb-safe">
      <div className="max-w-3xl w-full mx-auto px-5 py-8 flex-1 flex flex-col">
        <div className="flex items-center gap-2"><Logo /><span className="font-extrabold text-2xl">Corda<span className="text-varnish">Zero</span></span></div>
        <h1 className="text-[clamp(34px,9vw,52px)] font-extrabold leading-[1.05] mt-10 text-balance">Do primeiro arco ao primeiro solo.</h1>
        <p className="text-lg text-ink/80 mt-4 max-w-xl">Aulas curtas, afinador, metrônomo e um app que <strong>escuta você tocar</strong> e confere cada nota. Escolha seu instrumento:</p>
        <div className="grid sm:grid-cols-2 gap-4 mt-8">
          <PickCard color="#f08a4b" icon="violin" title="Violino" text="Arco, postura, fitas virtuais e o Repertório Anime & Épico." onClick={() => onPick('violino')} />
          <PickCard color="#5ab0ff" icon="guitar" title="Guitarra" text="Palheta, tablatura, acordes abertos e power chords." onClick={() => onPick('guitarra')} />
        </div>
        <p className="text-sm text-mute mt-auto pt-8">Dá para trocar de instrumento a qualquer momento no topo da tela. Seu progresso fica salvo neste aparelho.</p>
      </div>
    </div>
  );
}

function PickCard({ color, icon, title, text, onClick }: { color: string; icon: string; title: string; text: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="text-left rounded-3xl border border-line bg-panel p-5 min-h-44 relative overflow-hidden active:scale-[.98] transition hover:border-[var(--c)]" style={{ ['--c' as string]: color }}>
      <div className="absolute -right-6 -bottom-6 opacity-20" style={{ color }}><Icon name={icon} size={150} /></div>
      <div className="w-14 h-14 rounded-2xl grid place-items-center text-ebony" style={{ background: color }}><Icon name={icon} size={30} /></div>
      <div className="text-2xl font-extrabold mt-4">{title}</div>
      <div className="text-ink/75 mt-1 max-w-[85%]">{text}</div>
      <div className="mt-3 inline-flex items-center gap-1 font-semibold" style={{ color }}>Começar do zero <Icon name="next" size={18} /></div>
    </button>
  );
}
