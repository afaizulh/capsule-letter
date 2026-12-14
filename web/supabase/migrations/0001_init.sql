-- Capsule Letter — initial schema
-- Run this in the Supabase SQL editor (or with the Supabase CLI).

-- =========================================================
-- Tables
-- =========================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id bigint generated always as identity primary key,
  name text not null unique,
  slug text not null unique
);

create table if not exists public.forbidden_words (
  id bigint generated always as identity primary key,
  word text not null unique
);

create table if not exists public.letters (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  category_id bigint references public.categories (id) on delete set null,
  title text not null,
  content text not null,
  attachment_path text,
  unlock_date timestamptz not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  opened_at timestamptz
);

create index if not exists letters_feed_idx
  on public.letters (unlock_date desc)
  where is_public;

create index if not exists letters_user_idx
  on public.letters (user_id, created_at desc);

create table if not exists public.comments (
  id bigint generated always as identity primary key,
  letter_id bigint not null references public.letters (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  comment text not null,
  created_at timestamptz not null default now()
);

create index if not exists comments_letter_idx
  on public.comments (letter_id, created_at desc);

create table if not exists public.letter_likes (
  id bigint generated always as identity primary key,
  letter_id bigint not null references public.letters (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (letter_id, user_id)
);

create index if not exists letter_likes_letter_idx
  on public.letter_likes (letter_id);

-- =========================================================
-- Helpers
-- =========================================================

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.can_view_letter(p_letter_id bigint)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.letters
    where id = p_letter_id
      and (
        user_id = auth.uid()
        or (is_public and unlock_date <= now())
      )
  );
$$;

-- Create a profile automatically when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  full_name text;
begin
  full_name := trim(
    coalesce(new.raw_user_meta_data ->> 'first_name', '') || ' ' ||
    coalesce(new.raw_user_meta_data ->> 'last_name', '')
  );

  if full_name = '' then
    full_name := split_part(new.email, '@', 1);
  end if;

  insert into public.profiles (id, name)
  values (new.id, full_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep immutable columns immutable on update.
create or replace function public.protect_letter_columns()
returns trigger
language plpgsql
as $$
begin
  new.id := old.id;
  new.user_id := old.user_id;
  new.created_at := old.created_at;
  new.opened_at := old.opened_at;
  return new;
end;
$$;

drop trigger if exists protect_letter_columns on public.letters;
create trigger protect_letter_columns
  before update on public.letters
  for each row execute function public.protect_letter_columns();

-- =========================================================
-- Row Level Security
-- =========================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.forbidden_words enable row level security;
alter table public.letters enable row level security;
alter table public.comments enable row level security;
alter table public.letter_likes enable row level security;

-- profiles
drop policy if exists "profiles readable by authenticated" on public.profiles;
create policy "profiles readable by authenticated"
  on public.profiles for select
  to authenticated
  using (true);

-- categories
drop policy if exists "categories readable by everyone" on public.categories;
create policy "categories readable by everyone"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "admins insert categories" on public.categories;
create policy "admins insert categories"
  on public.categories for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "admins delete categories" on public.categories;
create policy "admins delete categories"
  on public.categories for delete
  to authenticated
  using (public.is_admin());

-- forbidden words
drop policy if exists "forbidden words readable by authenticated" on public.forbidden_words;
create policy "forbidden words readable by authenticated"
  on public.forbidden_words for select
  to authenticated
  using (true);

drop policy if exists "admins insert forbidden words" on public.forbidden_words;
create policy "admins insert forbidden words"
  on public.forbidden_words for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "admins delete forbidden words" on public.forbidden_words;
create policy "admins delete forbidden words"
  on public.forbidden_words for delete
  to authenticated
  using (public.is_admin());

-- letters
drop policy if exists "visible letters" on public.letters;
create policy "visible letters"
  on public.letters for select
  to authenticated
  using (user_id = auth.uid() or (is_public and unlock_date <= now()));

drop policy if exists "users insert own letters" on public.letters;
create policy "users insert own letters"
  on public.letters for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "users update own recent letters" on public.letters;
create policy "users update own recent letters"
  on public.letters for update
  to authenticated
  using (user_id = auth.uid() and created_at > now() - interval '3 days')
  with check (user_id = auth.uid());

drop policy if exists "users delete own recent letters" on public.letters;
create policy "users delete own recent letters"
  on public.letters for delete
  to authenticated
  using (user_id = auth.uid() and created_at > now() - interval '7 days');

-- comments
drop policy if exists "comments on visible letters" on public.comments;
create policy "comments on visible letters"
  on public.comments for select
  to authenticated
  using (public.can_view_letter(letter_id));

drop policy if exists "users comment on public unlocked letters" on public.comments;
create policy "users comment on public unlocked letters"
  on public.comments for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.letters l
      where l.id = letter_id
        and l.is_public
        and l.unlock_date <= now()
    )
  );

-- letter likes
drop policy if exists "likes on visible letters" on public.letter_likes;
create policy "likes on visible letters"
  on public.letter_likes for select
  to authenticated
  using (public.can_view_letter(letter_id));

drop policy if exists "users like public unlocked letters" on public.letter_likes;
create policy "users like public unlocked letters"
  on public.letter_likes for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.letters l
      where l.id = letter_id
        and l.is_public
        and l.unlock_date <= now()
    )
  );

drop policy if exists "users remove own likes" on public.letter_likes;
create policy "users remove own likes"
  on public.letter_likes for delete
  to authenticated
  using (user_id = auth.uid());

-- =========================================================
-- Grants (RLS still restricts every row)
-- =========================================================

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.forbidden_words to authenticated;
grant select, insert, update, delete on public.letters to authenticated;
grant select, insert, update, delete on public.comments to authenticated;
grant select, insert, update, delete on public.letter_likes to authenticated;

grant select on public.categories to anon;
grant usage, select on all sequences in schema public to authenticated, anon;

-- =========================================================
-- Storage: private attachments bucket
-- =========================================================

insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', false)
on conflict (id) do nothing;

drop policy if exists "users upload own attachments" on storage.objects;
create policy "users upload own attachments"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "users read allowed attachments" on storage.objects;
create policy "users read allowed attachments"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'attachments'
    and exists (
      select 1 from public.letters l
      where l.attachment_path = storage.objects.name
        and (
          l.user_id = auth.uid()
          or (l.is_public and l.unlock_date <= now())
        )
    )
  );

drop policy if exists "users delete own attachments" on storage.objects;
create policy "users delete own attachments"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- =========================================================
-- Seed data
-- =========================================================

insert into public.categories (name, slug)
values
  ('Personal', 'personal'),
  ('Goals', 'goals'),
  ('Dreams', 'dreams'),
  ('Gratitude', 'gratitude')
on conflict do nothing;

insert into public.forbidden_words (word)
values
  ('idiot'),
  ('stupid'),
  ('hate')
on conflict (word) do nothing;

-- Promote an existing account to admin after it has signed up:
--   update public.profiles
--   set role = 'admin'
--   where id = (select id from auth.users where email = 'you@example.com');
