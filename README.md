# PKBM Ristek Nusantara Jaya - Cabang Pekayon

Website full-stack untuk landing page, pendaftaran online, integrasi WhatsApp, dan sinkron realtime ke Google Spreadsheet.

## Stack

- Frontend: React + Tailwind CSS (Vite)
- Backend: Node.js + Express
- Database: MySQL (XAMPP)

## Struktur Folder

```text
.
|-- frontend
|   |-- src
`-- backend
    |-- sql
    `-- src
```

## 1) Setup Database (XAMPP MySQL)

1. Jalankan Apache + MySQL dari XAMPP.
2. Buka `phpMyAdmin`.
3. Buat database baru: `db_pkbm`.
4. Import file: `backend/sql/schema.sql`.

Jika sebelumnya database sudah pernah dipakai (tabel `registrations` lama), jalankan juga:

5. Import file: `backend/sql/migration_20260406_update_registrations.sql`.
6. Import file: `backend/sql/migration_20260412_create_users.sql`.

## 2) Setup Backend (Windows PowerShell)

Gunakan path dengan tanda kutip karena folder mengandung spasi.

```powershell
Set-Location "d:\ngodingan\smt 4\uas sisfor\backend"
Copy-Item ".env.example" ".env" -Force
npm.cmd install
npm.cmd run dev
```

Jika `npm.cmd` belum terbaca, restart PowerShell setelah install Node.js.
Sesuaikan `.env` jika username/password MySQL berbeda.
Server default berjalan di: `http://localhost:5000`

### Konfigurasi Admin Panel

Edit file `backend/.env`:

- `ADMIN_USERNAME` (wajib diisi)
- `ADMIN_PASSWORD` (wajib diisi)
- `ADMIN_TOKEN_SECRET` (wajib diisi, gunakan string random panjang)
- `ADMIN_TOKEN_EXPIRES_SECONDS` (default 28800 detik / 8 jam)
- `USER_TOKEN_SECRET` (wajib diisi saat production, gunakan string random panjang)
- `USER_TOKEN_EXPIRES_SECONDS` (default 2592000 detik / 30 hari)

### Hardening API (Disarankan Saat Hosting)

Edit `backend/.env`:

- `NODE_ENV=production`

### Konfigurasi Tujuan Data Pendaftaran

Secara default, form pendaftaran langsung disimpan ke database (`registrations`) dan dilihat dari Admin Panel.

#### Opsi Tambahan (Opsional): Sinkron ke Google Form

Isi variabel berikut di `backend/.env`:

- `GOOGLE_FORM_ENABLED=true`
- `GOOGLE_FORM_FAIL_ON_ERROR=false` (true jika ingin submit dianggap gagal saat Google Form gagal)
- `GOOGLE_FORM_ACTION_URL=https://docs.google.com/forms/d/e/<FORM_ID>/formResponse`
- `GOOGLE_FORM_ENTRY_FULL_NAME=entry.xxxxx`
- `GOOGLE_FORM_ENTRY_EMAIL=entry.xxxxx`
- `GOOGLE_FORM_ENTRY_PHONE=entry.xxxxx`
- `GOOGLE_FORM_ENTRY_PROGRAM=entry.xxxxx`
- `GOOGLE_FORM_ENTRY_LAST_EDUCATION=entry.xxxxx` (opsional)
- `GOOGLE_FORM_ENTRY_BIRTH_DATE=entry.xxxxx` (opsional)
- `GOOGLE_FORM_ENTRY_ADDRESS=entry.xxxxx` (opsional)
- `GOOGLE_FORM_ENTRY_SUPPORTING_DATA=entry.xxxxx` (opsional)
- `GOOGLE_FORM_ENTRY_ACCOUNT_EMAIL=entry.xxxxx` (opsional)
- `GOOGLE_FORM_TIMEOUT_MS=4000` (opsional, timeout request ke Google Form dalam ms)

Catatan:

- Tetap bisa simpan ke database lokal seperti biasa.
- Untuk mendapatkan `entry.xxxxx`, buka Google Form, Inspect field input, lalu ambil atribut `name="entry.xxxxx"`.

## 3) Setup Frontend (Windows PowerShell)

Jalankan di terminal baru:

```powershell
Set-Location "d:\ngodingan\smt 4\uas sisfor\frontend"
Copy-Item ".env.example" ".env" -Force
npm.cmd install
npm.cmd run dev
```

Frontend default berjalan di: `http://localhost:5173`

Opsional frontend env:

- `VITE_WHATSAPP_NUMBER=62812...`
- `VITE_API_TIMEOUT_MS=12000`

### Akses Admin Panel

