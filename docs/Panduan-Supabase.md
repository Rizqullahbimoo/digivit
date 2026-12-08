# Panduan Menyiapkan Supabase (Tahap 6)

Langkah untuk founder/tim. Tidak perlu memasang apa pun di laptop. Semua lewat browser.
**Kunci rahasia jangan pernah dikirim lewat chat, ditempel di dokumen, atau di-commit ke GitHub.**

## 1. Buat project

1. Daftar/masuk di https://supabase.com (bisa pakai akun GitHub).
2. **New project**:
   - Organization: buat baru, mis. `Digivit`.
   - Name: `digivit`.
   - Database password: buat yang kuat, **simpan di pengelola kata sandi** (tidak dipakai aplikasi, tapi perlu untuk pemulihan).
   - Region: **Southeast Asia (Singapore)** (latensi terendah dari Indonesia). Project Digivit saat ini ada di
     **Sydney (ap-southeast-2)**; diterima founder 2026-12-07. Region tidak bisa diubah setelah project dibuat.
   - Plan: Free dulu. Sebelum acara klien sungguhan, pertimbangkan Pro (backup harian, tanpa jeda tidur project).
3. Tunggu sampai project siap (±2 menit).

## 2. Jalankan migrasi database

Di menu kiri: **SQL Editor → New query**. Jalankan semua file di `supabase/migrations/` **berurutan**, satu per satu
(buka file di GitHub atau di laptop, salin seluruh isinya, tempel, klik **Run**):

1. `supabase/migrations/20261206000001_skema_awal.sql` (tabel)
2. `supabase/migrations/20261206000002_rls.sql` (aturan akses)
3. `supabase/migrations/20261206000003_storage.sql` (tempat file privat)
4. `supabase/migrations/20261207000004_keamanan_fungsi.sql` (fungsi bantu RLS ke skema `private`, `search_path` dikunci)
5. `supabase/migrations/20261207000005_performa.sql` (indeks foreign key, kebijakan RLS lebih hemat)
6. `supabase/migrations/20261207000006_unit_kerja.sql` (relasi dicek saat commit untuk lapisan data, kolom urutan `ord`)

Project Digivit: 0001–0003 dijalankan lewat SQL Editor, 0004–0006 lewat MCP Supabase (2026-12-07).

Setiap file harus berakhir dengan "Success. No rows returned". Bila ada error, berhenti dan kirim pesan errornya (bukan kuncinya).

## 3. Atur login

Menu **Authentication → Sign In / Providers**:
- **Email**: aktif.
- **Allow new users to sign up**: **matikan**. Akun klien dibuat oleh server Digivit saat klien mendaftar di portal,
  dan akun admin dibuat manual. Ini mencegah orang mendaftar langsung ke Supabase.
- **Confirm email**: **matikan** untuk sekarang (belum ada domain email; keputusan founder 2026-12-06).

## 4. Buat akun admin pertama

1. **Authentication → Users → Add user → Create new user**: isi email & kata sandi admin, centang **Auto Confirm User**.
2. **SQL Editor**: buka `supabase/admin-pertama.sql`, ganti email & nama di baris bertanda `GANTI`, lalu **Run**.
   Muncul pesan "Admin ... terhubung ke vendor ...".

Admin berikutnya: ulangi langkah 4 dengan email lain (vendor yang sama dipakai otomatis).

## 5. Isi kunci di laptop (`.env.local`)

Menu **Project Settings → API Keys** (atau **Data API**):

| Di Supabase | Isi ke `.env.local` |
|---|---|
| Project URL | `NEXT_PUBLIC_SUPABASE_URL=` |
| Publishable key (`sb_publishable_…`), atau `anon` `public` | `NEXT_PUBLIC_SUPABASE_ANON_KEY=` |
| Secret key (`sb_secret_…`), atau `service_role` | `SUPABASE_SERVICE_ROLE_KEY=` |

Tambahan (Tahap 6, data pesanan & acara): koneksi database langsung.

| Di Supabase | Isi ke `.env.local` |
|---|---|
| Tombol **Connect** (atas dashboard) → **Transaction pooler** → URI (port **6543**), ganti `[YOUR-PASSWORD]` dengan database password project | `DATABASE_URL=` |

Cek koneksinya: `node --env-file=.env.local scripts/cek-database.mjs` (tidak menampilkan kunci). Biarkan `DATA_STORE` kosong/`demo` sampai tim menyatakan semua bagian siap.

Caranya: salin `.env.example` menjadi `.env.local` di folder proyek, isi tiga baris di atas, simpan.
`.env.local` sudah diabaikan Git, jadi tidak ikut ke GitHub.

- **Secret/service role key** memberi akses penuh ke database. Hanya dipakai di server Digivit; jangan dibagikan.
- Setiap anggota tim yang menjalankan aplikasi dengan data sungguhan butuh `.env.local` sendiri. Bagikan lewat pengelola
  kata sandi, bukan chat/email biasa.

