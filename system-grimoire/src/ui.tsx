import { Check, Minus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { num, uid } from './format';
import { STEP_REWARD } from './rules';
import type { BossStep, Difficulty } from './schema';

export const DIFF_LABEL: Record<Difficulty, string> = { facil: 'Fácil', media: 'Média', dificil: 'Difícil' };

/** Conta quantas vezes o valor mudou na direção pedida, para disparar animações CSS por key. */
export function usePulse<T>(value: T, fires: (now: T, before: T) => boolean) {
  const [n, setN] = useState(0);
  const before = useRef(value);
  useEffect(() => {
    if (fires(value, before.current)) setN((x) => x + 1);
    before.current = value;
  }, [value]);
  return n;
}

/* ---------- Básicos ---------- */
export function Bar({ value, max, tone = 'system', label, thick }: {
  value: number; max: number; tone?: 'system' | 'blood' | 'gold' | 'gain'; label: string; thick?: boolean;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const pulse = usePulse(value / (max || 1), (now, old) => now !== old);
  const color = { system: 'bg-system text-system/60', blood: 'bg-blood text-blood/50', gold: 'bg-gold text-gold/50', gain: 'bg-gain text-gain/50' }[tone];
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.max(0, value)} aria-valuemin={0} aria-valuemax={max}
      className={`w-full overflow-hidden bg-black/60 ring-1 ring-line ${thick ? 'h-3' : 'h-1.5'}`}>
      <div className={`bar-fill relative h-full overflow-hidden ${color}`} style={{ width: `${pct}%` }}>{pulse > 0 && <span key={pulse} className="shimmer" />}</div>
    </div>
  );
}

export function CheckRow({ done, onToggle, title, detail, actions, tone = 'gain' }: {
  done: boolean; onToggle: () => void; title: string; detail?: ReactNode; actions?: ReactNode; tone?: 'gain' | 'blood';
}) {
  const flash = usePulse(done, (now, old) => now && !old);
  return (
    <li className="relative flex items-center gap-1 border-b border-line last:border-0">
      {flash > 0 && <span key={flash} className="row-flash" />}
      <button role="checkbox" aria-checked={done} onClick={onToggle} className="flex min-h-13 min-w-0 flex-1 items-center gap-3 py-2 text-left">
        <span className={`grid size-6 shrink-0 place-items-center rounded border transition-colors ${
          done ? (tone === 'gain' ? 'border-gain bg-gain text-void' : 'border-blood bg-blood text-void') : 'border-soft/60'}`}>
          {done && <Check size={16} strokeWidth={3} className={flash ? 'check-pop' : ''} />}
        </span>
        <span className="min-w-0">
          <span className={`block break-words leading-snug ${done ? 'text-soft line-through decoration-soft/50' : 'font-medium'}`}>{title}</span>
          {detail && <span className="mt-0.5 block text-sm text-soft">{detail}</span>}
        </span>
      </button>
      {actions}
    </li>
  );
}

export function IconBtn({ label, onClick, children, disabled }: { label: string; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className="grid size-11 shrink-0 place-items-center rounded-xs text-soft transition-colors hover:bg-raised hover:text-ink disabled:opacity-40">
      {children}
    </button>
  );
}
export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit?: () => void; onDelete: () => void }) {
  return (
    <span className="flex shrink-0">
      {onEdit && <IconBtn label={`Editar ${name}`} onClick={onEdit}><Pencil size={17} /></IconBtn>}
      <IconBtn label={`Excluir ${name}`} onClick={onDelete}><Trash2 size={17} /></IconBtn>
    </span>
  );
}

