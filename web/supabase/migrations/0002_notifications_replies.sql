-- Capsule Letter — notifications, comment replies, opening reminders
-- Run after 0001_init.sql in the Supabase SQL editor (or with the Supabase CLI).

-- =========================================================
-- Comment replies
-- =========================================================

alter table public.comments
  add column if not exists parent_id bigint
  references public.comments (id) on delete cascade;

create index if not exists comments_parent_idx
  on public.comments (parent_id);

create or replace function public.validate_comment_parent()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.parent_id is not null then
    if not exists (
      select 1 from public.comments
      where id = new.parent_id and letter_id = new.letter_id
    ) then
      raise exception 'Parent comment does not belong to this letter';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists validate_comment_parent on public.comments;
create trigger validate_comment_parent
  before insert or update on public.comments
  for each row execute function public.validate_comment_parent();

-- =========================================================
-- Letter opening reminder/notification markers
-- =========================================================

alter table public.letters
  add column if not exists reminder_sent_at timestamptz;
alter table public.letters
  add column if not exists opened_notified_at timestamptz;

-- =========================================================
-- Notifications
-- =========================================================

create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (
    type in ('comment', 'comment_reply', 'like', 'letter_opening_soon', 'letter_opened')
  ),
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

create index if not exists notifications_unread_idx
  on public.notifications (user_id)
  where read_at is null;

alter table public.notifications enable row level security;

drop policy if exists "notifications readable by owner" on public.notifications;
create policy "notifications readable by owner"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "notifications updatable by owner" on public.notifications;
create policy "notifications updatable by owner"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "notifications deletable by owner" on public.notifications;
create policy "notifications deletable by owner"
  on public.notifications for delete
  to authenticated
  using (user_id = auth.uid());

grant select, update, delete on public.notifications to authenticated;
grant usage, select on all sequences in schema public to authenticated, anon;

-- =========================================================
-- Notification helpers + triggers
-- =========================================================

-- Inserts a notification for any user. SECURITY DEFINER lets triggers and
-- messaging jobs create rows for another user without opening an insert policy.
create or replace function public.push_notification(
  p_user uuid,
  p_type text,
  p_title text,
  p_body text,
  p_link text
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, type, title, body, link)
  values (p_user, p_type, p_title, p_body, p_link);
$$;

revoke all on function public.push_notification(uuid, text, text, text, text)
  from public, anon, authenticated;

create or replace function public.notify_on_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  letter_owner uuid;
  parent_author uuid;
  actor_name text;
  excerpt text;
begin
  select user_id into letter_owner from public.letters where id = new.letter_id;
  select coalesce(nullif(name, ''), 'Someone')
    into actor_name from public.profiles where id = new.user_id;

  excerpt := left(regexp_replace(new.comment, '<[^>]*>', '', 'g'), 140);

  if new.parent_id is not null then
    select user_id into parent_author
      from public.comments where id = new.parent_id;

    if parent_author is not null and parent_author <> new.user_id then
      perform public.push_notification(
        parent_author,
        'comment_reply',
        actor_name || ' replied to your comment',
        excerpt,
        '/letters/' || new.letter_id
      );
    end if;
  end if;

  if letter_owner is not null
     and letter_owner <> new.user_id
     and (parent_author is null or letter_owner <> parent_author) then
    perform public.push_notification(
      letter_owner,
      'comment',
      actor_name || ' commented on your letter',
      excerpt,
      '/letters/' || new.letter_id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists notify_on_comment on public.comments;
create trigger notify_on_comment
  after insert on public.comments
  for each row execute function public.notify_on_comment();

create or replace function public.notify_on_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  letter_owner uuid;
  actor_name text;
begin
  select user_id into letter_owner from public.letters where id = new.letter_id;
  if letter_owner is null or letter_owner = new.user_id then
    return new;
  end if;

  select coalesce(nullif(name, ''), 'Someone')
    into actor_name from public.profiles where id = new.user_id;

  perform public.push_notification(
    letter_owner,
    'like',
    actor_name || ' liked your letter',
    null,
    '/letters/' || new.letter_id
  );

  return new;
end;
$$;

drop trigger if exists notify_on_like on public.letter_likes;
create trigger notify_on_like
  after insert on public.letter_likes
  for each row execute function public.notify_on_like();