Setelah ini selesai, kabari Claude/tim: "Supabase siap". Lapisan data DEMO lalu diganti ke Supabase.

## 5b. Login klien: Google & email atur ulang kata sandi

Berlaku saat `DATA_STORE=supabase` (keputusan founder 2026-12-08). Sesi klien memakai cookie sendiri
(`sb-dgv-klien`, path `/klien`), terpisah dari sesi admin.

**Masuk dengan Google**
1. Google Cloud Console → APIs & Services → Credentials → *Create OAuth client ID* (Web application).
   - *Authorized JavaScript origins*: alamat aplikasi (mis. `https://domain-anda.id`, dan `http://localhost:3000` untuk uji).
   - *Authorized redirect URIs*: `https://iikhjonxptfzcwoedelj.supabase.co/auth/v1/callback`.
   - OAuth consent screen: nama aplikasi "Digivit", email dukungan, logo (opsional).
2. Dashboard Supabase → Authentication → Sign In / Providers → **Google**: aktifkan, isi Client ID + Client Secret.
3. Dashboard Supabase → Authentication → URL Configuration:
   - *Site URL*: alamat aplikasi.
   - *Redirect URLs*: tambahkan `https://domain-anda.id/klien/auth/google` dan `http://localhost:3000/klien/auth/google`.
4. `.env.local` / Vercel: `CLIENT_GOOGLE_LOGIN=on` (tombol baru tampil setelah ini).

Akun Google dengan email yang sama dengan klien buatan admin otomatis tertaut ke klien itu; akun
baru diminta melengkapi No. HP di Profil. Email akun admin ditolak di portal klien.

**Email atur ulang kata sandi (Resend)**
1. resend.com → tambah & verifikasi domain (DNS), buat API key.
2. `.env.local` / Vercel: `RESEND_API_KEY=...` dan `EMAIL_FROM="Digivit <noreply@domain-anda.id>"`.
3. Tanpa kunci ini, link atur ulang hanya tercatat di log server (`[email DEMO, belum terkirim]`); tim meneruskannya manual.
4. Masa berlaku link = Authentication → Email → *Email OTP Expiration* (bawaan 1 jam; teks di aplikasi menyebut 1 jam).

## 6. Uji aturan akses tanpa Supabase

Migrasi dan RLS sudah diuji otomatis di Postgres lokal (PGlite) lewat `npm test`
(`supabase/tests/rls.test.ts`): admin vendor lain, klien lain, dan publik tidak bisa melihat data yang bukan haknya,
hasil buku tamu terkunci sampai lunas, satu check-in valid per tamu, semua bucket privat.

## Catatan teknis untuk developer

- Perubahan skema: **selalu file migrasi baru** di `supabase/migrations/` (nama `YYYYMMDDHHMMSS_nama.sql`), jangan mengedit
  file yang sudah dijalankan. Tambah tes di `supabase/tests/rls.test.ts` untuk setiap kebijakan baru.
- Fungsi `security definer` **jangan** di skema `public` (terbuka lewat `/rest/v1/rpc`): taruh di skema `private`,
  pakai `set search_path = ''` dan nama lengkap (`public.tabel`, `auth.uid()`). Dicek otomatis oleh tes RLS.
- Di kebijakan RLS tulis `(select auth.uid())`, bukan `auth.uid()`, agar dihitung sekali per query.
- Lapisan data (Tahap 6 bagian 2b) memakai **unit kerja** (`lib/data/unit.ts`): satu permintaan = satu transaksi
  repeatable read; data dimuat, logika bisnis yang sama dengan DEMO dijalankan, hanya baris yang berubah ditulis balik.
  Konflik dengan permintaan lain → transaksi diulang otomatis (maks. 3). Tabel baru: tambahkan ke `lib/data/tables.ts`
  dan kolom `ord bigint generated always as identity`. Saat data bertambah besar, muatan per permintaan perlu dibatasi
  per acara/klien (sekarang memuat semua data vendor).
- Setelah menerapkan migrasi ke project, cek **Advisors** (Security & Performance) di dashboard Supabase.
  Yang sengaja dibiarkan: `processed_notifications` tanpa kebijakan (hanya server), beberapa kebijakan SELECT
  admin + klien di tabel yang sama (aturan lebih jelas), dan indeks "belum dipakai" selama data masih kosong.
- Akses data:
  - Admin & klien login lewat Supabase Auth; query memakai sesi pengguna sehingga RLS berlaku.
  - Usher (token + PIN), tamu (`/g`, `/i`), link klien (`/c`), walk-in, dan webhook Midtrans memakai service role
    **hanya di server**, setelah memeriksa token/PIN/tanda tangan.
  - File (foto, bukti bayar, musik) di bucket privat; diakses server lalu dialirkan atau dibuat signed URL berumur pendek.
- Status pembayaran hanya diubah server (webhook bertanda tangan valid atau verifikasi admin); klien tidak punya izin tulis.
