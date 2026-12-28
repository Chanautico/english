import { ChevronDown, Skull, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { deleteBoss, deleteQuest, saveBoss, saveQuest, toggleQuest, toggleStep } from '../actions';
import { num, shortDate, uid } from '../format';
import { ATTR_META, ATTR_OPTIONS } from '../meta';
import { bossHp, penaltyRisk, QUEST_REWARD, stepHp, STEP_REWARD } from '../rules';
import { DIFFS, type Attr, type Boss, type BossStep, type Difficulty, type Quest, type State } from '../schema';
import { tell } from '../store';
import { AddBtn, ask, Bar, CheckRow, DIFF_LABEL, Empty, FormModal, RowActions, Section, StepsEditor } from '../ui';

export function Quests({ s }: { s: State }) {
  const [quest, setQuest] = useState<Quest | 'new' | null>(null);
  const [boss, setBoss] = useState<Boss | 'new' | null>(null);
  const done = s.quests.filter((q) => q.paid).length;
  const q = quest === 'new' ? null : quest;
  const groups: [string, Quest[]][] = [
    ['Obrigatórias', s.quests.filter((x) => x.mandatory)],
    ['Opcionais', s.quests.filter((x) => !x.mandatory)],
  ];
  // Quem já estava derrotado ao abrir a aba vai para o fim. Quem cai agora fica no lugar, para a barra terminar a animação.
  const [buried] = useState(() => new Set(s.bosses.filter((b) => bossHp(b).hp === 0).map((b) => b.id)));
  const bosses = s.bosses.map((b) => ({ b, ...bossHp(b) })).sort((x, y) => Number(buried.has(x.b.id)) - Number(buried.has(y.b.id)));
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);
  const risk = penaltyRisk(s);

  return (
    <>
    {risk && (
      <div role="status" className="risk relative mb-4 flex items-center gap-3 bg-[#1a090d] px-4 py-3">
        <TriangleAlert size={22} className="shrink-0 text-blood" />
        <p className="leading-snug"><b className="font-hud text-[#ff9b9b]">Missão Diária Pendente — Risco de Penalidade</b>
          <span className="block text-sm text-soft">{risk.pending === 1 ? '1 obrigatória em aberto' : `${risk.pending} obrigatórias em aberto`}. O dia vira em até {risk.hoursLeft}h.</span></p>
      </div>
    )}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <Section title="Missões Diárias" note={`${done} de ${s.quests.length} concluídas. Falhar em uma obrigatória zera o streak.`} action={<AddBtn onClick={() => setQuest('new')}>Missão</AddBtn>}>
        <Bar value={done} max={s.quests.length} label="Missões concluídas" />
        {s.quests.length === 0 && <Empty>Nenhuma missão. Crie a primeira.</Empty>}
        {groups.map(([title, list]) => list.length > 0 && (
          <div key={title} className="mt-4">
            <h3 className="font-sans text-sm font-semibold !text-soft">{title}</h3>
            <ul>
              {list.map((x) => (
                <CheckRow key={x.id} done={!!x.paid} title={x.name} onToggle={() => tell(toggleQuest(x.id))}
                  detail={<>{ATTR_META[x.attr].name}, {DIFF_LABEL[x.difficulty].toLowerCase()} <span className="whitespace-nowrap text-system">+{QUEST_REWARD[x.difficulty].xp} XP</span> <span className="whitespace-nowrap text-gold">+{QUEST_REWARD[x.difficulty].gold} Ouro</span></>}
                  actions={<RowActions name={x.name} onEdit={() => setQuest(x)}
                    onDelete={() => ask({ title: 'Excluir missão?', text: `"${x.name}" sai da sua lista diária. O XP já ganho continua.`, confirm: 'Excluir', run: () => tell(deleteQuest(x.id)) })} />} />
              ))}
            </ul>
          </div>
        ))}
      </Section>

      <Section tone="gold" title="Bosses" note="Seus grandes sonhos. Cada etapa concluída tira HP." action={<AddBtn onClick={() => setBoss('new')}>Boss</AddBtn>}>
        {bosses.length === 0 && <Empty>Nenhum Boss à vista. Qual é o seu próximo grande sonho?</Empty>}
        <div className="space-y-4">
          {bosses.map(({ b, hp, max }, i) => <BossCard key={b.id} startOpen={i === 0} b={b} hp={hp} max={max} onEdit={() => setBoss(b)} />)}
        </div>
      </Section>

      {quest && (
        <FormModal title={q ? 'Editar missão' : 'Nova missão diária'} onClose={() => setQuest(null)}
          initial={{ name: q?.name ?? '', attr: q?.attr ?? 'vitalidade', difficulty: q?.difficulty ?? 'media', mandatory: (q?.mandatory ?? true) ? '1' : '' }}
          fields={[
            { key: 'name', label: 'Nome' },
            { key: 'attr', label: 'Atributo', type: 'select', options: ATTR_OPTIONS },
            { key: 'difficulty', label: 'Dificuldade', type: 'select', options: DIFFS.map((d) => [d, `${DIFF_LABEL[d]}: ${QUEST_REWARD[d].xp} XP e ${QUEST_REWARD[d].gold} Ouro`]) },
            { key: 'mandatory', label: 'Obrigatória', type: 'check', hint: 'Se ficar pendente, leva à Zona de Penalidade.' },
          ]}
          onSubmit={(v) => saveQuest(q?.id ?? null, { name: v.name, attr: v.attr as Attr, difficulty: v.difficulty as Difficulty, mandatory: v.mandatory === '1' })} />
      )}
      {boss && <BossForm boss={boss === 'new' ? null : boss} onClose={() => setBoss(null)} />}
    </div>
    </>
  );
}

