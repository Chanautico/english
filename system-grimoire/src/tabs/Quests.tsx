import { CalendarClock, ChevronDown, Copy, EllipsisVertical, Flame, Pause, Pencil, Play, ScrollText, Skull, Swords, Trash2, TriangleAlert, Vault } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { deleteBoss, deleteQuest, endRest, pauseQuest, saveBoss, saveQuest, startRest, NEW_VAULT, toggleQuest, toggleStep, vaultForBoss } from '../actions';
import { addDays, money, moneyInput, monthName, num, parseMoney, shortDate, today, uid } from '../format';
import { ATTR_META, ATTR_OPTIONS } from '../meta';
import { applyTemplate, BOSS_TEMPLATES } from '../journey';
import { activeQuests, bossHp, bossPlan, penaltyRisk, QUEST_REWARD, stepHp, STEP_REWARD } from '../rules';
import { DIFFS, type Attr, type Boss, type BossStep, type Difficulty, type Quest, type State } from '../schema';
import { tell } from '../store';
import { Heatmap } from '../Heatmap';
import { FlameIcon } from '../Scene';
import { ActionSheet, AddBtn, ask, Bar, CheckRow, Chip, DIFF_LABEL, Empty, FormModal, goTo, IconBtn, RowActions, Section, StepsEditor } from '../ui';

