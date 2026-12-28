-- GRIMOIRE: um registro por usuário com todo o estado do app em JSON.
-- Cole no SQL Editor do Supabase e clique em Run. Pode rodar mais de uma vez.

create table if not exists public.user_grimoire_data (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default clock_timestamp(),
  constraint user_grimoire_data_is_object check (jsonb_typeof(data) = 'object'),
  constraint user_grimoire_data_max_size check (octet_length(data::text) < 5000000)
);

-- updated_at é sempre a hora do servidor: é por ele que os aparelhos percebem mudanças uns dos outros.
create or replace function public.touch_user_grimoire_data()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists touch_user_grimoire_data on public.user_grimoire_data;
create trigger touch_user_grimoire_data
  before insert or update on public.user_grimoire_data
  for each row execute function public.touch_user_grimoire_data();

-- Só usuários logados acessam a tabela...
revoke all on public.user_grimoire_data from anon, authenticated;
grant select, insert, update, delete on public.user_grimoire_data to authenticated;

-- ...e cada um só enxerga a própria linha.
alter table public.user_grimoire_data enable row level security;

drop policy if exists "Ler os proprios dados" on public.user_grimoire_data;
create policy "Ler os proprios dados" on public.user_grimoire_data
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Criar os proprios dados" on public.user_grimoire_data;
create policy "Criar os proprios dados" on public.user_grimoire_data
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Atualizar os proprios dados" on public.user_grimoire_data;
create policy "Atualizar os proprios dados" on public.user_grimoire_data
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Apagar os proprios dados" on public.user_grimoire_data;
create policy "Apagar os proprios dados" on public.user_grimoire_data
  for delete to authenticated using ((select auth.uid()) = user_id);
