# Capsule Letter — Next.js + Supabase

A rewrite of the time-capsule letters app on a lighter, safer, and faster stack.

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| Language | TypeScript |
| UI | Tailwind CSS v4, lucide-react |
| Database | Supabase Postgres + Row Level Security |
| Auth | Supabase Auth (email/password, cookie sessions via `@supabase/ssr`) |
| File storage | Supabase Storage (private `attachments` bucket, signed URLs) |
| Rich text | TipTap |

Compared to the legacy PHP + MySQL version, there is no database server or
phpMyAdmin to run. Access rules live in the database (RLS), sessions/passwords
are handled by Supabase Auth, and attachments are served through expiring
signed URLs.

## Requirements

- Node.js 20+ (tested on Node 24)
- A Supabase project (free tier is enough)

## 1. Create the Supabase database

1. Open your Supabase project → **SQL Editor**.
2. Paste the entire contents of
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
   and run it.
3. Then paste and run
   [`supabase/migrations/0002_notifications_replies.sql`](supabase/migrations/0002_notifications_replies.sql).
4. Then paste and run
   [`supabase/migrations/0003_diary.sql`](supabase/migrations/0003_diary.sql).
5. Finally paste and run
   [`supabase/migrations/0004_push_subscriptions.sql`](supabase/migrations/0004_push_subscriptions.sql).
6. Then paste and run
   [`supabase/migrations/0005_public_curhat.sql`](supabase/migrations/0005_public_curhat.sql).

The scripts create the tables, indexes, RLS policies, the profile trigger, the
private `attachments` storage bucket, comment replies, the notifications table,
the private diary/curhat entries table, push subscriptions, the public curhat
view, and a few seed categories/forbidden words.

## 2. Configure authentication

For a quick local demo, turn off email confirmation:

- **Authentication → Providers → Email → Confirm email: off**

If you keep email confirmation on, set:

- **Authentication → URL Configuration → Site URL:** `http://localhost:3000`
- **Redirect URLs:** `http://localhost:3000/**`

Signup already redirects through `/auth/callback`, which exchanges the PKCE
code for a session.

## 3. Environment variables

```bash
cp .env.example .env.local
```

Fill in values from **Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxxx
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# server-only (never NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=sb_secret_xxxxxxxxxxxxxxxxxxxxx

# Web Push (desktop + installed mobile app). Generate once with:
# npx web-push generate-vapid-keys
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:you@example.com

CRON_SECRET=change-me-to-a-long-random-string
```

Use the **publishable** key (or the legacy anon key). Never put a
**secret / service_role key** (`sb_secret_...`) in a `NEXT_PUBLIC_*` variable �?"
it bypasses RLS and would leak to the browser. The app refuses to start with a
secret key in that variable. The service role key is only read by the scheduled
notification job and push delivery on the server.

## 4. Run

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## 5. Make yourself an admin

Sign up first, then run in the SQL editor:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

The **Admin Panel** link appears in the sidebar, where you can manage categories
and forbidden words.

## 6. Notifications, replies, and push

- **In-app notifications** live under **Notifications** in the sidebar (unread
  badge included). They are created by database triggers when someone comments,
  replies, or likes your letter.
- **Web push notifications** appear on the desktop or phone even when the app is
  closed, like WhatsApp Web. Enable them per device under **Settings →
  Notifications**. On iOS 16.4+ the app must be installed to the Home Screen
  first.
- **Comment replies**: any comment on an unlocked public letter has a **Reply**
  action. Replies are one level deep and notify the parent author.
- **Change password** is under **Settings**.

### Push setup

1. Generate a VAPID key pair once:

   ```bash
   npx web-push generate-vapid-keys
   ```

2. Set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and
   `VAPID_SUBJECT` (a `mailto:` address) in your environment.

3. Apply `0004_push_subscriptions.sql` so devices can register.

The server sends a push whenever a comment, reply, like, or opening reminder is
created. Subscriptions the push service reports as gone are removed
automatically.

### Opening reminders

`POST /api/cron/letter-notifications` creates the one-day and "now open"
notifications and sends push. It is protected by `CRON_SECRET`:

```bash
curl -X POST http://localhost:3000/api/cron/letter-notifications \
  -H "Authorization: Bearer $CRON_SECRET"
