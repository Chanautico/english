import { Check, ExternalLink, Moon, Play, ShoppingCart, SlidersHorizontal, Star, Sun, Trash2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { dropCovered, saveVideo, setBeginner, setCareProfile, setSkinType, toggleCare } from './actions';
import type { Category } from './catalog';
import { ROUTINE_REWARD, TURN_BONUS } from './rules';
import { SKIN_TYPES, type State } from './schema';
import { coveredByGuide, SKIN, TURNS, turnSteps, youtubeId, youtubeSearch, youtubeWatch, type Step, type Turn } from './skincare';
import { tell } from './store';
import { ask, Chip, Modal, Section, Tabs, usePulse } from './ui';

const ICON = { manha: Sun, noite: Moon };
const turnNow = (): Turn => (new Date().getHours() >= 4 && new Date().getHours() < 16 ? 'manha' : 'noite');

export function GuidedRoutine({ s, onProducts }: { s: State; onProducts: (category: Category, query: string) => void }) {
  const { profile, skin, beginner } = s.alchemy.care;
  const [turn, setTurn] = useState(turnNow);
  const [adjusting, setAdjusting] = useState(!profile || !skin);
  const [watching, setWatching] = useState<{ step: Step; n: number } | null>(null);
  const old = coveredByGuide(s.alchemy.routine);

  return (
    <Section tour="alquimia" className="lg:col-span-2" title="Rotina Guiada de Skincare" note="Siga a linha, um passo por vez. A ordem já está certa."
      action={profile && <button className="btn btn-line shrink-0 !px-3 text-sm" aria-expanded={adjusting} onClick={() => setAdjusting(!adjusting)}><SlidersHorizontal size={17} />Ajustar</button>}>
      {(adjusting || !profile) && (
        <div className="page-in mb-5">
          <div className="mx-auto max-w-md">
            <Tabs<'masculino' | 'feminino' | ''> label="Perfil de skincare" value={profile ?? ''} onChange={(v) => v && tell(setCareProfile(v))} options={[['masculino', 'Perfil Masculino'], ['feminino', 'Perfil Feminino']]} />
          </div>
          {profile ? (
            <>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Tipo de pele">
                <span className="text-sm text-soft">Minha pele é</span>
                {SKIN_TYPES.map((k) => <Chip key={k} on={skin === k} onClick={() => tell(setSkinType(skin === k ? null : k))}>{SKIN[k]}</Chip>)}
              </div>
              {!skin && <p className="mx-auto mt-3 max-w-xl text-center text-sm text-soft">Não sabe? Lave o rosto e espere uma hora sem passar nada. Brilhou inteiro: oleosa. Só testa e nariz: mista. Repuxou: seca.</p>}
            </>
          ) : <p className="pt-5 pb-2 text-center text-soft">Escolha um perfil para abrir sua rotina.</p>}
        </div>
      )}

      {profile && (
        <>
          <button role="switch" aria-checked={beginner} onClick={() => tell(setBeginner(!beginner))} className="mb-4 flex min-h-12 w-full items-center gap-3 text-left">
            <span className={`flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors ${beginner ? 'border-system bg-system/30' : 'border-line bg-void'}`}><span className={`size-5 rounded-full transition-transform ${beginner ? 'translate-x-5 bg-system' : 'bg-soft'}`} /></span>
            <span className="leading-snug"><b>Modo Iniciante (Básico)</b><span className="block text-sm text-soft">{beginner ? 'Só o essencial. Desligue quando os passos virarem hábito.' : 'Começando do zero? Ligue para ver só o essencial.'}</span></span>
          </button>

          <div className="mb-5 lg:hidden">
            <Tabs label="Turno" value={turn} onChange={setTurn} options={TURNS.map((t) => {
              const { count, steps } = turnSteps(s, t.id);
              return [t.id, `${t.id === 'manha' ? 'Manhã' : 'Noite'} ${count}/${steps.length}`];
            })} />
          </div>
          <div className="grid items-start gap-8 lg:grid-cols-2">
            {TURNS.map((t) => (
              <div key={t.id} className={t.id === turn ? 'page-in' : 'max-lg:hidden'}>
                <TurnPath s={s} turn={t.id} title={t.title} onWatch={(step, n) => setWatching({ step, n })} />
              </div>
            ))}
          </div>

          {old.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border border-gold/40 bg-gold/5 p-3">
              <p className="min-w-52 flex-1 text-[15px] leading-snug">{old.length === 1 ? '1 item do seu checklist antigo já está' : `${old.length} itens do seu checklist antigo já estão`} nesta rotina: <span className="text-soft">{old.map((i) => i.name).join(', ')}.</span></p>
              <button className="btn btn-rim text-sm" onClick={() => ask({ title: 'Tirar os repetidos?', text: `Saem de Outros Cuidados: ${old.map((i) => i.name).join(', ')}. O XP já ganho continua.`, confirm: 'Tirar', run: () => tell(dropCovered()) })}>Tirar repetidos</button>
            </div>
          )}
          <p className="mt-5 text-center text-sm text-soft">Guia geral, não substitui consulta. Ardeu ou descamou, pare de usar. Na gravidez, com acne forte ou pele sensibilizada, fale com um dermatologista antes de usar ácidos.</p>
        </>
      )}

      {watching && profile && <HowTo s={s} videoKey={`${profile}-${watching.step.id}`} step={watching.step} n={watching.n} onClose={() => setWatching(null)}
        onProducts={() => { setWatching(null); onProducts(watching.step.products.category, watching.step.products.query); }} />}
    </Section>
  );
}

