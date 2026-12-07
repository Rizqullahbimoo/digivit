# Digivit

Platform **buku tamu digital + undangan online** (pengganti buku tamu dan undangan kertas), dijalankan oleh tim Digivit.
Admin mengelola pesanan & acara, klien memesan dan memantau lewat portal, tamu menerima undangan pribadi berisi QR,
dan usher memindai QR di hari acara (bisa offline).

> **Status:** Tahap 1–5 selesai dengan **data DEMO di memori server** (belum ada database).
> Tahap 6 menyambungkan Supabase, Midtrans, WhatsApp, dan deploy. Data DEMO kembali ke awal setiap server dijalankan ulang.

## Mulai cepat

Butuh Node.js 22 (atau 20 LTS ke atas) dan npm.

```bash
git clone https://github.com/Rizqullahbimoo/digivit.git
cd digivit
npm install
npm run dev
```

Buka http://localhost:3000. Tidak perlu `.env.local` untuk mode DEMO. Untuk integrasi nanti, salin `.env.example`
ke `.env.local` dan isi nilainya (**jangan pernah commit `.env.local`**).

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run lint` | ESLint |
| `npm run typecheck` | Membuat tipe route lalu TypeScript (`tsc --noEmit`) |
| `npm test` | Tes Vitest (logika bisnis & alur data DEMO) |
| `npm run build` | Build produksi. Bila kehabisan memori: `NODE_OPTIONS=--max-old-space-size=6144 npm run build` |

Jalankan lint, typecheck, dan tes sebelum menyatakan pekerjaan selesai.

## Mencoba aplikasi (akun DEMO)

| Bagian | Alamat | Masuk |
|---|---|---|
| Panel admin | `/admin` | Tanpa login (stub DEMO di `lib/auth.ts`) |
| Portal klien | `/klien/masuk` | `klien2@contoh.id` / `Demo12345` (semua akun klien contoh memakai sandi ini) |
| Aplikasi usher | `/u/demo-usher-hari-h` | PIN `000000` |
| Walk-in mandiri | `/w/demo-walkin-hari-h` (tambah `?kiosk=1` untuk mode kios) | Tanpa login |
| Katalog paket | `/paket` | Publik |
| Contoh template | `/contoh/<template>?palet=<id>` (Adat: `&budaya=jawa\|sunda\|minang\|aceh\|lampung\|batak`) | Publik |
| Design system | `/design-system` | Publik |

Link undangan tamu (`/g/<kode>`) dibuat acak setiap server berjalan. Ambil kodenya dari tab **Tamu** sebuah acara di
panel admin, atau dari ekspor CSV `/api/admin/acara/<id>/ekspor?format=csv`.

## Teknologi

Next.js 16 (App Router, `cacheComponents`) · TypeScript strict · Tailwind CSS v4 · komponen gaya shadcn/ui di atas Radix ·
Zod 4 · ExcelJS · @react-pdf/renderer · qrcode · nanoid · jsqr · Vitest.
Rencana: Supabase (Postgres + Auth + Storage privat + Realtime), Vercel, Midtrans, WhatsApp Cloud API, Resend, Playwright.

> Next.js versi ini punya perubahan besar dibanding versi lama. Baca panduan di `node_modules/next/dist/docs/` sebelum menulis kode
> (lihat `AGENTS.md`). Setelah menambah route, jalankan `npm run typecheck` (sudah termasuk `next typegen`).

## Peta folder

| Folder | Isi |
|---|---|
| `app/(admin)/admin/` | Panel admin (pesanan, acara, tamu, pembayaran, antrian kirim, template, laporan) |
| `app/klien/` | Portal klien (masuk/daftar, pesanan, bayar, pratinjau, tamu, kehadiran, kirim) |
| `app/u/`, `app/w/` | Aplikasi usher (scan, offline) dan form walk-in mandiri |
| `app/g/`, `app/i/`, `app/c/` | Undangan pribadi tamu, undangan umum, link pantau kehadiran |
| `app/api/` | Route handler (QR, impor/ekspor, musik, webhook Midtrans) |
| `components/ui/` | Komponen dasar (pakai ini dulu sebelum membuat komponen baru) |
| `components/{admin,client,usher,walkin,guest,invitation,send}/` | Komponen per bagian |
| `templates/undangan/` | 5 template undangan tetap + palet, varian budaya Adat, bagian bersama di `_shared/` |
| `lib/domain/` | Logika bisnis murni + tes (`*.test.ts`) |
| `lib/data/` | Lapisan data DEMO di memori. **Diganti Supabase di Tahap 6**, dengan tanda tangan fungsi tetap |
| `lib/actions/` | Server action (validasi Zod) |
| `lib/status.ts` | Sumber tunggal semua status pesanan |
| `config/` | Data DEMO yang mudah diganti (paket, teks WhatsApp, musik contoh) |
| `supabase/` | Migrasi database (skema, RLS, bucket privat), tes RLS, skrip admin pertama. Setup: `docs/Panduan-Supabase.md` |
| `docs/` | PRD, prompt desain, keputusan founder, perbaikan tertunda, screenshot per tahap |

## Dokumen wajib baca

1. [`CLAUDE.md`](CLAUDE.md): ringkasan proyek, struktur, dan **aturan yang tidak boleh dilanggar**.
2. [`docs/PRD.md`](docs/PRD.md): spesifikasi bisnis, data, dan status.
3. [`docs/Prompt-Desain-Digivit.md`](docs/Prompt-Desain-Digivit.md): acuan semua tampilan.
4. [`docs/Keputusan-Founder.md`](docs/Keputusan-Founder.md): keputusan founder yang belum/berbeda dari PRD.
5. [`docs/Perbaikan-Tertunda.md`](docs/Perbaikan-Tertunda.md): perbaikan yang disetujui untuk nanti.
6. [`docs/Claude-Code-Skills-Digivit.md`](docs/Claude-Code-Skills-Digivit.md) dan `.claude/skills/`: panduan per area.

Prioritas bila dokumen bertentangan: bisnis/data/status → PRD (diperbarui oleh Keputusan Founder); tampilan → prompt desain;
konflik lain → tanyakan founder.

## Aturan penting (ringkas)

- Teks UI dalam Bahasa Indonesia. Kontras WCAG AA, target sentuh minimal 44 px. Jangan menulis warna hex di komponen; pakai token.
- Kode QR tamu = string acak, tanpa nama/HP. Satu check-in valid per tamu.
- Status pembayaran hanya berubah dari webhook Midtrans bertanda tangan valid atau verifikasi admin. Jangan percaya browser.
- Template undangan tetap: klien hanya mengganti isi dan pilihan warna. Tidak ada editor bebas.
- WhatsApp semi-manual: sistem hanya membentuk link chat dan mencatat konfirmasi manusia. Tanpa otomasi klik atau gateway tidak resmi.
- Data DEMO selalu berlabel `DEMO`. Tidak ada rahasia di repo.
- Jangan membuat keputusan bisnis baru: tanyakan founder.

## Branch

- `main`: kode terbaru (sama dengan Tahap 5).
- `tahap-1-design-system` … `tahap-5-template-undangan`: hasil tiap tahap, untuk riwayat.
- Kerjakan fitur di branch baru dari `main`, lalu buat pull request.
