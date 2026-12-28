import { CloudOff, Eye, EyeOff, LoaderCircle, MailCheck } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { num } from './format';
import { titleFor } from './rules';
import { Atmosphere, Backdrop, Bonfire, Hero } from './Scene';
import type { State } from './schema';
import { playLocal, retry, sendReset, setPassword, signIn, signOut, signUp, startAccount, useSession } from './session';
import { cloudProblem } from './supabase';
import { Tabs } from './ui';

/** Cenário das telas de entrada: árvore, fogueira e brasas atrás de uma única janela. */
function Gate({ children }: { children: ReactNode }) {
  const scene = 'absolute top-0 left-1/2 h-full w-[22rem] -translate-x-1/2 lg:w-full';
  return (
    <div className="relative isolate min-h-dvh lg:grid lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
      <Backdrop />
      <div className="relative h-[38dvh] max-h-96 min-h-56 lg:h-dvh lg:max-h-none" aria-hidden>
        <Hero progress={1} className={`hero ${scene}`} /><Bonfire className={scene} /><Atmosphere />
      </div>
      <main className="page-in relative mx-auto -mt-10 w-full max-w-md px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] lg:mt-0 lg:flex lg:flex-col lg:justify-center lg:px-0">
        <h1 className="text-center text-[2.75rem] leading-none text-[#f3dc93] [text-shadow:0_0_28px_rgb(212_175_55/0.55),0_2px_10px_#000] sm:text-6xl">GRIMOIRE</h1>
        <div className="orn mx-auto mt-3 mb-5 w-56" />
        {children}
      </main>
    </div>
  );
}
const Busy = ({ on, children }: { on: boolean; children: ReactNode }) => <>{on && <LoaderCircle size={18} className="animate-spin" />}{children}</>;
const Alert = ({ children }: { children: ReactNode }) => <p role="alert" className="mt-3 leading-snug text-[#ff8a8a]">{children}</p>;

function Password({ id, label, value, onChange, fresh }: { id: string; label: string; value: string; onChange: (v: string) => void; fresh: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="mt-4">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-soft">{label}</label>
      <div className="relative">
        <input id={id} name="password" type={visible ? 'text' : 'password'} required minLength={fresh ? 8 : undefined} autoComplete={fresh ? 'new-password' : 'current-password'} className="field !pr-12" value={value} onChange={(e) => onChange(e.target.value)} />
        <button type="button" aria-label={visible ? 'Esconder senha' : 'Mostrar senha'} onClick={() => setVisible(!visible)} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-soft hover:text-ink">{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </div>
      {fresh && <p className="mt-1 text-sm text-soft">Pelo menos 8 caracteres.</p>}
    </div>
  );
}

export function AuthScreen() {
  const { notice } = useSession();
  const [mode, setMode] = useState<'entrar' | 'criar' | 'esqueci'>('entrar');
  const [email, setEmail] = useState('');
  const [password, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const go = (m: typeof mode) => { setMode(m); setError(null); setSent(null); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const mail = email.trim();
    try {
      if (mode === 'entrar') setError(await signIn(mail, password));
      else if (mode === 'criar') {
        const r = await signUp(mail, password);
        setError(r.error);
        if (!r.error && !r.done) setSent(`Enviamos um link de confirmação para ${mail}. Abra o e-mail e toque no link para entrar.`);
      } else {
        const err = await sendReset(mail);
        setError(err);
        if (!err) setSent(`Se ${mail} tiver uma conta, o link para criar uma nova senha chega em instantes.`);
      }
    } catch {
      setError('Sem conexão com o servidor. Confira a internet e tente de novo.');
    }
    setBusy(false);
  };

  return (
    <Gate>
      <section className="card" aria-label="Acesso">
        {cloudProblem ? (
          <p className="flex items-start gap-3 leading-snug"><CloudOff size={22} className="mt-0.5 shrink-0 text-gold" />{cloudProblem}</p>
        ) : sent ? (
          <div role="status" className="text-center">
            <MailCheck size={36} className="mx-auto text-system" />
            <p className="mt-3 leading-snug break-words">{sent}</p>
            <p className="mt-2 text-sm text-soft">Não chegou? Confira o spam.</p>
            <button className="btn btn-line mt-4 w-full" onClick={() => go('entrar')}>Voltar para Entrar</button>
          </div>
        ) : (
          <>
            {notice && <p role="status" className="mb-4 border border-gold/50 bg-gold/10 p-3 leading-snug">{notice}</p>}
            {mode === 'esqueci' ? <h2 className="hud-title mb-1">Recuperar senha</h2> : <Tabs label="Acesso" value={mode} onChange={go} options={[['entrar', 'Entrar'], ['criar', 'Criar Conta']]} />}
            <form onSubmit={submit} className="mt-4">
              <label htmlFor="email" className="mb-1 block text-sm font-medium text-soft">E-mail</label>
              <input id="email" name="email" type="email" required autoComplete="email" autoCapitalize="none" spellCheck={false} className="field" value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} />
              {mode !== 'esqueci' && <Password id="senha" label="Senha" value={password} onChange={(v) => { setPass(v); setError(null); }} fresh={mode === 'criar'} />}
              {mode === 'criar' && (
                <label className="mt-4 flex gap-3 text-[15px] leading-snug">
                  <input id="aceite" type="checkbox" required className="mt-0.5 size-5 shrink-0 accent-[#d4af37]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                  <span>Tenho 18 anos ou mais, aceito os <a className="text-system underline" href="./termos.html">Termos</a> e a <a className="text-system underline" href="./privacidade.html">Privacidade</a>, e concordo que o app guarde os dados de saúde e finanças que eu registrar.</span>
                </label>
              )}
              {error && <Alert>{error}</Alert>}
              <button className="btn btn-gold btn-grace mt-5 w-full" disabled={busy}><Busy on={busy}>{mode === 'entrar' ? 'Entrar' : mode === 'criar' ? 'Criar Conta' : 'Enviar link'}</Busy></button>
            </form>
            <button className="mx-auto mt-2 block min-h-11 px-3 text-[15px] text-soft hover:text-ink" onClick={() => go(mode === 'esqueci' ? 'entrar' : 'esqueci')}>{mode === 'esqueci' ? 'Voltar para Entrar' : 'Esqueci minha senha'}</button>
          </>
        )}
      </section>
      <button className="btn btn-line mt-4 w-full" onClick={playLocal}>Continuar sem login (Modo Local)</button>
      <p className="mt-2 text-center text-sm text-soft">No Modo Local, tudo fica salvo só neste aparelho.</p>
      <p className="mt-3 flex flex-wrap justify-center gap-x-5 text-sm"><a className="py-2 text-soft underline hover:text-ink" href="./instalar.html">Como instalar</a><a className="py-2 text-soft underline hover:text-ink" href="./termos.html">Termos de Uso</a><a className="py-2 text-soft underline hover:text-ink" href="./privacidade.html">Privacidade</a></p>
    </Gate>
  );
}