export function Quests({ s }: { s: State }) {
  /** id null = criar (com data, a partir de uma cópia) */
  const [quest, setQuest] = useState<{ id: string | null; data?: Quest } | null>(null);
  const [menu, setMenu] = useState<Quest | null>(null);
  const [resting, setResting] = useState(false);
  const [boss, setBoss] = useState<Boss | 'new' | null>(null);
  const active = activeQuests(s);
  const paused = s.quests.filter((x) => x.paused);
  const done = active.filter((x) => x.paid).length;
  const q = quest?.data;
  const hunts = (id: string) => s.bosses.filter((b) => b.questId === id && bossHp(b).hp > 0).map((b) => b.name).join(', ');
  const groups: [string, Quest[]][] = [
    ['Obrigatórias', active.filter((x) => x.mandatory)],
    ['Opcionais', active.filter((x) => !x.mandatory)],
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
    {s.rest && (
      <div className="card card-gold mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className="text-gold"><FlameIcon size={30} /></span>
        <p className="min-w-48 flex-1 leading-snug"><b className="font-title text-gold">Descanso na Fogueira</b>
          <span className="block text-sm text-soft">{s.rest.until ? `Até ${shortDate(s.rest.until)}. ` : ''}Seu streak de {s.player.streak} {s.player.streak === 1 ? 'dia' : 'dias'} está protegido. Missões feitas ainda dão XP.</span></p>
        <button className="btn btn-rim" onClick={() => tell(endRest())}>Voltar à jornada</button>
      </div>
    )}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="space-y-4">
      <Section tour="missoes" title="Missões Diárias" note={`${done} de ${active.length} concluídas. ${s.rest ? 'Em descanso, nada quebra o streak.' : 'Falhar em uma obrigatória zera o streak.'}`} action={<AddBtn onClick={() => setQuest({ id: null })}>Missão</AddBtn>}>
        <Bar value={done} max={active.length} label="Missões concluídas" />
        {active.length === 0 && <Empty>{paused.length ? 'Todas as missões estão pausadas. O streak fica congelado.' : 'Nenhuma missão. Crie a primeira.'}</Empty>}
        {groups.map(([title, list]) => list.length > 0 && (
          <div key={title} className="mt-4">
            <h3 className="font-sans text-sm font-semibold !text-soft">{title}</h3>
            <ul>
              {list.map((x) => (
                <CheckRow key={x.id} done={!!x.paid} title={x.name} onToggle={() => tell(toggleQuest(x.id))}
                  detail={<>{ATTR_META[x.attr].name}, {DIFF_LABEL[x.difficulty].toLowerCase()} <span className="whitespace-nowrap text-system">+{QUEST_REWARD[x.difficulty].xp} XP</span> <span className="whitespace-nowrap text-gold">+{QUEST_REWARD[x.difficulty].gold} Ouro</span>{hunts(x.id) && <span className="mt-0.5 flex items-center gap-1.5 text-[#e2c05a]"><Skull size={14} className="shrink-0" />Enfraquece: {hunts(x.id)}</span>}</>}
                  actions={<IconBtn label={`Opções de ${x.name}`} onClick={() => setMenu(x)}><EllipsisVertical size={19} /></IconBtn>} />
              ))}
            </ul>
          </div>
        ))}
        {paused.length > 0 && (
          <div className="mt-4">
            <h3 className="font-sans text-sm font-semibold !text-soft">Pausadas</h3>
            <ul>{paused.map((x) => (
              <li key={x.id} className="flex items-center gap-2 border-b border-line py-1 last:border-0">
                <Pause size={18} className="mx-0.5 shrink-0 text-soft" /><span className="min-w-0 flex-1 break-words text-soft">{x.name}</span>
                <button className="btn btn-line !px-3 text-sm" onClick={() => tell(pauseQuest(x.id, false))}>Retomar</button>
                <IconBtn label={`Opções de ${x.name}`} onClick={() => setMenu(x)}><EllipsisVertical size={19} /></IconBtn>
              </li>
            ))}</ul>
          </div>
        )}
        {!s.rest && <button className="btn btn-rim mt-4 w-full" onClick={() => setResting(true)}><Flame size={18} />Modo Descanso na Fogueira</button>}
      </Section>
      <Heatmap s={s} />
      </div>

      <Section tour="bosses" tone="gold" title="Bosses" note="Seus grandes sonhos. Cada etapa concluída tira HP." action={<AddBtn onClick={() => setBoss('new')}>Boss</AddBtn>}>
        {bosses.length === 0 && <Empty>Nenhum Boss à vista. Qual é o seu próximo grande sonho?</Empty>}
        <div className="space-y-4">
          {bosses.map(({ b, hp, max }, i) => <BossCard key={b.id} s={s} startOpen={i === 0} b={b} hp={hp} max={max} onEdit={() => setBoss(b)} />)}
        </div>
      </Section>

      {quest && (
        <FormModal title={quest.id ? 'Editar missão' : q ? 'Duplicar missão' : 'Nova missão diária'} onClose={() => setQuest(null)}
          initial={{ name: q ? (quest.id ? q.name : `${q.name} (cópia)`) : '', attr: q?.attr ?? 'vitalidade', difficulty: q?.difficulty ?? 'media', mandatory: (q?.mandatory ?? true) ? '1' : '' }}
          fields={[
            { key: 'name', label: 'Nome' },
            { key: 'attr', label: 'Atributo', type: 'select', options: ATTR_OPTIONS },
            { key: 'difficulty', label: 'Dificuldade', type: 'select', options: DIFFS.map((d) => [d, `${DIFF_LABEL[d]}: ${QUEST_REWARD[d].xp} XP e ${QUEST_REWARD[d].gold} Ouro`]) },
            { key: 'mandatory', label: 'Obrigatória', type: 'check', hint: 'Se ficar pendente, leva ao Juramento Quebrado.' },
          ]}
          onSubmit={(v) => saveQuest(quest.id, { name: v.name, attr: v.attr as Attr, difficulty: v.difficulty as Difficulty, mandatory: v.mandatory === '1' })} />
      )}
      {menu && <ActionSheet title={menu.name} onClose={() => setMenu(null)} actions={[
        { label: 'Editar', icon: <Pencil size={19} />, run: () => setQuest({ id: menu.id, data: menu }) },
        { label: 'Duplicar', icon: <Copy size={19} />, run: () => setQuest({ id: null, data: menu }) },
        menu.paused
          ? { label: 'Retomar', icon: <Play size={19} />, run: () => tell(pauseQuest(menu.id, false)) }
          : { label: 'Pausar', hint: 'Some do dia e não conta para o streak até você retomar', icon: <Pause size={19} />, run: () => tell(pauseQuest(menu.id, true)) },
        { label: 'Excluir', icon: <Trash2 size={19} />, danger: true, run: () => ask({ title: 'Excluir missão?', text: `"${menu.name}" sai da sua lista diária. O XP já ganho continua.`, confirm: 'Excluir', run: () => tell(deleteQuest(menu.id)) }) },
      ]} />}
      {resting && <FormModal title="Descanso na Fogueira" submit="Descansar" onClose={() => setResting(false)} initial={{ until: '' }}
        presets={[{ title: 'Para viagem, doença ou uma pausa merecida. Seu streak congela em vez de quebrar.', items: [3, 7, 14].map((n) => ({ label: `${n} dias`, values: { until: addDays(s.day, n - 1) } })) }]}
        fields={[{ key: 'until', label: 'Último dia de descanso', type: 'date', optional: true, hint: 'Vazio = até você voltar.' }]}
        onSubmit={(v) => startRest(v.until || null)} />}
      {boss && <BossForm s={s} boss={boss === 'new' ? null : boss} onClose={() => setBoss(null)} />}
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

function BossCard({ s, b, hp, max, startOpen, onEdit }: { s: State; startOpen: boolean; b: Boss; hp: number; max: number; onEdit: () => void }) {
  const dead = hp === 0;
  const [open, setOpen] = useState(startOpen);
  const done = b.steps.filter((x) => x.paid).length;
  return (
    <article id={`boss-${b.id}`} className={`group relative border bg-void/60 p-4 transition-colors ${dead ? 'border-gain/40' : 'border-gold/30 hover:border-gold/70'}`}>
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
      {!dead && <Plan s={s} b={b} />}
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

/** Custo e cofre, prazo e hábito ligado. Só aparece o que foi preenchido. */
function Plan({ s, b }: { s: State; b: Boss }) {
  const { vault, saved, missing, monthsLeft, perMonth, quest } = bossPlan(s, b);
  if (!b.cost && !b.deadline && !quest) return null;
  const month = b.deadline && monthName(b.deadline).replace(/^./, (c) => c.toUpperCase());
  return (
    <div className="mt-3 divide-y divide-line border-y border-line">
      {!!b.cost && (vault ? (
        <button className="block w-full py-2.5 text-left hover:bg-gold/5" onClick={() => goTo('tesouraria', `cofre-${vault.id}`)}>
          <span className="mb-1.5 flex items-center gap-2"><Vault size={18} className="shrink-0 text-gold" /><span className="min-w-0 flex-1 truncate">Cofre: {vault.name}</span><span className="shrink-0 text-sm text-gold">Ver cofre</span></span>
          <Bar value={Math.min(saved, b.cost)} max={b.cost} tone="gold" label={`Guardado para ${b.name}`} />
          <span className="mt-1.5 block text-sm text-soft"><b className="text-ink">{money(saved)}</b> de {money(b.cost)}{missing === 0 && ', valor completo'}</span>
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-2 py-2.5"><Vault size={18} className="shrink-0 text-gold" /><span className="flex-1">Custo estimado: <b>{money(b.cost)}</b></span><button className="btn btn-rim !px-3 text-sm" onClick={() => tell(vaultForBoss(b.id))}>Criar cofre</button></div>
      ))}
      {month && monthsLeft !== null && (
        <p className="flex gap-2 py-2.5 leading-snug"><CalendarClock size={18} className="mt-0.5 shrink-0 text-gold" /><span>{month}, <span className={monthsLeft < 0 ? 'text-[#ff8a8a]' : 'text-soft'}>{monthsLeft < 0 ? 'prazo vencido' : monthsLeft === 0 ? 'é este mês' : monthsLeft === 1 ? 'falta 1 mês' : `faltam ${monthsLeft} meses`}</span>{perMonth && <span className="block text-sm text-soft">Guardando <b className="text-gold">{money(perMonth)}</b> por mês, você chega lá.</span>}</span></p>
      )}
      {quest && (
        <div className="flex items-center gap-2 py-1.5"><Swords size={18} className="shrink-0 text-gold" /><p className="min-w-0 flex-1 leading-snug">{quest.name}<span className="block text-sm text-soft">Hábito ligado{b.habitDays > 0 && `, ${b.habitDays} ${b.habitDays === 1 ? 'dia de golpes' : 'dias de golpes'}`}</span></p>
          {quest.paid ? <span className="shrink-0 px-2 text-sm font-semibold text-gain">Feito hoje</span> : quest.paused ? <span className="shrink-0 px-2 text-sm text-soft">Pausado</span> : <button className="btn btn-line !px-3 text-sm" onClick={() => tell(toggleQuest(quest.id))}>Concluir hoje</button>}</div>
      )}
    </div>
  );
}

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

function BossForm({ s, boss, onClose }: { s: State; boss: Boss | null; onClose: () => void }) {
  const [steps, setSteps] = useState<BossStep[]>(boss?.steps ?? [{ id: uid(), name: '', difficulty: 'media', paid: null }]);
  const [templates, setTemplates] = useState(false);
  const thisYear = Number(today().slice(0, 4));
  const [year, month] = boss?.deadline?.split('-') ?? ['', ''];
  const years = [...new Set([...(year ? [year] : []), ...Array.from({ length: 31 }, (_, i) => String(thisYear + i))])].sort();
  return (
    <FormModal title={boss ? 'Editar Boss' : 'Novo Boss'} onClose={onClose}
      initial={{
        name: boss?.name ?? '', category: boss?.category ?? '', attr: boss?.attr ?? 'intelecto', description: boss?.description ?? '',
        cost: boss?.cost ? moneyInput(boss.cost) : '', vault: boss?.vaultId ?? '', month, year,
        quest: s.quests.some((q) => q.id === boss?.questId) ? boss!.questId! : '',
      }}
      fields={[
        { key: 'name', label: 'Nome do sonho ou objetivo' },
        { key: 'category', label: 'Categoria', half: true, suggestions: ['Moradia', 'Saúde', 'Carreira', 'Estudos', 'Viagem', 'Finanças', 'Família'] },
        { key: 'attr', label: 'Atributo', type: 'select', options: ATTR_OPTIONS, half: true },
        { key: 'description', label: 'O que fazer para realizar', type: 'area', optional: true },
        { key: 'cost', label: 'Custo estimado (R$)', type: 'money', half: true, optional: true },
        { key: 'vault', label: 'Cofre ligado', type: 'select', half: true, optional: true, options: [['', 'Nenhum'], [NEW_VAULT, 'Criar com esse valor'], ...s.treasury.vaults.map((v) => [v.id, v.name] as const)] },
        { key: 'month', label: 'Prazo alvo', type: 'select', half: true, optional: true, options: [['', 'Mês'], ...MONTHS.map((m, i) => [String(i + 1).padStart(2, '0'), m] as const)] },
        { key: 'year', label: 'Ano do prazo', type: 'select', half: true, optional: true, options: [['', 'Ano'], ...years.map((y) => [y, y] as const)] },
        { key: 'quest', label: 'Hábito diário ligado', type: 'select', optional: true, options: [['', 'Nenhum'], ...s.quests.map((q) => [q.id, q.name] as const)], hint: 'A missão que ajuda a enfraquecer este Boss. Custo, cofre, prazo e hábito são opcionais.' },
      ]}
      onSubmit={(v) => {
        const clean = steps.map((x) => ({ ...x, name: x.name.trim() })).filter((x) => x.name);
        const cost = v.cost ? parseMoney(v.cost) : null;
        if (v.cost && cost === null) return 'Custo inválido. Use algo como 60.000,00.';
        if (!!v.month !== !!v.year) return 'Escolha o mês e o ano do prazo, ou deixe os dois vazios.';
        return saveBoss(boss?.id ?? null, {
          name: v.name, category: v.category, attr: v.attr as Attr, description: v.description, steps: clean, cost,
          vaultId: v.vault || null, deadline: v.month ? `${v.year}-${v.month}` : null, questId: v.quest || null,
        });
      }}>
      {(patch, values) => (
        <>
          <button type="button" className="btn btn-rim mt-5 w-full" aria-expanded={templates} onClick={() => setTemplates(!templates)}><ScrollText size={18} />Gerar Checklist Base</button>
          {templates && (
            <div className="page-in mt-2 border border-gold/40 bg-gold/5 p-3">
              <p className="mb-2 text-sm text-soft">Escolha um modelo. As etapas entram abaixo, prontas para editar.</p>
              <div className="flex flex-wrap gap-2">
                {BOSS_TEMPLATES.map((t) => <Chip key={t.id} on={false} onClick={() => {
                  setSteps((old) => applyTemplate(old, t.id));
                  patch({ attr: t.attr, ...(values.category.trim() ? {} : { category: t.category }) });
                  setTemplates(false);
                }}>{t.label}</Chip>)}
              </div>
            </div>
          )}
          <StepsEditor steps={steps} onChange={setSteps} />
        </>
      )}
    </FormModal>
  );
}
