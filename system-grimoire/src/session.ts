import type { AuthError, User } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
import type { State } from './schema';
import { blankSlate, seed } from './seed';
import { dropStore, LOCAL_KEY, openStore, readStore, userKey } from './store';
import { cloudProblem, remoteFor, supabase } from './supabase';
import { CloudDataError, flush, forgetSync, hasPending, pull, readCloud, startSync, stopSync } from './sync';

/** Quem está jogando e qual tela mostrar. */
export interface Account { id: string; email: string }
export interface Session {
  phase: 'loading' | 'auth' | 'recovery' | 'choose' | 'failed' | 'app';
  user: Account | null;
  /** Aviso para a tela de login */
  notice: string | null;
  /** Progresso do Modo Local oferecido a uma conta nova */
  local: State | null;
  /** Conta recém-criada: abre a criação de personagem */
  fresh: boolean;
}
let session: Session = { phase: 'loading', user: null, notice: null, local: null, fresh: false };
const listeners = new Set<() => void>();
const set = (patch: Partial<Session>) => {
  session = { ...session, notice: null, local: null, fresh: false, ...patch };
  listeners.forEach((l) => l());
};
export const useSession = () => useSyncExternalStore((l) => { listeners.add(l); return () => void listeners.delete(l); }, () => session);
export const getSession = () => session;

const MODE_KEY = 'grimoire_modo';
const LAST_KEY = 'grimoire_conta';
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string | null) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* sem armazenamento */ } },
};
function lastAccount(): Account | null {
  try {
    const a = JSON.parse(store.get(LAST_KEY) ?? '') as Account;
    return typeof a.id === 'string' && typeof a.email === 'string' ? a : null;
  } catch {
    return null;
  }
}
const account = (u: User): Account => ({ id: u.id, email: u.email ?? '' });

export function playLocal() {
  stopSync();
  store.set(MODE_KEY, 'local');
  openStore(LOCAL_KEY, readStore(LOCAL_KEY) ?? seed());
  set({ phase: 'app', user: null });
}
export const showAuth = (notice: string | null = null) => set({ phase: 'auth', notice });
/** Volta da tela de login para onde o jogador estava. */
export const leaveAuth = () => playLocal();

let opening: string | null = null;
export async function openAccount(user: Account) {
  if (opening === user.id || (session.phase === 'app' && session.user?.id === user.id)) return;
  opening = user.id;
  try {
    store.set(LAST_KEY, JSON.stringify(user));
    const key = userKey(user.id);
    const cached = readStore(key);
    if (cached) {
      openStore(key, cached);
      startSync(remoteFor(user.id));
      return set({ phase: 'app', user });
    }
    set({ phase: 'loading', user });
    const row = await remoteFor(user.id).load();
    if (opening !== user.id) return;
    if (row) {
      openStore(key, readCloud(row.data), true);
      startSync(remoteFor(user.id), { base: row.updatedAt, dirty: 'none' });
      return set({ phase: 'app', user });
    }
    const local = readStore(LOCAL_KEY);
    if (local && !local.settings.demo) return set({ phase: 'choose', user, local });
    startAccount(user, null);
  } catch (e) {
    const code = (e as { code?: string }).code;
    set({
      phase: 'failed', user,
      notice: e instanceof CloudDataError ? e.message
        : code === '42P01' || code === 'PGRST205' ? 'A tabela user_grimoire_data ainda não existe. Rode o script SQL no Supabase e tente de novo.'
        : code === '42501' ? 'O Supabase recusou o acesso à tabela. Rode o script SQL de novo.'
        : 'Não consegui carregar seus dados da nuvem. Confira a conexão.',
    });
  } finally {
    if (opening === user.id) opening = null;
  }
}
/** Primeira entrada de uma conta sem nada na nuvem. */
export function startAccount(user: Account, local: State | null) {
  openStore(userKey(user.id), local ?? blankSlate(seed()), true);
  startSync(remoteFor(user.id), { base: null, dirty: 'user' });
  set({ phase: 'app', user, fresh: !local });
  void pull();
}
export const retry = () => { if (session.user) void openAccount(session.user); };

