import { Cloud, CloudAlert, CloudCheck, CloudOff, CloudUpload, LogIn, LogOut, Monitor } from 'lucide-react';
import { useState } from 'react';
import { PlayerLine } from './AuthScreen';
import type { State } from './schema';
import { platform } from './pwa';
import { deleteAccount, sendFeedback, showAuth, signOut, useSession } from './session';
import { cloudProblem } from './supabase';
import { pull, resolveConflict, useSync, type SyncStatus } from './sync';
import { toast } from './store';
import { ask, Modal, Tabs } from './ui';

const LOOK: Record<SyncStatus, { label: string; icon: typeof Cloud; cls: string }> = {
  local: { label: 'Modo Local', icon: CloudOff, cls: 'text-soft' },
  saving: { label: 'Salvando...', icon: CloudUpload, cls: 'text-system' },
  synced: { label: 'Sincronizado', icon: CloudCheck, cls: 'text-gain' },
  offline: { label: 'Sem conexão', icon: CloudOff, cls: 'text-gold' },
  error: { label: 'Nuvem com problema', icon: CloudAlert, cls: 'text-[#ff8a8a]' },
  conflict: { label: 'Escolha uma versão', icon: CloudAlert, cls: 'text-gold' },
};
/** Estado da nuvem: só o ícone no celular, com texto na barra lateral. */
export function CloudBadge({ text }: { text?: boolean }) {
  const { label, icon: Icon, cls } = LOOK[useSync().status];
  return <span role="status" aria-label={`Nuvem: ${label}`} title={label} className={`flex items-center gap-1.5 text-sm transition-colors ${cls}`}><Icon size={text ? 17 : 16} />{text && label}</span>;
}

export function AccountSettings({ onClose }: { onClose: () => void }) {
  const { user } = useSession();
  const { status, problem } = useSync();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (!user)
    return (
      <>
        <CloudBadge text />
        <p className="mt-1 text-sm leading-snug text-soft">{cloudProblem ?? 'Seus dados estão só neste aparelho. Com uma conta, eles acompanham você no celular e no computador.'}</p>
        <button className="btn btn-rim mt-3 w-full" onClick={() => { onClose(); showAuth(); }}><LogIn size={17} />{cloudProblem ? 'Ver tela de entrada' : 'Entrar ou criar conta'}</button>
      </>
    );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4"><p className="min-w-0 font-medium break-all">{user.email}</p><CloudBadge text /></div>
      {(problem || status === 'offline') && <p className="mt-1 text-sm leading-snug text-soft">{problem ?? 'Tudo está salvo neste aparelho e sobe sozinho quando a internet voltar.'}</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className="btn btn-line !px-2" onClick={() => void pull()}><Cloud size={17} />Sincronizar</button>
        <button className="btn btn-line !px-2" disabled={busy} onClick={async () => {
          setBusy(true);
          if (await signOut()) return;
          setBusy(false);
          onClose();
          ask({ title: 'Sair sem sincronizar?', text: 'Algumas mudanças ainda não chegaram à nuvem. Elas ficam guardadas neste aparelho e sobem quando você entrar de novo nele.', confirm: 'Sair mesmo assim', run: () => void signOut(true) });
        }}><LogOut size={17} />{busy ? 'Saindo...' : 'Sair (Logout)'}</button>
      </div>
      <button className="mt-1 min-h-11 text-sm text-soft underline hover:text-[#ff8a8a]" onClick={() => setDeleting(true)}>Excluir minha conta</button>
      {deleting && <DeleteAccount email={user.email} onClose={() => setDeleting(false)} />}
    </>
  );
}

