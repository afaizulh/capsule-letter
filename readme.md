# Capsule Letter

Website **time capsule** untuk menulis surat bagi diri sendiri di masa depan.
Surat terkunci sampai tanggal pembukaan yang ditentukan, lalu dapat dibaca
kembali. Surat publik yang sudah terbuka bisa diberi like dan komentar.

Project ini merupakan tugas **CCIT FTUI Semester 3**.

## Tech Stack

| Layer | Teknologi |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| Bahasa | TypeScript |
| UI | Tailwind CSS v4, lucide-react, TipTap |
| Database | Supabase Postgres + Row Level Security |
| Auth | Supabase Auth (email/password, cookie session) |
| Storage | Supabase Storage (bucket privat, signed URL) |
| Container | Docker (multi-stage, standalone output) |

Seluruh aplikasi berada di folder [`web/`](web/README.md). Tidak ada database
server lokal maupun phpMyAdmin; Supabase menangani database, auth, dan storage.

## Fitur

- Surat kapsul waktu: kunci sampai tanggal buka, privat/publik (anonim).
- **Diary book & curhat**: catat harian dengan mood dan streak, plus curhat yang
  bisa privat, publik anonim, atau publik dengan nama di **Curhat wall**.
- Like dan komentar (dengan filter kata terlarang) + **balasan komentar**.
- **Notifikasi in-app** (komentar, balasan, like) dengan badge belum dibaca.
- **Web push notifications** untuk komentar, like, dan pengingat surat yang
  muncul di desktop/HP walau aplikasi ditutup (PWA installable).
- **Ganti password** di halaman Settings.
- Panel admin untuk kategori dan kata terlarang.

## Struktur Direktori

```text
capsule-letter/
├── docker-compose.yml     # Service web (build dari web/)
├── .env.example           # Contoh environment untuk Docker Compose
├── .github/workflows/
│   ├── ci.yml
│   └── letter-notifications.yml   # Cron opening notifications
├── readme.md
└── web/
    ├── Dockerfile         # Multi-stage Next.js (standalone output)
    ├── .dockerignore
    ├── app/               # App Router (halaman + route + api/cron)
    ├── components/
    ├── lib/               # server actions, supabase client, push, dsb.
    ├── supabase/migrations/
    └── README.md          # Dokumentasi lengkap aplikasi
```

## Menjalankan dengan Docker

1. **Siapkan environment**

   ```bash
   cp .env.example .env
   ```

   Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` dari
   **Supabase → Project Settings → API**. Gunakan **publishable/anon key**,
   jangan pernah `sb_secret_...`.

   > Nilai `NEXT_PUBLIC_*` di-*inline* saat build, jadi harus tersedia ketika
   > image dibangun.

   Isi juga secret server-only untuk job notifikasi dan push:
   `SUPABASE_SERVICE_ROLE_KEY` dan `CRON_SECRET`. Untuk notifikasi desktop/HP,
   generate VAPID key sekali dengan `npx web-push generate-vapid-keys`, lalu set
   `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, dan `VAPID_SUBJECT`.
   Jangan beri prefix `NEXT_PUBLIC_` pada private key.

2. **Siapkan database Supabase**

   Jalankan [`web/supabase/migrations/0001_init.sql`](web/supabase/migrations/0001_init.sql)
   lalu [`0002_notifications_replies.sql`](web/supabase/migrations/0002_notifications_replies.sql),
   [`0003_diary.sql`](web/supabase/migrations/0003_diary.sql),
   [`0004_push_subscriptions.sql`](web/supabase/migrations/0004_push_subscriptions.sql), dan
   [`0005_public_curhat.sql`](web/supabase/migrations/0005_public_curhat.sql)
   di **SQL Editor** Supabase. Ikuti langkah lengkap di [`web/README.md`](web/README.md).

3. **Build & jalankan**

   ```bash
   docker compose up -d --build
   ```

   Aplikasi tersedia di `http://localhost:3000` (port dapat diubah lewat
   `APP_PORT`).

4. **Hentikan**

   ```bash
   docker compose down
   ```

## Menjalankan tanpa Docker (development)

```bash
cd web
cp .env.example .env.local   # isi nilai Supabase
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Notifikasi & push terjadwal

Endpoint `POST /api/cron/letter-notifications` membuat notifikasi in-app dan
mengirim web push 1 hari sebelum surat terbuka dan saat surat terbuka. Email
tidak lagi dikirim. Endpoint dilindungi `CRON_SECRET`:

```bash
curl -X POST http://localhost:3000/api/cron/letter-notifications \
  -H "Authorization: Bearer $CRON_SECRET"
```

Job ini membutuhkan `SUPABASE_SERVICE_ROLE_KEY`. Web push juga membutuhkan VAPID
keys di environment; tanpa itu notifikasi in-app tetap dibuat.

Di Vercel (gratis), `web/vercel.json` menjadwalkan job ini harian dan Vercel
otomatis mengirim header `Authorization: Bearer $CRON_SECRET`. Workflow GitHub
hanya manual (`workflow_dispatch`). Deploy dengan **Root Directory = `web`**.

## Scripts (dijalankan di folder `web/`)

```bash
npm run dev        # development server
npm run build      # production build
npm run start      # jalankan hasil build
npm run typecheck  # tsc --noEmit
npm run test:e2e   # Playwright E2E
```

## Dokumentasi

Detail arsitektur, aturan bisnis, keamanan (RLS), dan setup Supabase ada di
[`web/README.md`](web/README.md).