function TurnPath({ s, turn, title, onWatch }: { s: State; turn: Turn; title: string; onWatch: (step: Step, n: number) => void }) {
  const { steps, next, count, complete } = turnSteps(s, turn);
  const { done, videos, profile } = s.alchemy.care;
  const Icon = ICON[turn];
  const onlyOptional = steps.every((x) => done[x.id] || x.badge === 'Opcional');
  return (
    <>
      <div className="mb-4 flex items-center gap-2 border-b border-line pb-2">
        <Icon size={20} className="text-gold" /><h3 className="flex-1 text-lg">{title}</h3><span className="font-hud font-bold" aria-label={`${count} de ${steps.length} passos`}>{count}/{steps.length}</span>
      </div>
      <ol>
        {steps.map((st, i) => (
          <PathStep key={st.id} st={st} n={i + 1} done={!!done[st.id]} next={next?.id === st.id} saved={!!videos[`${profile}-${st.id}`]} onWatch={() => onWatch(st, i + 1)} />
        ))}
      </ol>
      <p className={`mt-4 text-center text-[15px] ${complete ? 'font-semibold text-gain' : 'text-soft'}`}>
        {complete ? 'Turno completo. Bom trabalho.' : onlyOptional ? <>Só falta o opcional. Não usa? O Modo Iniciante fecha o turno sem ele.</> : <>Complete todos os passos: <b className="text-gold">+{TURN_BONUS.gold} de Ouro</b></>}
      </p>
    </>
  );
}