function DeleteAccount({ email, onClose }: { email: string; onClose: () => void }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal title="Excluir minha conta" onClose={onClose}>
      <form onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(await deleteAccount().catch(() => 'Sem conexão com o servidor. Tente de novo.'));
        setBusy(false);
      }}>
        <p className="leading-snug">A conta <b className="break-all">{email}</b> e todo o progresso na nuvem serão apagados para sempre. <b className="text-[#ff8a8a]">Não dá para desfazer.</b> Se quiser guardar uma cópia, exporte um backup antes.</p>
        <label htmlFor="confirma" className="mt-4 mb-1 block text-sm font-medium text-soft">Escreva EXCLUIR para confirmar</label>
        <input id="confirma" className="field" autoComplete="off" autoCapitalize="characters" value={typed} onChange={(e) => setTyped(e.target.value)} />
        {error && <p role="alert" className="mt-3 text-[#ff8a8a]">{error}</p>}
        <div className="mt-5 flex justify-end gap-2"><button type="button" className="btn btn-line" onClick={onClose}>Cancelar</button><button className="btn btn-red" disabled={busy || typed.trim().toUpperCase() !== 'EXCLUIR'}>{busy ? 'Excluindo...' : 'Excluir para sempre'}</button></div>
      </form>
    </Modal>
  );
}

const KINDS = [['ideia', 'Ideia'], ['problema', 'Problema'], ['elogio', 'Elogio']] as const;
export function Feedback({ onClose }: { onClose: () => void }) {
  const { user } = useSession();
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('ideia');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal title="Enviar feedback" onClose={onClose}>
      {!user ? <p className="leading-snug text-soft">Entre na sua conta para enviar. É assim que sei a quem responder.</p> : (
        <form onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const err = await sendFeedback(kind, message.trim(), platform()).catch(() => 'Sem conexão com o servidor. Tente de novo.');
          setBusy(false);
          if (err) return setError(err);
          onClose();
          toast('Feedback enviado. Obrigado!', 'good');
        }}>
          <Tabs label="Tipo de feedback" value={kind} onChange={setKind} options={KINDS.map(([k, l]) => [k, l])} />
          <label htmlFor="feedback" className="mt-4 mb-1 block text-sm font-medium text-soft">{kind === 'problema' ? 'O que aconteceu e em qual tela?' : 'Conte para a gente'}</label>
          <textarea id="feedback" className="field" rows={5} required minLength={3} maxLength={2000} value={message} onChange={(e) => { setMessage(e.target.value); setError(null); }} />
          <p className="mt-1 text-sm text-soft">Vai junto o seu e-mail e o tipo de aparelho. Nada do seu progresso é enviado.</p>
          {error && <p role="alert" className="mt-3 text-[#ff8a8a]">{error}</p>}
          <button className="btn btn-gold mt-4 w-full" disabled={busy || message.trim().length < 3}>{busy ? 'Enviando...' : 'Enviar'}</button>
        </form>
      )}
    </Modal>
  );
}

/** Dois aparelhos mudaram a mesma conta sem se falar. Ninguém perde nada sem escolher. */
export function ConflictDialog({ device }: { device: State }) {
  const { conflict } = useSync();
  const [later, setLater] = useState<unknown>(null);
  if (!conflict || later === conflict) return null;
  const when = new Date(conflict.updatedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  return (
    <Modal title="Duas versões da sua jornada" onClose={() => setLater(conflict)}>
      <p className="leading-snug">Outro aparelho salvou mudanças enquanto este também mudava. Com qual você quer continuar?</p>
      <div className="mt-4 grid gap-2">
        {([['device', Monitor, 'Este aparelho', device], ['cloud', Cloud, `Nuvem, salva em ${when}`, conflict.cloud]] as const).map(([keep, Icon, label, s]) => (
          <button key={keep} className="btn btn-rim !justify-start !px-4 !py-3 text-left" onClick={() => resolveConflict(keep)}><Icon size={24} className="shrink-0" /><span className="min-w-0"><b className="block break-words">{label}</b><PlayerLine s={s} /></span></button>
        ))}
      </div>
      <p className="mt-3 text-sm text-soft">A versão não escolhida fica guardada neste aparelho. Para recuperá-la, use "Desfazer último reset ou importação" nas Configurações.</p>
    </Modal>
  );
}
