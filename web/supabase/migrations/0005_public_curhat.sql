-- Capsule Letter - public curhat wall
-- Run after 0004_push_subscriptions.sql.

alter table public.diary_entries
  add column if not exists is_anonymous boolean not null default true;

-- Public reading goes through this view so the author identity is never
-- exposed for anonymous posts. The view deliberately omits user_id.
create or replace view public.public_curhat as
select
  d.id,
  d.entry_date,
  d.title,
  d.content,
  d.mood,
  d.is_anonymous,
  case
    when d.is_anonymous then null
    else coalesce(nullif(p.name, ''), 'Someone')
  end as author_name,
  d.created_at,
  d.updated_at
from public.diary_entries d
left join public.profiles p on p.id = d.user_id
where d.kind = 'curhat' and d.is_public = true;

grant select on public.public_curhat to authenticated;