function PathStep({ st, n, done, next, saved, onWatch }: { st: Step; n: number; done: boolean; next: boolean; saved: boolean; onWatch: () => void }) {
  const flash = usePulse(done, (now, old) => now && !old);
  return (
    <li className={`path-step flex gap-3 ${done ? 'is-done' : next ? 'is-next' : ''}`} aria-current={next ? 'step' : undefined}>
      <span className="grid size-11 shrink-0 place-items-center" aria-hidden>
        <span className={`grid size-8 rotate-45 place-items-center border transition-colors ${done ? 'border-gain bg-gain text-void' : next ? 'border-system bg-system/20 text-[#d9f8ff]' : 'border-gold/60 bg-gold/5 text-gold'}`}>
          <b className="-rotate-45 font-hud">{done ? <Check size={18} strokeWidth={3} className={flash ? 'check-pop' : ''} /> : n}</b>
        </span>
      </span>
      <div className={`inner relative min-w-0 flex-1 p-3.5 transition-colors ${next ? 'next-step' : ''}`}>
        {flash > 0 && <span key={flash} className="row-flash !inset-0" />}
        {next && <p className="mb-1 font-hud text-sm font-bold text-system">Próximo passo</p>}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <b className={`text-[17px] leading-tight ${done ? 'text-soft' : ''}`}>Passo {n}: {st.title}</b>
          {st.badge && <span className={`rounded-xs border px-1.5 text-[13px] font-semibold ${st.badge === 'Obrigatório' ? 'border-gold/70 text-gold' : 'border-line text-soft'}`}>{st.badge}</span>}
        </p>
        <p className={`mt-1 leading-snug ${done ? 'text-soft' : ''}`}>{st.what}</p>
        {st.warning && !done && <p className="mt-1 text-sm text-[#f0d68a]">{st.warning}.</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn btn-line flex-1 !gap-1.5 !px-2 text-sm whitespace-nowrap" aria-label={`Ver como fazer: ${st.title}`} onClick={onWatch}><Play size={15} className="fill-current text-system" />Ver como fazer{saved && <Star size={14} className="fill-gold text-gold" aria-label="com vídeo salvo" />}</button>
          <button className={`btn flex-1 !gap-1.5 !px-2 text-sm whitespace-nowrap ${done ? 'btn-line' : next ? 'btn-gold' : 'btn-rim'}`} role="checkbox" aria-checked={done} aria-label={`Passo ${n}: ${st.title}`} onClick={() => tell(toggleCare(st.id))}>
            {done ? <><Undo2 size={15} />Desfazer</> : <><Check size={16} />Concluir<span className="max-sm:hidden">+{ROUTINE_REWARD.xp} XP</span></>}
          </button>
        </div>
      </div>
    </li>
  );
}

/** O YouTube recusa o player quando a página está dentro de outra ou aberta como arquivo. */
const canEmbed = () => window.top === window.self && location.protocol.startsWith('http');

function HowTo({ s, step, n, videoKey, onClose, onProducts }: { s: State; step: Step; n: number; videoKey: string; onClose: () => void; onProducts: () => void }) {
  const video = s.alchemy.care.videos[videoKey];
  const [link, setLink] = useState('');
  const [error, setError] = useState(false);
  const { skin } = s.alchemy.care;
  return (
    <Modal title={`Passo ${n}: ${step.title}`} onClose={onClose} className="player">
      <ol className="space-y-2">
        {step.how.map((x, i) => <li key={i} className="flex gap-3 leading-snug"><b className="w-4 shrink-0 text-right font-hud text-system">{i + 1}</b><span>{x}</span></li>)}
      </ol>
      <p className="mt-3 text-[15px] leading-snug text-soft"><b className="text-gold">{skin ? `Para pele ${skin}: ` : 'Qual usar: '}</b>{step.pick}</p>

      {video && (canEmbed() ? (
        <div className="mt-4 aspect-video w-full border border-gold/50 bg-black">
          <iframe key={video.id} className="size-full" src={`https://www.youtube-nocookie.com/embed/${video.id}?rel=0&playsinline=1`} title={video.title || `Vídeo: ${step.title}`} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        </div>
      ) : <p className="mt-4 border border-line bg-void p-4 text-center text-soft">Seu vídeo está salvo. Nesta visualização o player não abre aqui dentro; no site hospedado ele toca nesta janela.</p>)}

      <div className="mt-4 grid gap-2">
        {video && <a className="btn btn-line" href={youtubeWatch(video.id)} target="_blank" rel="noopener noreferrer"><Star size={16} className="fill-gold text-gold" />Abrir meu vídeo favorito</a>}
        <a className="btn btn-gold" href={youtubeSearch(step.search)} target="_blank" rel="noopener noreferrer"><ExternalLink size={17} />Abrir Tutorial no YouTube</a>
        <button className="btn btn-line" onClick={onProducts}><ShoppingCart size={17} />Ver produtos para este passo</button>
      </div>

      <form className="mt-5 border-t border-line pt-4" onSubmit={(e) => {
        e.preventDefault();
        const id = youtubeId(link);
        setError(!id);
        if (!id) return;
        tell(saveVideo(videoKey, { id, title: '' }));
        setLink('');
      }}>
        <label htmlFor="video-link" className="mb-1 block font-medium">{video ? 'Trocar meu vídeo favorito' : 'Salvar meu vídeo favorito'} <span className="text-sm text-soft">(Link do YouTube)</span></label>
        <div className="flex gap-2">
          <input id="video-link" className="field min-w-0 flex-1" inputMode="url" autoComplete="off" placeholder="Cole o link aqui" value={link} onChange={(e) => { setLink(e.target.value); setError(false); }} />
          <button className="btn btn-rim !px-4" disabled={!link.trim()}>Salvar</button>
        </div>
        {error && <p role="alert" className="mt-2 text-[#ff8a8a]">Não reconheci esse link. Cole o endereço de um vídeo do YouTube.</p>}
        {video && <button type="button" className="mt-2 flex min-h-11 items-center gap-2 text-sm text-soft hover:text-ink" onClick={() => tell(saveVideo(videoKey, null))}><Trash2 size={16} />Remover vídeo salvo</button>}
      </form>
    </Modal>
  );
}
