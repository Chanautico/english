import { Cloud, CloudAlert, CloudCheck, CloudOff, CloudUpload, LogIn, LogOut, Monitor } from 'lucide-react';
import { useState } from 'react';
import { PlayerLine } from './AuthScreen';
import type { State } from './schema';
import { showAuth, signOut, useSession } from './session';
import { cloudProblem } from './supabase';
import { pull, resolveConflict, useSync, type SyncStatus } from './sync';
import { ask, Modal } from './ui';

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
    </>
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