/* ---------- Ações de conta ---------- */
/** Data da versão publicada de termos.html e privacidade.html */
export const TERMS_VERSION = '2026-12-28';
const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials|invalid_credentials/i, 'E-mail ou senha incorretos.'],
  [/not confirmed/i, 'Confirme seu e-mail antes de entrar. Procure a mensagem na caixa de entrada e no spam.'],
  [/already (registered|exists)|user_already/i, 'Este e-mail já tem conta. Entre ou recupere a senha.'],
  [/different from the old/i, 'A nova senha precisa ser diferente da antiga.'],
  [/password/i, 'Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.'],
  [/rate limit|too many|only request this after/i, 'Muitas tentativas. Espere alguns minutos e tente de novo.'],
  [/signups? not allowed|signup_disabled/i, 'O cadastro está desativado neste site.'],
  [/invalid.*email|email.*invalid/i, 'Esse e-mail não parece válido.'],
  [/fetch|network|load failed|timeout|abort/i, 'Sem conexão com o servidor. Confira a internet e tente de novo.'],
];
export const authMessage = (e: Pick<AuthError, 'message'> & { code?: string }) =>
  MESSAGES.find(([re]) => re.test(`${e.code ?? ''} ${e.message}`))?.[1] ?? 'Não deu certo. Tente de novo em instantes.';
const here = () => location.origin + location.pathname;

/** Todas devolvem uma mensagem de erro ou null. */
export async function signIn(email: string, password: string) {
  if (!supabase) return cloudProblem;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return authMessage(error);
  await openAccount(account(data.user));
  return null;
}
/** done = false quando ainda falta confirmar o e-mail. */
export async function signUp(email: string, password: string): Promise<{ error: string | null; done: boolean }> {
  if (!supabase) return { error: cloudProblem, done: false };
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: here(), data: { termos_aceitos_em: new Date().toISOString(), termos_versao: TERMS_VERSION } } });
  if (error) return { error: authMessage(error), done: false };
  // Com confirmação ligada, o Supabase responde assim para e-mail já cadastrado.
  if (data.user && !data.user.identities?.length) return { error: 'Este e-mail já tem conta. Entre ou recupere a senha.', done: false };
  if (!data.session || !data.user) return { error: null, done: false };
  await openAccount(account(data.user));
  return { error: null, done: true };
}
export async function sendReset(email: string) {
  if (!supabase) return cloudProblem;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: here() });
  return error ? authMessage(error) : null;
}
export async function setPassword(password: string) {
  if (!supabase) return cloudProblem;
  const { data, error } = await supabase.auth.updateUser({ password });
  if (error) return authMessage(error);
  set({ phase: 'loading' });
  await openAccount(account(data.user));
  return null;
}
let leaving = false;
/** Envia o que falta e sai. Devolve false se há mudanças que não subiram e force não foi pedido. */
export async function signOut(force = false): Promise<boolean> {
  const { user } = session;
  if (!user || !supabase) return true;
  await flush();
  const pending = hasPending();
  if (pending && !force) return false;
  leaving = true;
  try {
    stopSync();
    // Tudo está na nuvem: não deixa cópia da conta no aparelho. Se algo não subiu, a cópia fica para a próxima entrada.
    if (!pending) {
      forgetSync();
      dropStore(userKey(user.id));
    }
    store.set(LAST_KEY, null);
    store.set(MODE_KEY, null);
    openStore(LOCAL_KEY, readStore(LOCAL_KEY) ?? seed());
    set({ phase: 'auth', user: null });
    await supabase.auth.signOut({ scope: 'local' });
  } finally {
    leaving = false;
  }
  return true;
}
/** Apaga a conta e os dados da nuvem de vez. Devolve erro ou null. */
export async function deleteAccount(): Promise<string | null> {
  const { user } = session;
  if (!user || !supabase) return 'Você não está em uma conta.';
  stopSync(); // nada pode subir enquanto a conta é apagada
  const { error } = await supabase.rpc('delete_my_account');
  if (error) {
    startSync(remoteFor(user.id));
    return 'Não consegui excluir agora. Confira a conexão e tente de novo.';
  }
  leaving = true;
  try {
    forgetSync();
    dropStore(userKey(user.id));
    store.set(LAST_KEY, null);
    store.set(MODE_KEY, null);
    openStore(LOCAL_KEY, readStore(LOCAL_KEY) ?? seed());
    set({ phase: 'auth', user: null, notice: 'Sua conta e os dados dela foram excluídos.' });
    await supabase.auth.signOut({ scope: 'local' });
  } finally {
    leaving = false;
  }
  return null;
}
export async function sendFeedback(kind: string, message: string, platform: string): Promise<string | null> {
  if (!session.user || !supabase) return 'Entre na sua conta para enviar.';
  const { error } = await supabase.from('user_feedback').insert({ kind, message, platform });
  if (!error) return null;
  return error.code === 'P0001' ? 'Você já enviou bastante na última hora. Tente mais tarde.' : 'Não consegui enviar. Confira a conexão e tente de novo.';
}
/** A sessão caiu sem o jogador pedir. A cópia local e as pendências ficam guardadas. */
function expired() {
  stopSync();
  store.set(LAST_KEY, null);
  openStore(LOCAL_KEY, readStore(LOCAL_KEY) ?? seed());
  set({ phase: 'auth', user: null, notice: 'Sua sessão terminou. Entre de novo; nada do que você fez foi perdido.' });
}