```

### Scheduling on Vercel (free)

Deploy with **Root Directory = `web`**. [`vercel.json`](vercel.json) runs the job
daily; on the Hobby plan cron jobs run once per day and Vercel sends
`CRON_SECRET` automatically as `Authorization: Bearer ...` when that env var is
set. The GitHub workflow is manual (`workflow_dispatch`) only.

> To skip notifications for letters that opened before you enabled this feature,
> run once in the SQL editor:
>
> ```sql
> update public.letters
> set opened_notified_at = now()
> where unlock_date <= now() and opened_notified_at is null;
> ```

## 7. Diary and public curhat

- **Diary** (`/diary`) is a private daily journal with an optional mood and a
  streak counter.
- A **Curhat** is a quick emotional entry written from the same form. It can be
  **private** (default), **public anonymously**, or **public with your name**.
- Public curhat appears on `/curhat`. The feed reads the `public_curhat` view,
  which never exposes `user_id` and returns no author name for anonymous posts.

## Scripts

```bash
npm run dev        # start dev server
npm run build      # production build
npm run start      # run the production build
npm run typecheck  # tsc --noEmit
npm run test:e2e   # Playwright E2E (public + auth flows)
```

## E2E tests

```bash
npm run test:e2e
```

Uses Playwright with the locally installed Microsoft Edge (no browser download).
The dev server is started automatically or reused on port 3000.

The authenticated lifecycle test (register → create → comment → like → edit →
delete) needs auto-confirmed signups. You can either:

- turn off **Authentication → Providers → Email → Confirm email**, then run
  `$env:E2E_FULL=1; npm run test:e2e`, or
- create a confirmed test user manually and run
  `$env:E2E_EMAIL="test@example.com"; $env:E2E_PASSWORD="Password123!"; npm run test:e2e`.

Re-enable email confirmation afterwards.

## Business rules (enforced in the app and in RLS)

| Rule | Where |
|---|---|
| A letter is readable only by its owner, or when `is_public` and `unlock_date <= now()` | RLS on `letters` |
| Content and attachments stay hidden until the opening date | Pages + storage signed URLs |
| Edit only within 3 days of creation | Server action + RLS |
| Delete only within 7 days of creation | Server action + RLS |
| Likes/comments only on public, unlocked letters; one like per user | RLS + unique constraint |
| Replies must point at a comment on the same letter | Trigger + server action |
| Comments, replies, and likes notify the letter owner (never yourself) | Database triggers |
| One-day reminder and "now open" notifications send once per letter (in-app + push) | Cron route + `reminder_sent_at` / `opened_notified_at` |
| Forbidden words are filtered before comments are stored | Server action |
| HTML is sanitized with an allowlist before rendering | `lib/sanitize.ts` |
| Diary entries are private; public curhat is readable through a view that hides anonymous authors | RLS + `public_curhat` view |

## Security highlights

- No database credentials in the app: the browser/server use the anon key and RLS.
- Passwords and sessions are managed by Supabase Auth (never stored by the app).
- Attachments live in a private bucket; only signed, short-lived URLs are sent.
- Uploads are validated by extension, size (2 MB), and magic bytes.
- Every mutation re-checks ownership; RLS is the final line of defense.
- The service role key is server-only and used exclusively by the cron route
  and Web Push delivery, which require the `CRON_SECRET` bearer token.

## Project structure

```
web/
├── app/
│   ├── (app)/                 # authenticated area (sidebar + guard)
│   │   ├── page.tsx           # home + public feed
│   │   ├── letters/           # list, create, detail, edit
│   │   ├── notifications/     # notification centre
│   │   ├── settings/          # password, notifications, install
│   │   └── admin/             # category + forbidden word management
│   ├── (auth)/                # login + register
│   ├── api/cron/              # opening notification + push job
│   ├── auth/callback/         # Supabase PKCE callback
│   ├── layout.tsx
│   └── globals.css
├── components/                # sidebar, cards, forms, editor, reply form
├── lib/
│   ├── actions/               # server actions (auth, letters, diary, social, push, admin, notifications)
│   ├── supabase/              # browser, server, proxy clients
│   ├── push.ts                # Web Push delivery (VAPID)
│   ├── auth.ts                # current user + profile
│   ├── sanitize.ts            # HTML allowlist
│   ├── moderation.ts          # forbidden word filter
│   └── upload.ts              # attachment validation
├── proxy.ts                   # Next.js 16 session refresh
└── supabase/migrations/       # database schema + RLS + storage policies
```

Docker builds this folder (`web/Dockerfile`) and serves the standalone output.
