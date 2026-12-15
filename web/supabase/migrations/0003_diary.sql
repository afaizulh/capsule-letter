-- Capsule Letter - diary entries and private curhat notes
-- Run after 0001_init.sql and 0002_notifications_replies.sql.

create table if not exists public.diary_entries (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  entry_date date not null default (now() at time zone 'Asia/Jakarta')::date,
  kind text not null default 'diary' check (kind in ('diary', 'curhat')),
  title text not null default '',
  content text not null,
  mood text check (mood in ('great', 'good', 'okay', 'low', 'awful')),
  -- Reserved for a later anonymous public curhat feed. Entries stay private
  -- until a public read policy is added.
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists diary_entries_user_date_idx
  on public.diary_entries (user_id, entry_date desc, created_at desc);

create or replace function public.touch_diary_entry_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_diary_entry_updated_at on public.diary_entries;
create trigger touch_diary_entry_updated_at
  before update on public.diary_entries
  for each row execute function public.touch_diary_entry_updated_at();

alter table public.diary_entries enable row level security;

drop policy if exists "diary entries readable by owner" on public.diary_entries;
create policy "diary entries readable by owner"
  on public.diary_entries for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "diary entries insertable by owner" on public.diary_entries;
create policy "diary entries insertable by owner"
  on public.diary_entries for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "diary entries updatable by owner" on public.diary_entries;
create policy "diary entries updatable by owner"
  on public.diary_entries for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "diary entries deletable by owner" on public.diary_entries;
create policy "diary entries deletable by owner"
  on public.diary_entries for delete
  to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.diary_entries to authenticated;
grant usage, select on all sequences in schema public to authenticated, anon;
