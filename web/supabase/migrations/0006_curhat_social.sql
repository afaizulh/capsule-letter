-- Capsule Letter - likes and comments on public curhat
-- Run after 0005_public_curhat.sql.

create table if not exists public.curhat_likes (
  id bigint generated always as identity primary key,
  entry_id bigint not null references public.diary_entries (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (entry_id, user_id)
);

create index if not exists curhat_likes_entry_idx
  on public.curhat_likes (entry_id);

create table if not exists public.curhat_comments (
  id bigint generated always as identity primary key,
  entry_id bigint not null references public.diary_entries (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  parent_id bigint references public.curhat_comments (id) on delete cascade,
  comment text not null,
  created_at timestamptz not null default now()
);

create index if not exists curhat_comments_entry_idx
  on public.curhat_comments (entry_id, created_at desc);

create index if not exists curhat_comments_parent_idx
  on public.curhat_comments (parent_id);

-- A curhat entry is readable when it is a public curhat. SECURITY DEFINER so
-- the policies below can check the diary row without exposing private entries.
create or replace function public.can_read_curhat(p_entry_id bigint)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.diary_entries
    where id = p_entry_id
      and kind = 'curhat'
      and is_public
  );
$$;

-- A reply must belong to the same curhat entry as its parent comment.
create or replace function public.validate_curhat_comment_parent()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.parent_id is not null then
    if not exists (
      select 1 from public.curhat_comments
      where id = new.parent_id and entry_id = new.entry_id
    ) then
      raise exception 'Parent comment does not belong to this curhat';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists validate_curhat_comment_parent on public.curhat_comments;
create trigger validate_curhat_comment_parent
  before insert or update on public.curhat_comments
  for each row execute function public.validate_curhat_comment_parent();

alter table public.curhat_likes enable row level security;
alter table public.curhat_comments enable row level security;

drop policy if exists "likes on readable curhat" on public.curhat_likes;
create policy "likes on readable curhat"
  on public.curhat_likes for select
  to authenticated
  using (public.can_read_curhat(entry_id));

drop policy if exists "users like readable curhat" on public.curhat_likes;
create policy "users like readable curhat"
  on public.curhat_likes for insert
  to authenticated
  with check (user_id = auth.uid() and public.can_read_curhat(entry_id));

drop policy if exists "users remove own curhat likes" on public.curhat_likes;
create policy "users remove own curhat likes"
  on public.curhat_likes for delete
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "comments on readable curhat" on public.curhat_comments;
create policy "comments on readable curhat"
  on public.curhat_comments for select
  to authenticated
  using (public.can_read_curhat(entry_id));

drop policy if exists "users comment on readable curhat" on public.curhat_comments;
create policy "users comment on readable curhat"
  on public.curhat_comments for insert
  to authenticated
  with check (user_id = auth.uid() and public.can_read_curhat(entry_id));

grant select, insert, update, delete on public.curhat_likes to authenticated;
grant select, insert, update, delete on public.curhat_comments to authenticated;
grant usage, select on all sequences in schema public to authenticated, anon;