export function Section({ title, note, action, children, tone, tour, className = '' }: {
  title: string; tone?: 'gold'; /** Alvo do tutorial */ tour?: string; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section data-tour={tour} className={`card ${tone ? 'card-gold' : ''} ${className}`}>
      <div className="head">
        <div className="min-w-0">
          <h2 className="hud-title">{title}</h2>
          {note && <p className="mt-1 text-sm text-soft">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export const AddBtn = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => (
  <button className="btn btn-line shrink-0 !px-3 text-sm" onClick={onClick}><Plus size={17} />{children}</button>
);
export const Empty = ({ children }: { children: ReactNode }) => <p className="py-5 text-center text-soft">{children}</p>;

export function Tabs<T extends string>({ value, options, onChange, label }: {
  value: T; options: [T, string][]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-xs border border-line bg-void p-1">
      {options.map(([v, text]) => (
        <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}
          className={`min-h-10 flex-1 rounded px-1.5 text-sm font-semibold transition-colors ${v === value ? 'bg-raised text-ink' : 'text-soft hover:text-ink'}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

export const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick}
    className={`min-h-10 rounded-xs border px-3 text-sm font-semibold transition-colors ${on ? 'border-gold bg-gold/15 text-[#f0d68a]' : 'border-line bg-void/70 text-soft hover:text-ink'}`}>{children}</button>
);

/* ---------- Janelas ---------- */
export function Modal({ title, onClose, children, className = '', bare }: {
  title: string; /** Sem moldura nem cabeçalho: o conteúdo desenha a janela */ bare?: boolean; onClose: () => void; children: ReactNode; className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      d.close();
    };
  }, []);
  if (bare)
    return (
      <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} className={`overflow-y-auto overscroll-contain bg-transparent ${className}`}>
        {children}
      </dialog>
    );
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose(); }}
      className={`sheet overflow-y-auto overscroll-contain rounded-xs border border-gold/50 bg-card text-ink ${className}`}>
      <div className="flex items-center justify-between gap-2 pt-3 pr-2 pl-5">
        <h2 id={titleId} className="text-xl leading-tight">{title}</h2>
        <IconBtn label="Fechar" onClick={onClose}><X size={20} /></IconBtn>
      </div>
      <div className="px-5 pt-2 pb-5">{children}</div>
    </dialog>
  );
}

/** Menu de ações de um item: uma linha por ação, fácil de acertar com o polegar. */
export function ActionSheet({ title, actions, onClose }: {
  title: string; onClose: () => void; actions: { label: string; hint?: string; icon: ReactNode; danger?: boolean; run: () => void }[];
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <ul className="-mx-2">
        {actions.map((a) => (
          <li key={a.label} className="border-b border-line last:border-0">
            <button onClick={() => { onClose(); a.run(); }} className={`flex min-h-14 w-full items-center gap-4 px-2 py-2 text-left hover:bg-raised ${a.danger ? 'text-[#ff8a8a]' : ''}`}>
              {a.icon}<span><span className="font-semibold">{a.label}</span>{a.hint && <span className="block text-sm text-soft">{a.hint}</span>}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

interface Ask { title: string; text: string; confirm: string; run: () => void }
let asking: Ask | null = null;
const askSubs = new Set<() => void>();
const setAsk = (a: Ask | null) => { asking = a; askSubs.forEach((f) => f()); };
export const ask = (a: Ask) => setAsk(a);
export function ConfirmHost() {
  const a = useSyncExternalStore((f) => { askSubs.add(f); return () => void askSubs.delete(f); }, () => asking);
  if (!a) return null;
  return (
    <Modal title={a.title} onClose={() => setAsk(null)}>
      <p className="text-soft">{a.text}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn btn-line" onClick={() => setAsk(null)}>Cancelar</button>
        <button className="btn btn-red" onClick={() => { setAsk(null); a.run(); }}>{a.confirm}</button>
      </div>
    </Modal>
  );
}

/* ---------- Formulários ---------- */
export type Values = Record<string, string>;
export interface Field {
  key: string;
  label: string;
  type?: 'text' | 'area' | 'money' | 'int' | 'date' | 'select' | 'check';
  options?: readonly (readonly [string, string])[];
  suggestions?: string[];
  optional?: boolean;
  hint?: string;
  half?: boolean;
}

export function Fields({ fields, values, set }: { fields: Field[]; values: Values; set: (k: string, v: string) => void }) {
  const base = useId();
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4">
      {fields.map((f) => {
        const id = `${base}-${f.key}`;
        const common = { id, value: values[f.key] ?? '', required: !f.optional, className: 'field' };
        const change = (e: { target: { value: string } }) => set(f.key, e.target.value);
        if (f.type === 'check')
          return (
            <label key={f.key} className="col-span-2 flex min-h-11 items-center gap-3">
              <input type="checkbox" className="size-5 accent-[#d4af37]" checked={values[f.key] === '1'} onChange={(e) => set(f.key, e.target.checked ? '1' : '')} />
              <span>{f.label}{f.hint && <span className="block text-sm text-soft">{f.hint}</span>}</span>
            </label>
          );
        return (
          <div key={f.key} className={f.half ? 'min-w-0' : 'col-span-2 min-w-0'}>
            <label htmlFor={id} className="mb-1 block text-sm font-medium text-soft">{f.label}</label>
            {f.type === 'select' ? (
              <select {...common} onChange={change}>{f.options!.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            ) : f.type === 'area' ? (
              <textarea {...common} rows={3} onChange={change} />
            ) : (
              <input {...common} onChange={change} type={f.type === 'date' ? 'date' : 'text'} autoComplete="off"
                maxLength={120} list={f.suggestions && `${id}-l`}
                inputMode={f.type === 'money' ? 'decimal' : f.type === 'int' ? 'numeric' : undefined}
                pattern={f.type === 'int' ? '[1-9][0-9]{0,6}' : undefined}
                placeholder={f.type === 'money' ? '0,00' : undefined}
                title={f.type === 'int' ? 'Número inteiro maior que zero' : undefined} />
            )}
            {f.suggestions && <datalist id={`${id}-l`}>{f.suggestions.map((s) => <option key={s} value={s} />)}</datalist>}
            {f.hint && <p className="mt-1 text-sm text-soft">{f.hint}</p>}
          </div>
        );
      })}
    </div>
  );
}

/** onSubmit devolve uma mensagem de erro (fica na janela) ou null (fecha). */
export function FormModal({ title, fields, initial, submit = 'Salvar', presets, onSubmit, onClose, children }: {
  /** Atalhos que preenchem o formulário */ presets?: { title: string; items: { label: string; values: Values }[] }[];
  title: string; fields: Field[]; initial: Values; submit?: string;
  onSubmit: (v: Values) => string | null; onClose: () => void; children?: ReactNode | ((patch: (v: Values) => void, values: Values) => ReactNode);
}) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        const clean = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]));
        const missing = fields.find((f) => !f.optional && f.type !== 'check' && !clean[f.key]);
        const err = missing ? `Preencha "${missing.label}".` : onSubmit(clean);
        if (err) setError(err);
        else onClose();
      }}>
        {presets?.map((g) => g.items.length > 0 && (
          <div key={g.title} className="mb-4">
            <p className="mb-1.5 text-sm font-medium text-soft">{g.title}</p>
            <div className="flex flex-wrap gap-2">{g.items.map((i) => <Chip key={i.label} on={Object.entries(i.values).every(([k, v]) => values[k] === v)} onClick={() => { setError(null); setValues((o) => ({ ...o, ...i.values })); }}>{i.label}</Chip>)}</div>
          </div>
        ))}
        <Fields fields={fields} values={values} set={(k, v) => { setError(null); setValues((o) => ({ ...o, [k]: v })); }} />
        {typeof children === 'function' ? children((v) => setValues((o) => ({ ...o, ...v })), values) : children}
        {error && <p role="alert" className="mt-4 text-[#ff8a8a]">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn btn-line" onClick={onClose}>Cancelar</button>
          <button className="btn btn-gold">{submit}</button>
        </div>
      </form>
    </Modal>
  );
}

export function StepsEditor({ steps, onChange }: { steps: BossStep[]; onChange: (s: BossStep[]) => void }) {
  const patch = (id: string, p: Partial<BossStep>) => onChange(steps.map((s) => (s.id === id ? { ...s, ...p } : s)));
  return (
    <fieldset className="mt-5">
      <legend className="mb-2 text-sm font-medium text-soft">Etapas (cada uma tira HP do Boss)</legend>
      <ul className="space-y-2">
        {steps.map((s, i) => (
          <li key={s.id} className="flex flex-wrap items-center gap-2 rounded-xs border border-line p-2">
            <input aria-label={`Nome da etapa ${i + 1}`} className="field !w-auto min-w-0 flex-1 basis-full" value={s.name} maxLength={160}
              placeholder={`Etapa ${i + 1}`} onChange={(e) => patch(s.id, { name: e.target.value })} />
            <select aria-label={`Dificuldade da etapa ${i + 1}`} className="field !w-auto flex-1" value={s.difficulty} disabled={!!s.paid}
              onChange={(e) => patch(s.id, { difficulty: e.target.value as Difficulty })}>
              {(Object.keys(DIFF_LABEL) as Difficulty[]).map((d) => <option key={d} value={d}>{DIFF_LABEL[d]}: {num(STEP_REWARD[d].hp)} HP</option>)}
            </select>
            {s.paid && <span className="text-sm text-gain">Concluída</span>}
            <IconBtn label={`Remover etapa ${i + 1}`} onClick={() => onChange(steps.filter((x) => x.id !== s.id))}><Minus size={18} /></IconBtn>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-line mt-2 w-full" onClick={() => onChange([...steps, { id: uid(), name: '', difficulty: 'media', paid: null }])}>
        <Plus size={17} />Adicionar etapa
      </button>
    </fieldset>
  );
}

/** Troca de aba e rola até um elemento dela. */
export function goTo(tab: string, id: string) {
  location.hash = tab;
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
}
