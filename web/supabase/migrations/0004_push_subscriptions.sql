-- Capsule Letter - Web Push subscriptions
-- Run after 0001_init.sql, 0002_notifications_replies.sql, and 0003_diary.sql.

create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_idx
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "push subscriptions readable by owner" on public.push_subscriptions;
create policy "push subscriptions readable by owner"
  on public.push_subscriptions for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "push subscriptions insertable by owner" on public.push_subscriptions;
create policy "push subscriptions insertable by owner"
  on public.push_subscriptions for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "push subscriptions updatable by owner" on public.push_subscriptions;
create policy "push subscriptions updatable by owner"
  on public.push_subscriptions for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "push subscriptions deletable by owner" on public.push_subscriptions;
create policy "push subscriptions deletable by owner"
  on public.push_subscriptions for delete
  to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant usage, select on all sequences in schema public to authenticated, anon;