- URL admin: `http://localhost:5173/admin`
- Login memakai `ADMIN_USERNAME` dan `ADMIN_PASSWORD` dari `backend/.env`.
- Setelah login, admin bisa:
  - melihat daftar pendaftar,
  - ubah status pendaftar (ACC / Pending),
  - hapus data pendaftar,
  - mencari data,
  - refresh data,
  - sinkron realtime ke Google Spreadsheet,
  - buka spreadsheet langsung dari Admin Panel.

### Sinkron Realtime ke Google Spreadsheet (Tanpa Download CSV)

Form pendaftaran tetap tersimpan ke database `registrations`, lalu data disinkronkan realtime ke spreadsheet agar admin bisa melihat tabel live.
Login/register user tersimpan di tabel `users` sehingga bisa dipakai lintas browser/perangkat.

1. Buat Google Spreadsheet baru.
2. Buka `Extensions > Apps Script`.
3. Salin isi file [backend/docs/google-sheet-apps-script.gs](backend/docs/google-sheet-apps-script.gs) ke Apps Script.
4. Klik `Deploy > New deployment > Web app`.
5. Set akses ke `Anyone` (atau sesuai kebijakan Anda), lalu `Deploy`.
6. Copy URL Web App ke `GOOGLE_SHEET_WEBHOOK_URL` di `backend/.env`.
7. Isi `GOOGLE_SHEET_SYNC_ENABLED=true`.
8. Opsional: isi `GOOGLE_SHEET_SECRET` (samakan dengan `SHARED_SECRET` di script).
9. Isi `GOOGLE_SHEET_PUBLIC_URL` dengan URL spreadsheet agar tombol `Buka Spreadsheet` aktif di admin panel.

Variabel `.env` terkait spreadsheet:

- `GOOGLE_SHEET_SYNC_ENABLED=true|false`
- `GOOGLE_SHEET_WEBHOOK_URL=https://script.google.com/macros/s/.../exec`
- `GOOGLE_SHEET_SECRET=...` (opsional)
- `GOOGLE_SHEET_PUBLIC_URL=https://docs.google.com/spreadsheets/d/.../edit`
- `GOOGLE_SHEET_TIMEOUT_MS=4000` (opsional, timeout request ke Apps Script dalam ms)
- `GOOGLE_SHEET_RETRIES=1` (opsional, retry ringan saat koneksi lambat)

Perilaku realtime:

- Otomatis sync saat pendaftaran baru dibuat.
- Otomatis sync saat status diubah (ACC/Pending).
- Otomatis sync saat data dihapus.
- Sinkron berjalan otomatis di background tanpa menahan submit form atau aksi admin.

## Opsi Cepat (Tanpa Ngetik Ulang)

Di root project tersedia skrip:

- `setup-backend.cmd`
- `run-backend.cmd`
- `setup-frontend.cmd`
- `run-frontend.cmd`
- `cleanup-temp.cmd` (bersihkan file tmp/log hasil pengujian)

## Endpoint Backend (Server)

- `GET /api/health` - cek status API
- `POST /api/auth/register` - register user
- `POST /api/auth/login` - login user
- `GET /api/auth/me` - validasi sesi user (user-only, butuh token Bearer)
- `POST /api/registrations` - simpan pendaftaran (user-only, butuh token Bearer)
- `GET /api/registrations` - daftar data pendaftaran (admin-only, butuh token Bearer)
- `PATCH /api/registrations/:id/status` - ubah status pendaftaran (admin-only)
- `DELETE /api/registrations/:id` - hapus pendaftaran (admin-only)
- `POST /api/admin/login` - login admin
- `GET /api/admin/me` - validasi sesi admin (admin-only)
- `GET /api/admin/spreadsheet` - baca status konfigurasi spreadsheet (admin-only)
- `POST /api/admin/spreadsheet/sync` - paksa sinkron data terbaru ke spreadsheet (admin-only)

## Catatan

- Tombol WhatsApp sticky selalu tampil.
- Form pendaftaran:
  - Login/register user memakai backend + database (bukan localStorage akun browser).
  - Menggunakan nama, email, nomor telp, paket, pendidikan terakhir, tanggal lahir, alamat, dan data pendukung (opsional).
  - Simpan ke database melalui API.
  - Status awal pendaftaran: `pending`.
  - Setiap pendaftaran mendapat nomor tiket otomatis (format `PKBM-YYYYMMDD-XXXX`).
  - Admin melihat data dari Admin Panel (`/admin`).
  - Tombol WhatsApp digunakan untuk konsultasi program (opsional).
  - Email yang sama boleh mendaftar berulang (setiap submit tetap tercatat).
