import { createContext, useContext, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { GLOSSARY } from '../data/glossary';

// ---------- Ícones (SVG inline, sem dependências) ----------
const P: Record<string, ReactNode> = {
  path: <><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="6" r="2.5" /><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5" /></>,
  music: <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>,
  practice: <><path d="M12 3v3M12 18v3M4.2 7l2.6 1.5M17.2 15.5l2.6 1.5M4.2 17l2.6-1.5M17.2 8.5 19.8 7" /><circle cx="12" cy="12" r="4" /></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  play: <path d="M7 4.5v15l13-7.5z" fill="currentColor" />,
  pause: <><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" /><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" /></>,
  stop: <rect x="5.5" y="5.5" width="13" height="13" rx="2" fill="currentColor" />,
  loop: <><path d="M17 2l3 3-3 3" /><path d="M4 11V9a4 4 0 0 1 4-4h12" /><path d="M7 22l-3-3 3-3" /><path d="M20 13v2a4 4 0 0 1-4 4H4" /></>,
  mic: <><rect x="9" y="2.5" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  check: <path d="M4.5 12.5l5 5L20 7" />,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  flame: <path d="M12 2.5c1 3.5 5.5 5.5 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.3 1-3.8 2.3-5 .2 1.8 1 3 2.2 3.5C10.5 8 11 5 12 2.5z" fill="currentColor" stroke="none" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor" stroke="none" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  volume: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></>,
  ear: <><path d="M7 9a5 5 0 1 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5.5 1.6" /><path d="M10 9a2 2 0 1 1 4 0" /></>,
  violin: <><path d="M15 3l6 6M18 6l-7.5 7.5" /><path d="M9.5 10.5c-2-.5-4 .2-5 1.8-1 1.5-.6 3.2.6 3.7-1.4 1-1.6 2.8-.4 4s3 1 4-.4c.5 1.2 2.2 1.6 3.7.6 1.6-1 2.3-3 1.8-5" /></>,
  guitar: <><path d="M20 4l-7.5 7.5M18 2l4 4" /><path d="M11 10c-1.6-1-3.6-1-5 .4-1 1-1 2.3-.6 3.3-1.6.4-2.9 1.9-2.3 3.8.6 1.8 2.6 2.8 4.4 2.2 1.9-.6 3.2-1.9 3.6-3.4 1 .4 2.3.3 3.3-.6 1.4-1.4 1.4-3.4.4-5" /><circle cx="9" cy="15" r="1.2" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" /></>,
};

export function Icon({ name, size = 22, className = '' }: { name: keyof typeof P | string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {P[name]}
    </svg>
  );
}

// ---------- Botões ----------
type Variant = 'primary' | 'ghost' | 'soft' | 'danger' | 'ok';
const VAR: Record<Variant, string> = {
  primary: 'bg-[var(--acc)] text-ebony font-bold hover:brightness-110',
  soft: 'bg-panel2 text-ink border border-line hover:border-[var(--acc)]',
  ghost: 'text-ink hover:bg-panel2',
  danger: 'bg-bad/15 text-bad border border-bad/40',
  ok: 'bg-ok text-ebony font-bold',
};

export function Btn({ variant = 'soft', className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...rest}
      className={`min-h-11 min-w-11 px-4 rounded-2xl inline-flex items-center justify-center gap-2 text-[15px] transition active:scale-[.97] disabled:opacity-40 disabled:pointer-events-none ${VAR[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`bg-panel border border-line rounded-3xl p-4 sm:p-5 ${className}`}>{children}</div>;
}

export function Chip({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full bg-panel2 border border-line px-2.5 py-1 text-xs text-mute ${className}`}>{children}</span>;
}

export function Progress({ value, className = '' }: { value: number; className?: string }) {
  return (
    <div className={`h-2.5 rounded-full bg-panel2 overflow-hidden ${className}`} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-[var(--acc)] transition-all" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet-up w-full sm:max-w-md bg-panel border border-line rounded-t-3xl sm:rounded-3xl p-5 pb-safe max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="text-xl font-bold">{title}</h3>
          <Btn variant="ghost" onClick={onClose} aria-label="Fechar" className="-mr-2 -mt-1 px-2"><Icon name="x" /></Btn>
        </div>
        <div className="pb-4">{children}</div>
      </div>
    </div>
  );
}

// ---------- Glossário: termos tocáveis ----------
const TermCtx = createContext<(k: string) => void>(() => {});

export function GlossaryProvider({ children }: { children: ReactNode }) {
  const [k, setK] = useState<string | null>(null);
  const item = k ? GLOSSARY[k] : null;
  return (
    <TermCtx.Provider value={setK}>
      {children}
      <Sheet open={!!item} onClose={() => setK(null)} title={item?.t ?? ''}>
        <p className="text-[17px] leading-relaxed text-ink/90">{item?.d}</p>
      </Sheet>
    </TermCtx.Provider>
  );
}

export function Term({ k, children }: { k: string; children: ReactNode }) {
  const open = useContext(TermCtx);
  return (
    <button type="button" onClick={() => open(k)} className="inline underline decoration-dotted decoration-2 underline-offset-4 decoration-[var(--acc)] text-ink font-medium py-1">
      {children}
    </button>
  );
}

/** Texto das lições: **negrito**, [[termo]] / [[termo|texto]], blocos ``` e quebras de linha. */
export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const blocks = text.split(/```/);
  return (
    <div className={`text-[16.5px] leading-relaxed text-ink/90 space-y-3 ${className}`}>
      {blocks.map((b, bi) =>
        bi % 2 === 1 ? (
          <pre key={bi} className="bg-ebony border border-line rounded-xl p-3 text-sm overflow-x-auto font-mono text-ink">{b.replace(/^\n|\n$/g, '')}</pre>
        ) : (
          b.split(/\n\n/).filter((p) => p.trim()).map((para, pi) => (
            <p key={`${bi}-${pi}`} className="whitespace-pre-line">{inline(para)}</p>
          ))
        ),
      )}
    </div>
  );
}

function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    if (m[1]) out.push(<strong key={i++} className="text-ink font-semibold">{m[1]}</strong>);
    else {
      const key = m[2];
      const label = m[3] ?? GLOSSARY[key]?.t.toLowerCase() ?? key;
      out.push(GLOSSARY[key] ? <Term key={i++} k={key}>{label}</Term> : label);
    }
    last = re.lastIndex;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}