/* ---------- Início ---------- */
let booted = false;
export async function boot() {
  if (booted) return;
  booted = true;
  if (!supabase) return playLocalQuietly();

  const hash = new URLSearchParams(location.hash.slice(1));
  const linkError = hash.get('error_code') || hash.get('error');
  const fromLink = hash.has('access_token');
  const recovering = hash.get('type') === 'recovery';
  if (linkError) history.replaceState(null, '', location.pathname + location.search);

  supabase.auth.onAuthStateChange((event, s) => {
    // O cliente trava se outra chamada dele for feita aqui dentro; por isso o setTimeout.
    setTimeout(() => {
      if (event === 'PASSWORD_RECOVERY') set({ phase: 'recovery', user: null });
      else if (event === 'SIGNED_OUT' && !leaving && session.user) expired();
      else if (event === 'SIGNED_IN' && s && !recovering && session.phase === 'auth') void openAccount(account(s.user));
    });
  });

  // Abre na hora com a cópia do aparelho e confere a sessão por trás.
  const last = lastAccount();
  if (last && !fromLink && !linkError && readStore(userKey(last.id))) await openAccount(last);
  if (last && navigator.onLine === false) return session.phase === 'loading' ? set({ phase: 'failed', user: last, notice: 'Sem conexão. Seus dados desta conta ainda não estão neste aparelho.' }) : undefined;

  const { data, error } = await supabase.auth.getSession();
  if (recovering && data.session) return set({ phase: 'recovery', user: null });
  if (data.session) return openAccount(account(data.session.user));
  const opened = session.phase === 'app' && session.user;
  if (opened) {
    // Falha de rede não derruba ninguém; sessão inexistente ou revogada, sim.
    if (!error || (error.status && error.status >= 400 && error.status < 500)) expired();
    return;
  }
  if (linkError) return showAuth('Esse link expirou ou já foi usado. Peça outro.');
  if (store.get(MODE_KEY) === 'local') return playLocalQuietly();
  showAuth();
}
/** Sem gravar a escolha: se a nuvem for configurada depois, a tela de login aparece. */
function playLocalQuietly() {
  openStore(LOCAL_KEY, readStore(LOCAL_KEY) ?? seed());
  set({ phase: 'app', user: null });
}
