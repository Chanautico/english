-- GRIMOIRE: exclusão de conta e feedback dos testadores. Rode depois de schema.sql. Pode repetir.

-- Apaga a conta de quem chama; os dados e feedbacks vão junto pelo "on delete cascade".
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

create table if not exists public.user_feedback (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('ideia', 'problema', 'elogio')),
  message    text not null check (char_length(btrim(message)) between 3 and 2000),
  platform   text check (char_length(platform) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists user_feedback_user_created on public.user_feedback (user_id, created_at);

-- No máximo 10 mensagens por hora por conta. Também impede forjar autor e data.
create or replace function public.guard_user_feedback()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.user_id := auth.uid();
  new.created_at := now();
  if (select count(*) from public.user_feedback f where f.user_id = new.user_id and f.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'feedback limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_user_feedback() from public, anon, authenticated;
drop trigger if exists guard_user_feedback on public.user_feedback;
create trigger guard_user_feedback before insert on public.user_feedback
  for each row execute function public.guard_user_feedback();

-- Quem usa o app só envia; ler é pelo painel do Supabase.
revoke all on public.user_feedback from anon, authenticated;
grant insert (kind, message, platform) on public.user_feedback to authenticated;
alter table public.user_feedback enable row level security;
drop policy if exists "Enviar feedback" on public.user_feedback;
create policy "Enviar feedback" on public.user_feedback
  for insert to authenticated with check ((select auth.uid()) = user_id);
