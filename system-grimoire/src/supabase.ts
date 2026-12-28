import { createClient } from '@supabase/supabase-js';
import type { Remote } from './sync';

/** Configuração do Supabase. Sem variáveis válidas, supabase é null e o app fica em Modo Local. */
const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

/** Chave secreta no navegador daria acesso aos dados de todos os usuários: o app se recusa a usá-la. */
export function isSecretKey(k: string) {
  if (k.startsWith('sb_secret_')) return true;
  try {
    return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role';
  } catch {
    return false;
  }
}
export function configProblem(u: string, k: string): string | null {
  if (!u && !k) return 'A nuvem ainda não foi configurada neste site. Tudo funciona, salvo só neste aparelho.';
  if (!u || !k) return `Falta a variável ${u ? 'VITE_SUPABASE_ANON_KEY' : 'VITE_SUPABASE_URL'}. Usando o Modo Local.`;
  if (isSecretKey(k)) return 'A chave configurada é secreta e não pode ficar no site. Troque pela publishable (ou anon) e gere uma nova chave secreta no Supabase.';
  try {
    if (!/^https?:$/.test(new URL(u).protocol)) throw new Error();
  } catch {
    return 'VITE_SUPABASE_URL não é um endereço válido. Usando o Modo Local.';
  }
  return null;
}
export const cloudProblem = configProblem(url, key);

export const supabase = cloudProblem
  ? null
  : createClient(url, key, {
      global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(12_000) }) },
    });

const TABLE = 'user_grimoire_data';
/** Acesso à linha do usuário logado. O RLS garante no servidor que não existe outra visível. */
export function remoteFor(userId: string): Remote {
  const table = () => supabase!.from(TABLE);
  return {
    async rev() {
      const { data, error } = await table().select('updated_at').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      return data?.updated_at ?? null;
    },
    async load() {
      const { data, error } = await table().select('data, updated_at').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      return data && { data: data.data, updatedAt: data.updated_at };
    },
    async insert(state) {
      const { data, error } = await table().insert({ user_id: userId, data: state }).select('updated_at').single();
      if (error?.code === '23505') return null;
      if (error) throw error;
      return data.updated_at;
    },
    async update(state, base) {
      const { data, error } = await table().update({ data: state }).eq('user_id', userId).eq('updated_at', base).select('updated_at');
      if (error) throw error;
      return data[0]?.updated_at ?? null;
    },
  };
}