/** Barra de chefe: a vida cai na hora, a fantasma clara escorre atrás e o golpe treme a moldura. */
function BossBar({ name, hp, max }: { name: string; hp: number; max: number }) {
  const [hit, setHit] = useState({ n: 0, damage: 0 });
  const before = useRef({ hp, max });
  useEffect(() => {
    const old = before.current;
    if (hp < old.hp && max === old.max) setHit((h) => ({ n: h.n + 1, damage: old.hp - hp }));
    before.current = { hp, max };
  }, [hp, max]);
  const width = `${max ? (hp / max) * 100 : 0}%`;
  return (
    // Dois nomes para o mesmo tremor: alternar reinicia a animação sem remontar a barra.
    <div className={`relative ${hit.n ? (hit.n % 2 ? 'shake-a' : 'shake-b') : ''}`}>
      {hit.n > 0 && <span key={hit.n} className="damage" aria-hidden>-{num(hit.damage)} HP</span>}
      <div className="boss-bar" role="progressbar" aria-label={`HP de ${name}`} aria-valuenow={hp} aria-valuemin={0} aria-valuemax={max}>
        <div className="boss-track"><div className="boss-ghost" style={{ width }} /><div className="boss-hp" style={{ width }} /></div>
      </div>
    </div>
  );
}

function BossCard({ b, hp, max, startOpen, onEdit }: { startOpen: boolean; b: Boss; hp: number; max: number; onEdit: () => void }) {
  const dead = hp === 0;
  const [open, setOpen] = useState(startOpen);
  const done = b.steps.filter((x) => x.paid).length;
  return (
    <article className={`group relative border bg-void/60 p-4 transition-colors ${dead ? 'border-gain/40' : 'border-gold/30 hover:border-gold/70'}`}>
      <div className="runes absolute inset-x-3 -top-[7px]" /><div className="runes absolute inset-x-3 -bottom-[7px]" />
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 pt-2.5 text-sm leading-tight text-soft">{b.category}, dá XP de {ATTR_META[b.attr].name}</p>
        <RowActions name={b.name} onEdit={onEdit}
          onDelete={() => ask({ title: 'Excluir Boss?', text: `"${b.name}" e todas as etapas serão apagados. O XP já ganho continua.`, confirm: 'Excluir', run: () => tell(deleteBoss(b.id)) })} />
      </div>
      <h3 className={`mb-2.5 text-xl leading-snug sm:text-[1.4rem] ${dead ? '!text-soft' : '!text-[#eedda6]'}`}>{b.name}</h3>
      <BossBar name={b.name} hp={hp} max={max} />
      {dead
        ? <p className="mt-3 flex items-center gap-2 font-semibold text-gain"><Skull size={18} />DERROTADO{b.defeatedAt && <span className="font-normal text-ink"> em {shortDate(b.defeatedAt)}</span>}</p>
        : <p className="mt-1.5 flex justify-between text-sm"><span className="font-semibold text-[#ff8a8a]">HP</span><span>{num(hp)} / {num(max)}</span></p>}
      {b.description && <p className="mt-3 break-words">{b.description}</p>}
      <button aria-expanded={open} onClick={() => setOpen(!open)} className="mt-2 flex min-h-11 w-full items-center justify-between text-left font-semibold">
        Etapas: {done} de {b.steps.length}<ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="border-t border-line">
          {b.steps.map((x) => {
            const r = STEP_REWARD[x.difficulty];
            return <CheckRow key={x.id} done={!!x.paid} title={x.name} onToggle={() => tell(toggleStep(b.id, x.id))}
              detail={<><span className="text-[#ff8a8a]">-{stepHp(x)} HP</span> <span className="whitespace-nowrap text-system">+{r.xp} XP</span> <span className="whitespace-nowrap text-gold">+{r.gold} Ouro</span></>} />;
          })}
        </ul>
      )}
    </article>
  );
}

function BossForm({ boss, onClose }: { boss: Boss | null; onClose: () => void }) {
  const [steps, setSteps] = useState<BossStep[]>(boss?.steps ?? [{ id: uid(), name: '', difficulty: 'media', paid: null }]);
  return (
    <FormModal title={boss ? 'Editar Boss' : 'Novo Boss'} onClose={onClose}
      initial={{ name: boss?.name ?? '', category: boss?.category ?? '', attr: boss?.attr ?? 'intelecto', description: boss?.description ?? '' }}
      fields={[
        { key: 'name', label: 'Nome do sonho ou objetivo' },
        { key: 'category', label: 'Categoria', half: true, suggestions: ['Moradia', 'Saúde', 'Carreira', 'Estudos', 'Viagem', 'Finanças', 'Família'] },
        { key: 'attr', label: 'Atributo', type: 'select', options: ATTR_OPTIONS, half: true },
        { key: 'description', label: 'O que fazer para realizar', type: 'area', optional: true },
      ]}
      onSubmit={(v) => {
        const clean = steps.map((x) => ({ ...x, name: x.name.trim() })).filter((x) => x.name);
        return saveBoss(boss?.id ?? null, { name: v.name, category: v.category, attr: v.attr as Attr, description: v.description, steps: clean });
      }}>
      <StepsEditor steps={steps} onChange={setSteps} />
    </FormModal>
  );
}
