import { ChevronDown, Skull } from 'lucide-react';
import { useState } from 'react';
import { deleteBoss, deleteQuest, saveBoss, saveQuest, toggleQuest, toggleStep } from '../actions';
import { num, shortDate, uid } from '../format';
import { ATTR_META, ATTR_OPTIONS } from '../meta';
import { bossHp, QUEST_REWARD, stepHp, STEP_REWARD } from '../rules';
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
  const bosses = s.bosses.map((b) => ({ b, ...bossHp(b) })).sort((x, y) => Number(x.hp === 0) - Number(y.hp === 0));

  return (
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
        <div className="space-y-5">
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
  );
}

function BossCard({ b, hp, max, startOpen, onEdit }: { startOpen: boolean; b: Boss; hp: number; max: number; onEdit: () => void }) {
  const dead = hp === 0;
  const [open, setOpen] = useState(startOpen);
  const done = b.steps.filter((x) => x.paid).length;
  return (
    <article className={`border-b border-gold/30 pb-4 last:border-0 last:pb-0`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className={`text-xl leading-snug ${dead ? '!text-soft' : ''}`}>{b.name}</h3>
          <p className="mt-0.5 text-sm text-soft">{b.category}, dá XP de {ATTR_META[b.attr].name}</p>
        </div>
        <RowActions name={b.name} onEdit={onEdit}
          onDelete={() => ask({ title: 'Excluir Boss?', text: `"${b.name}" e todas as etapas serão apagados. O XP já ganho continua.`, confirm: 'Excluir', run: () => tell(deleteBoss(b.id)) })} />
      </div>
      {dead ? (
        <p className="mt-3 flex items-center gap-2 rounded border border-gain/50 bg-gain/10 px-3 py-2 font-semibold text-gain"><Skull size={18} />DERROTADO{b.defeatedAt && <span className="font-normal text-ink"> em {shortDate(b.defeatedAt)}</span>}</p>
      ) : (
        <div className="mt-3">
          <div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold text-[#ff8a8a]">HP</span><span>{num(hp)} / {num(max)}</span></div>
          <div className="flex items-center"><i className="size-2.5 shrink-0 rotate-45 bg-gold" /><div className="-mx-1 min-w-0 flex-1 border-y border-gold/70"><Bar value={hp} max={max} tone="blood" label={`HP de ${b.name}`} thick /></div><i className="size-2.5 shrink-0 rotate-45 bg-gold" /></div>
        </div>
      )}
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
