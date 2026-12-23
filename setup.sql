-- Run once in Supabase > SQL Editor, AFTER creating the user admin@example.com.
create table public.cards (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('memory','challenge')),
  text text not null check (char_length(text) between 1 and 80),
  frame text not null check (frame in ('wreath','ribbon','snow','lights','gingerbread')),
  taken_at timestamptz not null,
  path text not null check (path ~ '^[0-9a-f-]{36}\.jpg$')
);

create table public.admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;
insert into public.admins select id from auth.users where email = 'admin@example.com';

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

alter table public.cards enable row level security;
grant select, insert on public.cards to anon;
grant select, insert, update, delete on public.cards to authenticated;

create policy "everyone reads" on public.cards for select to anon, authenticated using (true);
create policy "everyone adds" on public.cards for insert to anon, authenticated with check (true);
create policy "admin edits" on public.cards for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes" on public.cards for delete to authenticated using (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 1048576, array['image/jpeg']);

create policy "everyone uploads photos" on storage.objects for insert to anon, authenticated with check (bucket_id = 'photos');
create policy "admin sees photos" on storage.objects for select to authenticated using (bucket_id = 'photos' and public.is_admin());
create policy "admin deletes photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and public.is_admin());

-- To stop new uploads after the event, run:
-- drop policy "everyone adds" on public.cards;
-- drop policy "everyone uploads photos" on storage.objects;
