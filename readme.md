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
- Like dan komentar (dengan filter kata terlarang) + **balasan komentar**.
- **Notifikasi in-app** (komentar, balasan, like) dengan badge belum dibaca.
- **Email reminder** saat surat buka 1 hari lagi dan saat surat sudah terbuka
  (Brevo tanpa domain), dijalankan job terjadwal.
- **Ganti password** di halaman Settings.
- Panel admin untuk kategori dan kata terlarang.

## Struktur Direktori

```text
capsule-letter/
├── docker-compose.yml     # Service web (build dari web/)
├── .env.example           # Contoh environment untuk Docker Compose
├── .github/workflows/
│   ├── ci.yml
│   └── letter-notifications.yml   # Cron email reminder/opened
├── readme.md
└── web/
    ├── Dockerfile         # Multi-stage Next.js (standalone output)
    ├── .dockerignore
    ├── app/               # App Router (halaman + route + api/cron)
    ├── components/
    ├── lib/               # server actions, supabase client, email, dsb.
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

   Isi juga secret server-only untuk notifikasi email: `SUPABASE_SERVICE_ROLE_KEY`,
   `BREVO_API_KEY`, `EMAIL_FROM`, dan `CRON_SECRET`. Jangan beri prefix
   `NEXT_PUBLIC_`. Tanpa domain, pakai **Brevo** (verifikasi email sender,
   gratis 300/hari). `RESEND_API_KEY` opsional bila nanti punya domain.

2. **Siapkan database Supabase**

   Jalankan [`web/supabase/migrations/0001_init.sql`](web/supabase/migrations/0001_init.sql)
   lalu [`0002_notifications_replies.sql`](web/supabase/migrations/0002_notifications_replies.sql)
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

## Email reminder terjadwal

Endpoint `POST /api/cron/letter-notifications` mengirim email 1 hari sebelum
surat terbuka dan saat surat terbuka, sekaligus membuat notifikasi in-app.
Endpoint dilindungi `CRON_SECRET`:

```bash
curl -X POST http://localhost:3000/api/cron/letter-notifications \
  -H "Authorization: Bearer $CRON_SECRET"
```

Tanpa domain, email dikirim lewat **Brevo** dengan single sender yang
diverifikasi (gratis 300/hari). Set `BREVO_API_KEY` dan `EMAIL_FROM` ke alamat
yang diverifikasi di Brevo. `RESEND_API_KEY` hanya dipakai jika nanti domain
sudah diverifikasi.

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
