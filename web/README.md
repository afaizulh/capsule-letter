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

The script creates the tables, indexes, RLS policies, the profile trigger, the
private `attachments` storage bucket, and a few seed categories/forbidden words.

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
```

Use the **publishable** key (or the legacy anon key). Never put a
**secret / service_role key** (`sb_secret_...`) in a `NEXT_PUBLIC_*` variable —
it bypasses RLS and would leak to the browser. The app refuses to start with a
secret key in that variable.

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
| Forbidden words are filtered before comments are stored | Server action |
| HTML is sanitized with an allowlist before rendering | `lib/sanitize.ts` |

## Security highlights

- No database credentials in the app: the browser/server use the anon key and RLS.
- Passwords and sessions are managed by Supabase Auth (never stored by the app).
- Attachments live in a private bucket; only signed, short-lived URLs are sent.
- Uploads are validated by extension, size (2 MB), and magic bytes.
- Every mutation re-checks ownership; RLS is the final line of defense.

## Project structure

```
web/
├── app/
│   ├── (app)/                 # authenticated area (sidebar + guard)
│   │   ├── page.tsx           # home + public feed
│   │   ├── letters/           # list, create, detail, edit
│   │   └── admin/             # category + forbidden word management
│   ├── (auth)/                # login + register
│   ├── auth/callback/         # Supabase PKCE callback
│   ├── layout.tsx
│   └── globals.css
├── components/                # sidebar, cards, forms, editor
├── lib/
│   ├── actions/               # server actions (auth, letters, social, admin)
│   ├── supabase/              # browser, server, proxy clients
│   ├── auth.ts                # current user + profile
│   ├── sanitize.ts            # HTML allowlist
│   ├── moderation.ts          # forbidden word filter
│   └── upload.ts              # attachment validation
├── proxy.ts                   # Next.js 16 session refresh
└── supabase/migrations/       # database schema + RLS + storage policies
```

The legacy PHP implementation remains in the repository root for reference. Once
you are happy with the rewrite, it can be deleted.
