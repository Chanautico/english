import { Coins, Flame, Lock, Pencil, Skull, Swords, Wallet, X } from 'lucide-react';
import { useState } from 'react';
import { canCheckIn, checkIn, endDemo, inscribeSpell, renamePlayer } from '../actions';
import { longDate, money, num, shortDate } from '../format';
import { ATTR_META } from '../meta';
import { activeQuests, attrXpToNext, attrXpUntil, balance, graceReward, nextBoss, QUEST_REWARD, restCovers, SPELLS, titleFor, xpToNext } from '../rules';
import { ATTRS, type Attr, type State } from '../schema';
import { TURNS, turnSteps } from '../skincare';
import { tell } from '../store';
import { Atmosphere, Bonfire, FlameIcon, Hero } from '../Scene';
import { Tome } from '../Tome';
import { Bar, Empty, FormModal, Modal, Section } from '../ui';

export function Status({ s, go, onNewJourney }: { s: State; go: (tab: string) => void; onNewJourney: () => void }) {
  const [open, setOpen] = useState<'name' | 'grace' | Attr | null>(null);
  const close = () => setOpen(null);
  const p = s.player;
  const next = xpToNext(p.level);
  const active = activeQuests(s);
  const done = active.filter((q) => q.paid).length;
  const must = active.filter((q) => q.mandatory && !q.paid).length;
  const near = nextBoss(s);
  const ready = canCheckIn(s);

  return (
    <div className="space-y-4">
      <div className="relative -mx-4 -mt-4 grid sm:mx-0 sm:mt-0 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:items-stretch sm:gap-5">
        <div className="relative flex min-h-[25rem] flex-col justify-end sm:min-h-[34rem]">
          <Hero progress={p.xp / next} className="hero absolute top-0 left-1/2 h-[calc(100%-4.5rem)] w-[20rem] -translate-x-1/2 sm:w-full" />
          <Bonfire className="absolute top-0 left-1/2 h-[calc(100%-4.5rem)] w-[20rem] -translate-x-1/2 sm:w-full" />
          <Atmosphere />
          <div className="group relative px-4 pb-4 text-center">
            <div className="flex items-center justify-center pl-11">
              <h1 className="min-w-0 text-4xl leading-tight break-words text-[#f3dc93] [text-shadow:0_2px_14px_#000]">{p.name}</h1>
              <button aria-label="Editar nome" className="grid size-11 shrink-0 place-items-center text-soft hover:text-ink" onClick={() => setOpen('name')}><Pencil size={17} /></button>
            </div>
            <div className="relative mx-auto my-1 max-w-64"><div className="orn" /><div className="runes absolute inset-x-0 -top-1.5" /></div>
            <p className="font-title text-lg [text-shadow:0_2px_10px_#000]">{titleFor(p.level)}</p>
          </div>
        </div>

        <section data-tour="status" className="card mx-4 flex flex-col sm:mx-0" aria-labelledby="status-title">
          <h2 id="status-title" className="hud-title mx-auto border border-system/60 bg-system/10 px-8 py-1.5 text-2xl">STATUS</h2>
          <div className="mt-4 flex items-end gap-4">
            <p className="shrink-0 text-center leading-none"><span className="block font-hud text-6xl font-bold text-[#d9f8ff] [text-shadow:0_0_24px_rgb(0_212_255/0.8)]">{p.level}</span><span className="mt-1 block text-sm text-soft">Nível</span></p>
            <div className="min-w-0 flex-1 pb-1">
              <div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold text-system">XP geral</span><span>{num(p.xp)} / {num(next)}</span></div>
              <Bar value={p.xp} max={next} label="XP geral" thick />
              <p className="mt-2 flex flex-wrap justify-between gap-x-4 text-[15px]">
                <span className="flex items-center gap-1.5"><Coins size={17} className="text-gold" /><b>{num(p.gold)}</b> Ouro</span>
                <span className="flex items-center gap-1.5"><Flame size={17} className="text-gold" /><b>{p.streak}</b> {p.streak === 1 ? 'dia' : 'dias'}<span className="text-soft">(recorde {p.bestStreak})</span></span>
              </p>
            </div>
          </div>

          <ul className="my-4 border-t border-system/30">
            {ATTRS.map((a) => {
              const { level, xp } = s.attributes[a];
              const { name, icon: Icon, text } = ATTR_META[a];
              return (
                <li key={a} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-line py-2.5">
                  <Icon size={24} className="text-system" />
                  <div><p className="flex items-baseline justify-between gap-2"><span className="font-hud font-bold">{name}</span><span className="text-sm text-soft">{xp} / {attrXpToNext(level)}</span></p>
                    <p className="mb-1.5 text-sm leading-snug text-soft">{text}</p><Bar value={xp} max={attrXpToNext(level)} label={`XP de ${name}`} /></div>
                  <span className="w-9 text-right font-hud text-3xl font-bold text-[#d9f8ff]" aria-label={`nível ${level}`}>{level}</span>
                </li>
              );
            })}
          </ul>
          <button data-tour="fogueira" className="btn btn-gold btn-grace mt-auto w-full" disabled={!ready} onClick={() => setOpen('grace')}><FlameIcon size={26} /><span className="leading-tight"><span className="block">Descansar na Fogueira</span><span className="block text-sm">(Sítio de Graça)</span></span></button>
          <p className="mt-2 text-center text-sm text-soft">{ready ? 'Check-in noturno: encerra o dia e renova as missões' : `Dia encerrado. As missões já são de ${longDate(s.day)}.`}</p>
        </section>
      </div>

      {s.settings.demo && (
        <div className="card card-gold flex flex-wrap items-center gap-x-4 gap-y-3">
          <p className="min-w-56 flex-1 leading-snug"><b className="font-title text-gold">Você está vendo dados de exemplo</b><span className="block text-sm text-soft">Explore à vontade. Quando quiser, crie seu personagem e comece no nível 1.</span></p>
          <span className="flex flex-wrap gap-2"><button className="btn btn-gold" onClick={onNewJourney}>Iniciar minha jornada</button><button className="btn btn-line" onClick={() => tell(endDemo())}>Agora não</button></span>
        </div>
      )}

      <section aria-label="Resumo do dia" className="card !p-0 grid divide-line max-sm:divide-y sm:grid-cols-3 sm:divide-x">
        {[
          { icon: Swords, label: 'Missões diárias', value: `${done}/${active.length}`, sub: !active.length ? 'Nenhuma missão ativa' : s.rest ? 'Em descanso, streak protegido' : done === active.length ? 'Tudo concluído' : must === 1 ? '1 obrigatória pendente' : `${must} obrigatórias pendentes`, tab: 'missoes' },
          { icon: Wallet, label: 'Saldo atual', value: money(balance(s)), sub: 'Já descontados os cofres', tab: 'tesouraria' },
          { icon: Skull, label: 'Boss mais perto de cair', value: near ? `${num(near.hp)} HP` : 'Nenhum vivo', sub: near?.boss.name ?? 'Invoque um novo Boss', tab: 'missoes' },
        ].map(({ icon: Icon, label, value, sub, tab }) => (
          <button key={label} onClick={() => go(tab)} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-3 text-left transition-colors hover:bg-system/5 sm:block sm:p-4">
            <span className="flex items-center gap-1.5 text-sm text-soft"><Icon size={16} />{label}</span>
            <span className="row-span-2 block font-hud text-2xl font-bold sm:mt-1">{value}</span>
            <span className="block truncate text-sm text-soft">{sub}</span>
          </button>
        ))}
      </section>

      <Section tone="gold" title="Grimórios" note="Abra um livro para inscrever novas rotinas. Subir o atributo de nível libera páginas.">
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4">
          {ATTRS.map((a, i) => {
            const pages = SPELLS[a].filter((x) => x.level <= s.attributes[a].level).length;
            return (
              <button key={a} onClick={() => setOpen(a)} className="group text-center" aria-label={`Abrir grimório de ${ATTR_META[a].name}, ${pages} de ${SPELLS[a].length} páginas`}>
                <span className="tome mx-auto block w-full max-w-40" style={{ animationDelay: `${i * -1.4}s` }}><Tome attr={a} className="relative w-full" /></span>
                <span className="mt-2 block font-title font-semibold text-gold">{ATTR_META[a].name}</span>
                <span className="mt-1.5 flex justify-center gap-1.5">{SPELLS[a].map((x, k) => <i key={x.id} className={`size-2.5 rotate-45 border border-gold ${k < pages ? 'bg-gold' : 'opacity-40'}`} />)}</span>
                <span className="mt-1.5 block text-sm text-soft">{pages} de {SPELLS[a].length} páginas</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section tone="gold" title="Registros do Sítio de Graça">
        {!s.journal.some((j) => !j.missed) ? <Empty>Seu primeiro check-in noturno aparece aqui.</Empty> : (
          <ul className="max-h-96 overflow-y-auto">
            {s.journal.filter((j) => !j.missed).slice(0, 60).map((j) => (
              <li key={j.id} className="border-b border-line py-3 last:border-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-semibold">{shortDate(j.date)}{j.auto && <span className="font-normal text-soft"> sem check-in</span>}</span>
                  <span className={`text-sm ${j.success ? 'text-gain' : j.rest ? 'text-gold' : 'text-[#ff8a8a]'}`}>{j.done}/{j.total} missões{j.rest && ', descanso'}, streak {j.streak}</span>
                </div>
                {j.note && <p className="mt-1 break-words whitespace-pre-line">{j.note}</p>}
                {j.pending.length > 0 && <p className="mt-1 text-sm text-soft">Pendentes: {j.pending.join('; ')}</p>}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {open === 'name' && <FormModal title="Nome do Jogador" fields={[{ key: 'name', label: 'Nome' }]} initial={{ name: p.name }} onSubmit={(v) => renamePlayer(v.name)} onClose={close} />}
      {open === 'grace' && <Grace s={s} onClose={close} />}
      {open && open !== 'name' && open !== 'grace' && <Chapter s={s} attr={open} onClose={close} />}
    </div>
  );
}

const NUMERALS = ['I', 'II', 'III', 'IV', 'V'];

/** Grimório aberto: à esquerda o progresso do capítulo, à direita os feitiços. No celular as páginas se empilham. */
function Chapter({ s, attr, onClose }: { s: State; attr: Attr; onClose: () => void }) {
  const a = s.attributes[attr];
  const { name, text } = ATTR_META[attr];
  const [error, setError] = useState<string | null>(null);
  const spells = SPELLS[attr];
  const sealed = spells.filter((x) => x.level > a.level);
  const next = sealed[0];
  return (
    <Modal bare title={`Grimório de ${name}`} onClose={onClose} className="book-window">
      <div className="book" data-attr={attr}>
        <div className="page page-left flex flex-col items-center text-center">
          <h2 className="text-2xl leading-tight">{name}</h2>
          <p className="mt-1 text-sm text-soft">{text}</p>
          <Tome attr={attr} className="my-4 w-32 max-sm:hidden" />
          <div className="mt-3 w-full">
            <div className="mb-1.5 flex justify-between text-sm"><b>Nível {a.level}</b><span>{a.xp} / {attrXpToNext(a.level)} XP</span></div>
            <Bar value={a.xp} max={attrXpToNext(a.level)} tone="gold" label={`XP de ${name}`} />
          </div>
          <p className="mt-3 font-title text-lg font-semibold text-gold">{spells.length - sealed.length} de {spells.length} páginas reveladas</p>
          <p className="text-[15px]">{next
            ? <>{sealed.length === 1 ? 'Falta 1 página' : `Faltam ${sealed.length} páginas`}. A próxima abre no nível {next.level}, em {num(attrXpUntil(a, next.level))} XP.</>
            : 'Grimório completo. Todos os feitiços são seus.'}</p>
        </div>
        <div className="page page-right">
          <h3 className="pr-10 text-lg">Feitiços</h3>
          <p className="text-sm text-soft">Inscreva um feitiço para torná-lo missão diária opcional.</p>
          <ul className="mt-1">
            {spells.map((x, i) => {
              const locked = x.level > a.level;
              const used = s.quests.some((q) => q.spellId === x.id);
              const r = QUEST_REWARD[x.difficulty];
              return (
                <li key={x.id} className="grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-x-2 border-b border-line py-2.5 last:border-0">
                  <span className={`text-center font-title text-lg font-semibold ${locked ? 'text-soft' : 'text-gold'}`} aria-hidden>{NUMERALS[i]}</span>
                  <div><p className={`leading-snug font-medium ${locked ? 'text-soft' : ''}`}>{x.name}</p>
                    <p className="text-sm leading-snug text-soft">{locked ? `Selada até o nível ${x.level}` : `${x.text} +${r.xp} XP, +${r.gold} Ouro.`}</p></div>
                  {locked ? <Lock size={18} className="mx-3 text-soft" aria-label="Selada" /> :
                    <button className="btn btn-line !px-3 text-sm" disabled={used} onClick={() => setError(inscribeSpell(attr, x))}>{used ? 'Inscrito' : 'Inscrever'}</button>}
                </li>
              );
            })}
          </ul>
          {error && <p role="alert" className="mt-3 font-semibold text-[#8f1d1d]">{error}</p>}
        </div>
        <button type="button" aria-label="Fechar grimório" onClick={onClose} className="absolute top-3 right-3 grid size-11 place-items-center text-[#654f33] hover:text-[#2b1d0e]"><X size={20} /></button>
      </div>
    </Modal>
  );
}

function Grace({ s, onClose }: { s: State; onClose: () => void }) {
  const [day] = useState(s.day);
  const [note, setNote] = useState('');
  const active = activeQuests(s);
  const resting = restCovers(s, s.day) || !active.length;
  const pending = active.filter((q) => !q.paid);
  const must = pending.filter((q) => q.mandatory);
  const turns = TURNS.map((t) => turnSteps(s, t.id));
  const care = s.alchemy.routine.length + turns.reduce((n, t) => n + t.steps.length, 0);
  const routine = s.alchemy.routine.filter((r) => r.paid).length + turns.reduce((n, t) => n + t.count, 0);
  const reward = graceReward(s.player.streak + 1);
  const { water } = s.alchemy;
  return (
    <Modal title="Sítio de Graça" onClose={onClose}>
      <p className="text-soft first-letter:uppercase">{longDate(day)}</p>
      <dl className="my-4 grid grid-cols-3 gap-3 rounded-xs border border-line bg-void p-3 text-center">
        {[['Missões', `${active.length - pending.length}/${active.length}`], ['Rotina', `${routine}/${care}`], ['Água', `${num(water.ml)} ml`]].map(([k, v]) => (
          <div key={k}><dt className="text-sm text-soft">{k}</dt><dd className="text-lg font-semibold">{v}</dd></div>
        ))}
      </dl>
      {resting && (must.length > 0 || !active.length) ? (
        <p className="rounded-xs border border-gold/50 bg-gold/10 p-3">{active.length ? 'Modo Descanso ativo' : 'Nenhuma missão ativa'}. Seu streak de {s.player.streak} {s.player.streak === 1 ? 'dia' : 'dias'} fica como está.</p>
      ) : must.length > 0 ? (
        <div className="rounded-xs border border-blood/60 bg-blood/10 p-3">
          <p className="font-semibold text-[#ff8a8a]">Obrigatórias pendentes. Encerrar agora zera seu streak.</p>
          <ul className="mt-1 list-disc pl-5">{must.map((q) => <li key={q.id}>{q.name}</li>)}</ul>
        </div>
      ) : <p className="rounded-xs border border-gain/50 bg-gain/10 p-3">Obrigatórias cumpridas. Streak vai para {s.player.streak + 1}, com +{reward.xp} XP de Disciplina e +{reward.gold} Ouro.</p>}
      <label htmlFor="grace-note" className="mt-4 mb-1 block text-sm font-medium text-soft">Nota do dia (opcional)</label>
      <textarea id="grace-note" className="field" rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} placeholder="O que funcionou hoje?" />
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn btn-line" onClick={onClose}>Voltar</button>
        <button className={`btn ${must.length && !resting ? 'btn-red' : 'btn-gold'}`} onClick={() => { tell(checkIn(day, note)); onClose(); }}>Encerrar Dia</button>
      </div>
    </Modal>
  );
}
