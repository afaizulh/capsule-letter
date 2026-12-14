# Capsule Letter

> **Migrasi tech stack:** versi baru memakai **Next.js 16 + Supabase**
> (Auth, Postgres, Storage, RLS) dan berada di folder [`web/`](web/README.md).
> Jalankan dengan `cd web && npm install && npm run dev`. Kode PHP di bawah ini
> dipertahankan sebagai referensi versi lama.

Website **time capsule** berbasis **PHP Native** yang memungkinkan pengguna menulis surat untuk diri sendiri di masa depan. Surat akan terkunci sampai tanggal pembukaan yang ditentukan. Saat dibuka, pengguna dapat membaca kembali harapan, target, dan pesan yang pernah ditulis, lalu merenungkan apa yang sudah tercapai.

Project ini merupakan tugas **CCIT FTUI Semester 3**.

---

## Daftar Isi

- [Tentang Proyek](#tentang-proyek)
- [Konsep & Cara Kerja](#konsep--cara-kerja)
- [Fitur Utama](#fitur-utama)
- [Tech Stack](#tech-stack)
- [Struktur Direktori](#struktur-direktori)
- [Alur Aplikasi](#alur-aplikasi)
- [Skema Database](#skema-database)
- [Instalasi & Menjalankan](#instalasi--menjalankan)
- [Konfigurasi](#konfigurasi)
- [Aturan Bisnis](#aturan-bisnis)
- [Keamanan](#keamanan)
- [CI / Workflow](#ci--workflow)
- [Catatan & Keterbatasan](#catatan--keterbatasan)

---

## Tentang Proyek

**Capsule Letter** adalah aplikasi web untuk membuat "surat kapsul waktu". Pengguna menulis surat, memilih tanggal kapan surat boleh dibuka, lalu menyimpannya. Selama tanggal tersebut belum tiba, isi surat dan lampirannya tidak dapat diakses.

Surat dapat disimpan sebagai:

- **Private** — hanya pemilik yang bisa membaca.
- **Public** — dapat dibaca siapa saja, tetapi identitas penulis tetap **anonim**.

Surat publik yang sudah terbuka dapat diberi **like** dan **komentar**. Komentar akan difilter otomatis terhadap daftar kata terlarang yang dikelola admin.

---

## Konsep & Cara Kerja

1. Pengguna mendaftar dan login.
2. Pengguna membuat surat: judul, kategori (opsional), isi (rich text), lampiran (opsional), tanggal pembukaan, dan visibilitas.
3. Surat disimpan dengan status **terkunci** sampai `unlock_date` terlewati.
4. Setelah tanggal tiba, isi surat dan lampiran dapat dibuka.
5. Surat publik muncul di feed beranda dan bisa di-like/dikomentari.
6. Admin mengelola kategori dan daftar kata terlarang untuk moderasi komentar.

---

## Fitur Utama

### Autentikasi
- Registrasi dengan nama depan, nama belakang, email, dan password.
- Password di-hash menggunakan `password_hash()`.
- Login dengan verifikasi `password_verify()`.
- Session-based authentication.
- Role pengguna: `user` dan `admin`.
- Logout dan proteksi halaman (redirect ke login jika belum masuk).

### Manajemen Surat
- **Create** surat dengan editor rich text (TinyMCE).
- Kategori surat (opsional).
- Lampiran gambar/dokumen: `jpg`, `jpeg`, `png`, `pdf`, `doc`, `docx` (maks. 2 MB).
- **Home dashboard** menampilkan feed surat publik (maks. 20 surat terbaru yang sudah terbuka) dan daftar surat milik pengguna.
- **My Letters** menampilkan total, jumlah terkunci, dan jumlah terbuka, serta aksi edit/detail/hapus.
- **Detail surat** dengan status lock/unlock, isi surat tersanitasi, lampiran (gambar/PDF dibuka inline, dokumen Word diunduh), like, dan komentar.
- **Update** surat selama 3 hari sejak dibuat.
- **Delete** surat selama 7 hari sejak dibuat.
- Modal konfirmasi untuk update dan delete.

### Interaksi Sosial
- **Like** khusus surat publik (toggle like/unlike).
- **Komentar** khusus surat publik yang sudah terbuka, ditulis dengan editor TinyMCE.
- **Filter kata terlarang**: kata terlarang disensor menjadi `***` sebelum disimpan.
- Nama komentator ditampilkan dari bagian lokal email (sebelum `@`).

### Admin Panel
- Menambah dan menghapus **kategori** (slug dibuat otomatis).
- Menambah dan menghapus **kata terlarang** untuk moderasi komentar.
- Hanya dapat diakses oleh user dengan role `admin`.

### UI/UX
- Bootstrap 5.3 + Bootstrap Icons.
- Sidebar responsif (collapse di mobile).
- Font Space Grotesk + TinyMCE untuk pengalaman menulis.
- Tema minimalis hitam-putih dengan aksen oranye.
- Tampilan tanggal menggunakan zona waktu **Asia/Jakarta (WIB)**.

---

## Tech Stack

| Komponen | Teknologi |
|---|---|
| Bahasa | PHP 8+ (PHP Native, tanpa framework) |
| Database | MySQL 8 / MariaDB (`mysqli`) |
| Frontend | HTML5, CSS3, JavaScript vanilla |
| CSS Framework | Bootstrap 5.3.3 (CDN) |
| Ikon | Bootstrap Icons 1.11.3 (CDN) |
| Rich Text Editor | TinyMCE 6.8.2 (CDN) |
| Font | Space Grotesk (Google Fonts) |
| Web Server | Apache (Laragon / XAMPP) atau Docker (`php:8.2-apache`) |
| Container | Docker + Docker Compose |
| Database GUI | phpMyAdmin (Docker, port 8081) |
| Konfigurasi | Environment variable via `.env` |
| CI | GitHub Actions (self-hosted runner) |

---

## Struktur Direktori

```text
capsule-letter/
├── index.php                          # Redirect ke halaman home
├── readme.md
├── .env.example                       # Contoh environment variable
├── .dockerignore
├── Dockerfile                         # Image PHP 8.2 + Apache
├── docker-compose.yml                 # Service app + MySQL + phpMyAdmin
├── .github/
│   └── workflows/
│       └── ci.yml                     # CI: cek sintaks PHP & Docker
├── config/
│   ├── app.php                        # Base URL dari env APP_URL
│   └── database.php                   # Koneksi database (mysqli) dari env
├── controller/
│   ├── admin/
│   │   ├── process-category.php       # Tambah/hapus kategori (admin)
│   │   └── process-word.php           # Tambah/hapus kata terlarang (admin)
│   ├── auth/
│   │   ├── process-login.php          # Proses login
│   │   ├── process-logout.php         # Proses logout
│   │   └── process-register.php       # Proses registrasi
│   ├── comment/
│   │   └── process-comment.php        # Simpan komentar + filter kata
│   ├── create-letter/
│   │   └── process-create.php         # Simpan surat baru + upload
│   ├── delete-letter/
│   │   └── process-delete.php         # Hapus surat (batas 7 hari + CSRF)
│   ├── edit-letter/
│   │   └── process-edit.php           # (masih kosong)
│   └── update-letter/
│       └── process-update.php         # Update surat (batas 3 hari + CSRF)
├── resources/
│   ├── layout-page.php                # Template layout dasar
│   ├── css/
│   │   ├── home-my-letters.css
│   │   ├── my-letter.css
│   │   ├── public-letter-feed.css
│   │   ├── sidebar.css
│   │   └── update-letter.css
│   ├── includes/
│   │   ├── head.php                   # Meta, CDN, style global
│   │   ├── sidebar.php                # Navigasi sidebar
│   │   ├── profile-badge.php          # Badge user + logout
│   │   ├── footer.php                 # Footer
│   │   ├── scripts.php                # Bootstrap JS + init TinyMCE
│   │   └── script-eye.php             # Toggle show/hide password
│   ├── uploads/                       # Penyimpanan lampiran
│   └── views/
│       ├── home.php                   # Dashboard utama
│       ├── create.php                 # Form buat surat
│       ├── my-letter.php              # Daftar surat pengguna
│       ├── detail-letter.php          # Detail surat + like + komentar + unduh
│       ├── update-letter.php          # Form edit surat
│       ├── admin/
│       │   └── dashboard.php          # Panel admin
│       └── auth/
│           ├── login.php
│           └── register.php
└── database/
    ├── 01-schema.sql                  # Skema database (auto-init Docker)
    └── 02-seed.sql                    # Seed akun admin default
```

---

## Alur Aplikasi

```text
index.php
   └── redirect → resources/views/home.php
                      │
                      ├── belum login → auth/login.php
                      │                     └── process-login.php
                      │                           ├── admin → admin/dashboard.php
                      │                           └── user  → home.php
                      │
                      ├── Create  → create.php → process-create.php
                      ├── My Letter → my-letter.php
                      │                 ├── Update → update-letter.php → process-update.php
                      │                 └── Delete → process-delete.php
                      └── Detail → detail-letter.php
                                      ├── Like (POST)
                                      └── Comment → process-comment.php
```

### Alur pembuatan surat
`create.php` (form + TinyMCE) → `process-create.php` (validasi, upload lampiran, insert ke tabel `letters`) → redirect kembali ke `create.php` dengan pesan sukses/gagal.

### Alur pembukaan surat
`detail-letter.php` mengambil surat berdasarkan `id`. Surat hanya bisa diakses jika milik user **atau** `is_public = 1`. Isi surat hanya ditampilkan jika `unlock_date <= sekarang`. Lampiran hanya bisa diunduh jika surat sudah terbuka.

---

## Skema Database

Nama database: **`db_capsule_letter`**.

> Skema lengkap tersedia di **`database/01-schema.sql`** dan seed akun admin di **`database/02-seed.sql`**. Ringkasan di bawah mengikuti file tersebut.

### Akun Admin Default

`database/02-seed.sql` membuat akun admin awal (hanya jika belum ada):

| Field | Value |
|---|---|
| Email | `admin@gmail.com` |
| Password | `admin123` |
| Role | `admin` |

> Segera ganti password akun admin ini sebelum dipakai di lingkungan nyata.

### Tabel `users`
| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | ID user |
| `name` | VARCHAR(255) | Nama lengkap |
| `email` | VARCHAR(255) UNIQUE | Email login |
| `password` | VARCHAR(255) | Hash password |
| `role` | VARCHAR(20) | `user` / `admin` |
| `created_at` | TIMESTAMP | Waktu registrasi |

### Tabel `letters`
| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | ID surat |
| `user_id` | INT FK → users.id | Pemilik surat |
| `category_id` | INT NULL FK → categories.id | Kategori (opsional) |
| `title` | VARCHAR(255) | Judul surat |
| `content` | LONGTEXT | Isi surat (HTML TinyMCE) |
| `attachment` | VARCHAR(255) NULL | Nama file lampiran |
| `unlock_date` | DATETIME | Tanggal surat dapat dibuka |
| `is_public` | TINYINT(1) | `0` private, `1` public |
| `created_at` | TIMESTAMP | Waktu pembuatan |
| `opened_at` | DATETIME NULL | (disebut di komentar kode) |

### Tabel `categories`
| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | ID kategori |
| `name` | VARCHAR(100) UNIQUE | Nama kategori |
| `slug` | VARCHAR(120) UNIQUE | Slug otomatis |

### Tabel `forbidden_words`
| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | ID kata |
| `word` | VARCHAR(100) UNIQUE | Kata yang difilter |

### Tabel `comments`
| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | ID komentar |
| `letter_id` | INT FK → letters.id | Surat terkait |
| `user_id` | INT FK → users.id | Penulis komentar |
| `comment` | TEXT | Isi komentar (sudah difilter) |
| `created_at` | DATETIME | Waktu komentar |

### Tabel `letter_likes`
| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT PK AUTO_INCREMENT | ID like |
| `letter_id` | INT FK → letters.id | Surat yang di-like |
| `user_id` | INT FK → users.id | User yang memberi like |

Disarankan ada constraint unik `(letter_id, user_id)` agar satu user hanya bisa memberi satu like per surat.

### Skema SQL

```sql
CREATE DATABASE IF NOT EXISTS db_capsule_letter
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE db_capsule_letter;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE forbidden_words (
  id INT AUTO_INCREMENT PRIMARY KEY,
  word VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE letters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  category_id INT NULL,
  title VARCHAR(255) NOT NULL,
  content LONGTEXT NOT NULL,
  attachment VARCHAR(255) NULL,
  unlock_date DATETIME NOT NULL,
  is_public TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  opened_at DATETIME NULL,
  CONSTRAINT fk_letters_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_letters_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE TABLE comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  letter_id INT NOT NULL,
  user_id INT NOT NULL,
  comment TEXT NOT NULL,
  created_at DATETIME NOT NULL,
  CONSTRAINT fk_comments_letter FOREIGN KEY (letter_id) REFERENCES letters(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE letter_likes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  letter_id INT NOT NULL,
  user_id INT NOT NULL,
  UNIQUE KEY uniq_letter_user (letter_id, user_id),
  CONSTRAINT fk_likes_letter FOREIGN KEY (letter_id) REFERENCES letters(id) ON DELETE CASCADE,
  CONSTRAINT fk_likes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

---

## Instalasi & Menjalankan

### Prasyarat

**Menjalankan dengan Docker (disarankan):**
- Docker Engine + Docker Compose.
- Port `8080` (web), `8081` (phpMyAdmin), dan `3307` (MySQL host) tidak sedang dipakai.

**Menjalankan tanpa Docker:**
- PHP **8.0+** dengan ekstensi `mysqli`, `fileinfo`, `mbstring`, `dom`.
- MySQL atau MariaDB.
- Apache (Laragon / XAMPP) atau web server lain.
- Browser modern.

### Langkah (Docker)

1. **Clone repositori**
   ```bash
   git clone https://github.com/afaizulh/capsule-letter.git
   cd capsule-letter
   ```

2. **Siapkan environment**
   ```bash
   cp .env.example .env
   ```
   Sesuaikan nilai di `.env` bila perlu (port, kredensial database, `APP_URL`).

3. **Skema database otomatis**
   - Folder `database/` berisi `01-schema.sql` (skema) dan `02-seed.sql` (akun admin default).
   - Folder tersebut di-mount ke `/docker-entrypoint-initdb.d` dan otomatis dieksekusi saat container MySQL **pertama kali** dibuat.
   - Jika volume `db_data` sudah pernah dibuat, init tidak dijalankan ulang. Untuk mengulang dari nol:
     ```bash
     docker compose down -v
     ```
   - Alternatif import manual setelah container berjalan:
     ```bash
     docker compose exec -T db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < database/01-schema.sql
     docker compose exec -T db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < database/02-seed.sql
     ```

4. **Jalankan aplikasi**
   ```bash
   docker compose up -d --build
   ```
   - Web: `http://localhost:8080`
   - phpMyAdmin: `http://localhost:8081`
   - MySQL dari host: `localhost:3307`
   - Database, user, dan password mengikuti variabel di `.env`.

5. **Akun admin default**
   Seed `02-seed.sql` sudah membuat akun admin:
   - Email: `admin@gmail.com`
   - Password: `admin123`

   Segera ganti password setelah login. Alternatif membuat hash password baru:
   ```bash
   docker compose exec app php -r "echo password_hash('password-baru', PASSWORD_DEFAULT), PHP_EOL;"
   ```
   Lalu update kolom `password` pada tabel `users`.

6. **Menghentikan aplikasi**
   ```bash
   docker compose down        # hentikan container
   docker compose down -v     # hentikan + hapus data volume MySQL
   ```

### Langkah (Tanpa Docker)

1. **Clone repositori** dan letakkan di web root:
   - Laragon: `C:\laragon\www\capsule-letter`
   - XAMPP: `C:\xampp\htdocs\capsule-letter`

2. **Siapkan environment**
   - File `.env` hanya dibaca otomatis oleh Docker Compose. Untuk mode manual, set environment variable lewat konfigurasi web server (mis. `SetEnv` Apache) atau panel Laragon/XAMPP.
   - Gunakan `DB_HOST=localhost`, `DB_PORT=3306`, dan kredensial MySQL lokal.
   - `APP_URL` harus sesuai alamat aplikasi, misalnya `http://localhost/capsule-letter`.
   - Jika environment variable tidak tersedia, aplikasi memakai default (lihat tabel di bawah).

3. **Buat database**
   - Buat database `db_capsule_letter`, lalu import `database/01-schema.sql` dan `database/02-seed.sql`.
   - Contoh via CLI:
     ```bash
     mysql -u root -p < database/01-schema.sql
     mysql -u root -p < database/02-seed.sql
     ```
   - Atau gunakan phpMyAdmin/TablePlus.

4. **Akun admin**
   `02-seed.sql` membuat akun admin default (`admin@gmail.com` / `admin123`). Ganti password setelah login.

5. **Pastikan folder upload dapat ditulis**
   - `resources/uploads/` harus ada dan writable oleh user web server.

6. **Jalankan**
   - Akses `APP_URL` (contoh `http://localhost/capsule-letter/`).
   - `index.php` akan mengarahkan ke halaman home/login.

---

## Konfigurasi

Seluruh konfigurasi dibaca dari **environment variable**. Untuk Docker, nilai diambil dari file `.env`; untuk instalasi manual, set di environment web server (atau gunakan `.env` bila didukung).

### Variabel Environment

| Variabel | Default | Keterangan |
|---|---|---|
| `APP_PORT` | `8080` | Port host untuk web (Docker Compose) |
| `APP_URL` | `http://localhost:8080` | Base URL aplikasi untuk semua link & redirect |
| `DB_HOST` | `db` (Docker) / `localhost` (manual) | Host database |
| `DB_PORT` | `3306` (Docker) | Port database di dalam jaringan container |
| `DB_DATABASE` | `db_capsule_letter` | Nama database |
| `DB_USERNAME` | `capsule_user` (Docker) / `root` (manual) | User database |
| `DB_PASSWORD` | `capsule_password` (Docker) | Password database |
| `DB_ROOT_PASSWORD` | `root_secret` | Password root MySQL (hanya untuk container `db`) |

> Saat memakai Docker, phpMyAdmin tersedia di `http://localhost:8081` dan otomatis terhubung ke service `db`.

### `config/app.php`
```php
$baseUrl = rtrim(getenv('APP_URL') ?: 'http://localhost:8080', '/');
```
Digunakan sebagai basis semua link dan redirect.

### `config/database.php`
```php
$servername = getenv('DB_HOST') ?: 'localhost';
$port       = (int)(getenv('DB_PORT') ?: 3306);
$database   = getenv('DB_DATABASE') ?: 'db_capsule_letter';
$username   = getenv('DB_USERNAME') ?: 'root';
$password   = getenv('DB_PASSWORD') !== false ? getenv('DB_PASSWORD') : '';

$conn = mysqli_connect($servername, $username, $password, $database, $port);
```
Mengembalikan objek koneksi `mysqli` yang dipakai oleh controller dan view.

> Jangan commit file `.env` (sudah masuk `.gitignore`). Gunakan secret manager atau environment variable milik server untuk produksi.

---

## Aturan Bisnis

| Aturan | Detail |
|---|---|
| Surat terkunci | Isi & lampiran hanya bisa dibuka jika `unlock_date <= now` |
| Akses surat | Pemilik surat **atau** surat `is_public = 1` |
| Batas edit | 3 hari sejak `created_at`; edit tidak mereset deadline |
| Batas hapus | 7 hari sejak `created_at` |
| Like | Hanya surat publik, satu user satu like (toggle) |
| Komentar | Hanya surat publik yang sudah terbuka |
| Filter kata | Kata terlarang diganti `*` sejumlah panjang kata |
| Anonimitas | Surat publik ditampilkan sebagai "Anonymous" |
| Zona waktu | `Asia/Jakarta` (`+07:00`) |

---

## Keamanan

Beberapa praktik keamanan yang sudah diterapkan:

- **Prepared statements** (`mysqli_prepare` + `bind_param`) untuk mencegah SQL injection.
- **Password hashing** dengan `password_hash()` dan `password_verify()`.
- **CSRF token** pada aksi update, delete, dan like (`hash_equals`).
- **Output escaping** dengan `htmlspecialchars()` pada data yang ditampilkan.
- **Sanitasi HTML** isi surat & komentar di halaman detail menggunakan `DOMDocument` dengan allowlist tag dan atribut.
- **Validasi upload**: ekstensi dan ukuran (maks. 2 MB); proses update juga memvalidasi MIME type dengan `finfo`.
- **Proteksi path traversal** saat mengunduh lampiran (`basename`, `realpath`, cek direktori).
- **Header keamanan** untuk unduhan: `X-Content-Type-Options: nosniff`, `Content-Disposition`, `Cache-Control: private, no-store`.
- **Kredensial database via environment variable**, bukan hardcoded di source code.

---

## CI / Workflow

File `.github/workflows/ci.yml` menjalankan pengecekan pada setiap push ke `main`, `master`, `develop`, dan setiap pull request:

1. **Cek sintaks PHP** — menjalankan `php -l` pada seluruh file `.php`.
2. **Verifikasi Docker** — cek `docker --version` dan `docker compose version`, serta validasi `docker compose config` jika file compose tersedia.

Workflow menggunakan **self-hosted runner**.

---

## Catatan & Keterbatasan

Beberapa hal yang perlu diketahui untuk pengembangan selanjutnya:

- **Inisialisasi database** hanya berjalan otomatis pada volume MySQL baru. Jika `db_data` sudah ada, perubahan pada `database/*.sql` tidak diterapkan ulang; reset dengan `docker compose down -v` atau import manual.
- **Akun admin default** (`admin@gmail.com` / `admin123`) dibuat oleh `02-seed.sql`; ganti password sebelum produksi.
- **`controller/edit-letter/process-edit.php` masih kosong**. Proses edit sebenarnya ditangani oleh `update-letter/process-update.php`.
- **CSRF belum diterapkan** pada form create dan comment (baru diterapkan pada update, delete, dan like).
- **Validasi komentar** (surat publik & sudah terbuka) belum dicek ulang di server pada `process-comment.php`.
- **Validasi MIME upload** baru ada di proses update; `process-create.php` masih memeriksa ekstensi dan ukuran saja.
- **Hapus data admin** menggunakan `GET` (`?action=delete&id=...`), sebaiknya diubah ke `POST` + CSRF.
- **Like toggle** menggunakan pola hapus-lalu-insert; constraint unik `(letter_id, user_id)` tetap disarankan.
- **Folder `resources/uploads/`** berisi file contoh (`fb7b2ae2d498da0dbc2a403b7fbefa4c.png`); pastikan tidak menyimpan file sensitif dan tambahkan aturan agar file tidak dieksekusi sebagai script.
- **Port MySQL host** di Docker Compose adalah `3307` (bukan `3306`) agar tidak bentrok dengan MySQL lokal.
- **phpMyAdmin** terekspos di port `8081`; jangan diekspos ke publik tanpa autentikasi tambahan.

---

## Kontributor

Dibuat untuk project **CCIT FTUI Semester 3**.

Repository: [github.com/afaizulh/capsule-letter](https://github.com/afaizulh/capsule-letter)
