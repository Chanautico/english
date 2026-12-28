import { BookOpen, Coins, Flame, Lock, Pencil, Skull, Swords, Wallet } from 'lucide-react';
import { useState } from 'react';
import { canCheckIn, checkIn, inscribeSpell, renamePlayer } from '../actions';
import { longDate, money, num, shortDate } from '../format';
import { ATTR_META } from '../meta';
import { attrXpToNext, balance, graceReward, nextBoss, QUEST_REWARD, SPELLS, titleFor, xpToNext } from '../rules';
import { ATTRS, type Attr, type State } from '../schema';
import { tell } from '../store';
import { Sigil } from '../Sigil';
import { Bar, Empty, FormModal, Modal, Section } from '../ui';

export function Status({ s, go }: { s: State; go: (tab: string) => void }) {
  const [open, setOpen] = useState<'name' | 'grace' | Attr | null>(null);
  const close = () => setOpen(null);
  const p = s.player;
  const next = xpToNext(p.level);
  const done = s.quests.filter((q) => q.paid).length;
  const near = nextBoss(s);
  const ready = canCheckIn(s);

  return (
    <div className="space-y-4">
      <section className="card grid items-center gap-5 sm:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] sm:gap-8 lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]">
        <Sigil s={s} className="mx-auto w-full max-w-72 sm:max-w-none" />
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <h1 className="min-w-0 text-3xl leading-tight break-words lg:text-4xl">{p.name}</h1>
            <button aria-label="Editar nome" className="grid size-11 shrink-0 place-items-center text-soft hover:text-ink" onClick={() => setOpen('name')}><Pencil size={17} /></button>
          </div>
          <p className="text-lg text-ink">{titleFor(p.level)}, nível {p.level}</p>
          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold text-system">XP geral</span><span>{num(p.xp)} / {num(next)}</span></div>
            <Bar value={p.xp} max={next} label="XP geral" thick />
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4">
            <div><dt className="flex items-center gap-1.5 text-sm text-soft"><Coins size={16} className="text-gold" />Moedas de Ouro</dt><dd className="mt-0.5 text-2xl font-semibold">{num(p.gold)}</dd></div>
            <div><dt className="flex items-center gap-1.5 text-sm text-soft"><Flame size={16} className="text-gold" />Streak</dt><dd className="mt-0.5 text-2xl font-semibold">{p.streak} {p.streak === 1 ? 'dia' : 'dias'}</dd><dd className="text-sm text-soft">Recorde: {p.bestStreak}</dd></div>
          </dl>
          <button className="btn btn-gold mt-5 w-full" disabled={!ready} onClick={() => setOpen('grace')}><Flame size={18} />Sítio de Graça (Check-in Noturno)</button>
          {!ready && <p className="mt-2 text-sm text-soft">Dia encerrado. As missões abaixo já são de {longDate(s.day)}.</p>}
        </div>
      </section>

      <section aria-label="Resumo do dia" className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
        {[
          { icon: Swords, label: 'Missões diárias', value: `${done}/${s.quests.length}`, sub: done === s.quests.length ? 'Tudo concluído' : `${s.quests.filter((q) => q.mandatory && !q.paid).length} obrigatórias pendentes`, tab: 'missoes' },
          { icon: Wallet, label: 'Saldo atual', value: money(balance(s)), sub: 'Já descontados os cofres', tab: 'tesouraria' },
          { icon: Skull, label: 'Boss mais perto de cair', value: near ? `${num(near.hp)} HP` : 'Nenhum vivo', sub: near?.boss.name ?? 'Invoque um novo Boss', tab: 'missoes' },
        ].map(({ icon: Icon, label, value, sub, tab }) => (
          <button key={label} onClick={() => go(tab)} className="bg-card p-4 text-left transition-colors hover:bg-raised">
            <span className="flex items-center gap-1.5 text-sm text-soft"><Icon size={16} />{label}</span>
            <span className="mt-1 block text-2xl font-semibold">{value}</span>
            <span className="block truncate text-sm text-soft">{sub}</span>
          </button>
        ))}
      </section>

      <Section title="Grimório" note="Cada atributo é um capítulo. Subir de nível abre páginas com novas rotinas.">
        <div className="grid gap-3 sm:grid-cols-2">
          {ATTRS.map((a) => {
            const { level, xp } = s.attributes[a];
            const { name, icon: Icon, text } = ATTR_META[a];
            const pages = SPELLS[a].filter((x) => x.level <= level).length;
            return (
              <button key={a} onClick={() => setOpen(a)} className="rounded-md border border-line bg-void p-4 text-left transition-colors hover:border-gold/60">
                <span className="flex items-center gap-2"><Icon size={20} className="text-system" /><span className="flex-1 font-semibold">{name}</span><span className="font-semibold text-gold">Nv. {level}</span></span>
                <span className="mt-1 mb-3 block text-sm text-soft">{text}</span>
                <Bar value={xp} max={attrXpToNext(level)} label={`XP de ${name}`} />
                <span className="mt-2 flex justify-between gap-2 text-sm text-soft"><span>{xp} / {attrXpToNext(level)} XP</span><span className="flex items-center gap-1"><BookOpen size={14} />{pages} de {SPELLS[a].length} páginas</span></span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Registros do Sítio de Graça">
        {s.journal.length === 0 ? <Empty>Seu primeiro check-in noturno aparece aqui.</Empty> : (
          <ul className="max-h-96 overflow-y-auto">
            {s.journal.slice(0, 60).map((j) => (
              <li key={j.id} className="border-b border-line py-3 last:border-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-semibold">{shortDate(j.date)}{j.auto && <span className="font-normal text-soft"> sem check-in</span>}</span>
                  <span className={`text-sm ${j.success ? 'text-gain' : 'text-[#ff8a8a]'}`}>{j.done}/{j.total} missões, streak {j.streak}</span>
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

function Chapter({ s, attr, onClose }: { s: State; attr: Attr; onClose: () => void }) {
  const level = s.attributes[attr].level;
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal title={`Capítulo da ${ATTR_META[attr].name}`.replace('da Intelecto', 'do Intelecto')} onClose={onClose}>
      <p className="mb-3 text-soft">Inscreva uma página para transformá-la em missão diária opcional.</p>
      <ul>
        {SPELLS[attr].map((x) => {
          const locked = x.level > level;
          const used = s.quests.some((q) => q.spellId === x.id);
          const r = QUEST_REWARD[x.difficulty];
          return (
            <li key={x.id} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
              <div className="min-w-0 flex-1">
                <p className={`font-medium ${locked ? 'text-soft' : ''}`}>{x.name}</p>
                <p className="text-sm text-soft">{locked ? `Abre no nível ${x.level} de ${ATTR_META[attr].name}` : `${x.text} +${r.xp} XP e +${r.gold} Ouro.`}</p>
              </div>
              {locked ? <Lock size={18} className="mr-3 shrink-0 text-soft" aria-label="Selada" /> :
                <button className="btn btn-line shrink-0 !px-3 text-sm" disabled={used} onClick={() => setError(inscribeSpell(attr, x))}>{used ? 'Inscrita' : 'Inscrever'}</button>}
            </li>
          );
        })}
      </ul>
      {error && <p role="alert" className="mt-3 text-[#ff8a8a]">{error}</p>}
    </Modal>
  );
}

function Grace({ s, onClose }: { s: State; onClose: () => void }) {
  const [day] = useState(s.day);
  const [note, setNote] = useState('');
  const pending = s.quests.filter((q) => !q.paid);
  const must = pending.filter((q) => q.mandatory);
  const routine = s.alchemy.routine.filter((r) => r.paid).length;
  const reward = graceReward(s.player.streak + 1);
  const { water } = s.alchemy;
  return (
    <Modal title="Sítio de Graça" onClose={onClose}>
      <p className="text-soft first-letter:uppercase">{longDate(day)}</p>
      <dl className="my-4 grid grid-cols-3 gap-3 rounded-md border border-line bg-void p-3 text-center">
        {[['Missões', `${s.quests.length - pending.length}/${s.quests.length}`], ['Rotina', `${routine}/${s.alchemy.routine.length}`], ['Água', `${num(water.ml)} ml`]].map(([k, v]) => (
          <div key={k}><dt className="text-sm text-soft">{k}</dt><dd className="text-lg font-semibold">{v}</dd></div>
        ))}
      </dl>
      {must.length > 0 ? (
        <div className="rounded-md border border-blood/60 bg-blood/10 p-3">
          <p className="font-semibold text-[#ff8a8a]">Obrigatórias pendentes. Encerrar agora zera seu streak.</p>
          <ul className="mt-1 list-disc pl-5">{must.map((q) => <li key={q.id}>{q.name}</li>)}</ul>
        </div>
      ) : <p className="rounded-md border border-gain/50 bg-gain/10 p-3">Obrigatórias cumpridas. Streak vai para {s.player.streak + 1}, com +{reward.xp} XP de Disciplina e +{reward.gold} Ouro.</p>}
      <label htmlFor="grace-note" className="mt-4 mb-1 block text-sm font-medium text-soft">Nota do dia (opcional)</label>
      <textarea id="grace-note" className="field" rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} placeholder="O que funcionou hoje?" />
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn btn-line" onClick={onClose}>Voltar</button>
        <button className={`btn ${must.length ? 'btn-red' : 'btn-gold'}`} onClick={() => { tell(checkIn(day, note)); onClose(); }}>Encerrar Dia</button>
      </div>
    </Modal>
  );
}