export function RecoveryScreen() {
  const [password, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Gate>
      <form className="card" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(await setPassword(password).catch(() => 'Sem conexão com o servidor. Tente de novo.'));
        setBusy(false);
      }}>
        <h2 className="hud-title">Criar nova senha</h2>
        <Password id="nova-senha" label="Nova senha" value={password} onChange={(v) => { setPass(v); setError(null); }} fresh />
        {error && <Alert>{error}</Alert>}
        <button className="btn btn-gold btn-grace mt-5 w-full" disabled={busy}><Busy on={busy}>Salvar e entrar</Busy></button>
      </form>
    </Gate>
  );
}

export const PlayerLine = ({ s }: { s: State }) => (
  <span className="block text-sm leading-snug text-soft">{titleFor(s.player.level)}, nível {s.player.level}. {num(s.player.gold)} de Ouro, streak {s.player.streak}, {s.treasury.transactions.length} transações</span>
);

/** Conta nova em um aparelho que já tem progresso no Modo Local. */
export function ChooseScreen() {
  const { user, local } = useSession();
  if (!user || !local) return null;
  return (
    <Gate>
      <section className="card">
        <h2 className="hud-title">Sua conta está pronta</h2>
        <p className="mt-2 mb-4 leading-snug">Este aparelho já tem um progresso no Modo Local. O que vai para a conta?</p>
        <button className="btn btn-gold w-full !justify-start !px-4 !py-3 text-left" onClick={() => startAccount(user, local)}><span className="min-w-0"><b className="block break-words">Levar o progresso de {local.player.name}</b><span className="block text-sm font-medium">Nível {local.player.level}, {num(local.player.gold)} de Ouro, streak {local.player.streak}</span></span></button>
        <button className="btn btn-line mt-2 w-full !justify-start !px-4 !py-3 text-left" onClick={() => startAccount(user, null)}><span><b className="block">Começar do zero</b><span className="block text-sm font-medium text-soft">Nível 1, com criação de personagem</span></span></button>
        <p className="mt-3 text-sm text-soft">Nos dois casos, a cópia do Modo Local continua neste aparelho.</p>
      </section>
    </Gate>
  );
}

export function FailedScreen() {
  const { user, notice } = useSession();
  return (
    <Gate>
      <section className="card" role="alert">
        <h2 className="hud-title">A nuvem não respondeu</h2>
        <p className="mt-2 leading-snug">{notice}</p>
        <button className="btn btn-gold mt-4 w-full" onClick={() => (user ? retry() : location.reload())}>Tentar de novo</button>
        <button className="btn btn-line mt-2 w-full" onClick={playLocal}>Usar o Modo Local por enquanto</button>
        <button className="mx-auto mt-1 block min-h-11 px-3 text-soft hover:text-ink" onClick={() => void signOut(true)}>Sair da conta</button>
      </section>
    </Gate>
  );
}

export const Loading = () => (
  <div className="splash" role="status" aria-label="Carregando"><p>GRIMOIRE</p><i /></div>
);
