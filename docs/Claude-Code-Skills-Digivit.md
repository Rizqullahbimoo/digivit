# Skill Claude Code untuk Membangun Digivit

Pendamping [PRD Digivit](PRD-Buku-Tamu-Digital.md). Dokumen ini berisi apa saja yang perlu disiapkan supaya Claude Code bisa membantu Rizqullah Bimo membangun Digivit dengan konsisten dan aman.

| Item | Keterangan |
|---|---|
| Versi | 0.1 (draf) |
| Tanggal | 2 Desember 2026 |
| Stack acuan | Next.js (App Router) + TypeScript, Supabase, Vercel, Midtrans, WhatsApp Cloud API, Resend |

---

## 1. Cara Kerjanya Singkat

Claude Code membaca dua jenis panduan dari repository:

| Jenis | Lokasi | Kapan dibaca | Isinya |
|---|---|---|---|
| **CLAUDE.md** | Akar repo (`/CLAUDE.md`) | **Selalu**, di setiap sesi | Konteks proyek, stack, perintah, konvensi, aturan yang tidak boleh dilanggar. Dibuat ringkas. |
| **Skill** | `.claude/skills/<nama-skill>/SKILL.md` | **Hanya saat relevan** dengan tugas (dipilih berdasarkan `description`) | Langkah kerja dan aturan detail untuk satu topik, mis. integrasi Midtrans. Boleh disertai file contoh/skrip di folder yang sama. |

Prinsip pembagiannya: aturan yang berlaku untuk **semua** pekerjaan masuk CLAUDE.md, sedangkan pengetahuan yang **hanya** dibutuhkan untuk satu fitur masuk skill. Cara ini membuat konteks tetap ringan.

Struktur folder yang disarankan:

```
digivit/
├── CLAUDE.md
├── docs/
│   └── PRD.md                      ← salinan PRD Digivit
└── .claude/
    └── skills/
        ├── supabase-db-rls/SKILL.md
        ├── nextjs-conventions/SKILL.md
        ├── midtrans-payment/SKILL.md
        ├── invoice-pdf/SKILL.md
        ├── whatsapp-broadcast/SKILL.md
        ├── qr-checkin-offline/SKILL.md
        ├── guest-import-export/SKILL.md
        ├── invitation-templates/SKILL.md
        ├── testing-qa/SKILL.md
        └── security-privacy-check/SKILL.md
```

## 2. Daftar Skill yang Disarankan

| # | Skill | Tujuan | Dipakai di tahap | Prioritas |
|---|---|---|---|---|
| 1 | `supabase-db-rls` | Membuat tabel, migrasi, dan kebijakan RLS dengan benar | 1, 2 | Wajib sejak awal |
| 2 | `nextjs-conventions` | Pola kode Next.js yang konsisten (server action, route handler, validasi) | 1, 2 | Wajib sejak awal |
| 3 | `qr-checkin-offline` | Kode unik, QR, halaman scan, mode offline, sinkronisasi | 1 | Wajib tahap 1 |
| 4 | `guest-import-export` | Impor Excel tamu, ekspor Excel/PDF laporan | 1 | Wajib tahap 1 |
| 5 | `testing-qa` | Cara menulis dan menjalankan tes | 1, 2 | Wajib sejak awal |
| 6 | `security-privacy-check` | Daftar periksa keamanan & UU PDP sebelum merge | 1, 2 | Wajib sejak awal |
| 7 | `midtrans-payment` | Transaksi DP/pelunasan, webhook, status pembayaran | 2 | Wajib tahap 2 |
| 8 | `invoice-pdf` | Nomor invoice, PDF invoice DP & pelunasan | 2 | Wajib tahap 2 |
| 9 | `whatsapp-broadcast` | Kirim undangan otomatis via WhatsApp Cloud API + email cadangan | 2 | Wajib tahap 2 |
| 10 | `invitation-templates` | Menambah/mengubah template undangan tetap | 2 | Wajib tahap 2 |

Selain skill buatan sendiri, Claude Code punya perintah bawaan yang berguna:

| Perintah bawaan | Kegunaan untuk Digivit |
|---|---|
| `/init` | Membuat CLAUDE.md awal dari isi repo (lalu disesuaikan dengan draf di bagian 3) |
| `/code-review` | Memeriksa bug di perubahan sebelum merge |
| `/security-review` | Memeriksa celah keamanan di perubahan, penting untuk pembayaran dan data tamu |

## 3. Draf CLAUDE.md

Salin ke akar repo, lalu sesuaikan perintah dan path setelah proyek dibuat.

````markdown
# Digivit

Platform buku tamu digital + undangan online (pengganti buku tamu dan undangan kertas).
Dijalankan hanya oleh tim Digivit. Spesifikasi lengkap: docs/PRD.md (baca bagian terkait sebelum membuat fitur).

## Stack
- Next.js (App Router) + TypeScript (strict), Tailwind CSS, shadcn/ui
- Supabase: Postgres, Auth, Storage (bucket privat), Realtime. Region Sydney (ap-southeast-2), diterima founder 2026-12-07.
- Vercel (hosting), Midtrans (pembayaran), WhatsApp Cloud API (broadcast), Resend (email)
- Zod untuk validasi, nanoid untuk kode, @react-pdf/renderer untuk PDF, SheetJS/ExcelJS untuk Excel

## Perintah
- `npm run dev` | `npm run build` | `npm run lint` | `npm run typecheck`
- `npm test` (Vitest) | `npm run e2e` (Playwright)
- `npx supabase migration new <nama>` | `npx supabase db reset` (lokal)

## Struktur
- `app/(admin)/admin/...` panel admin, `app/(klien)/klien/...` portal klien
- `app/u/...` usher, `app/g/[kode]` halaman QR tamu, `app/i/[slug]` undangan, `app/w/[token]` walk-in
- `app/api/webhooks/{midtrans,whatsapp}` webhook
- `lib/` logika bisnis, `supabase/migrations/` skema, `templates/undangan/` template undangan

## Aturan yang tidak boleh dilanggar
- Semua tabel punya RLS aktif. Jangan pernah memakai service role key di kode klien/browser.
- Kode QR tamu = string acak (nanoid, ≥10 karakter, alfabet tanpa karakter ambigu). Jangan menaruh nama/HP di QR.
- Check-in: satu check-in `valid` per tamu (unique partial index). Waktu check-in dari server, kecuali mode offline.
- Pembayaran: status hanya berubah dari webhook Midtrans yang tanda tangannya valid, atau dari verifikasi admin (QRIS statis). Jangan percaya status dari browser.
- DP = 50% harga paket. Pelunasan jatuh tempo H-1, batas akhir H+1. Hasil buku tamu dikunci untuk klien sampai lunas.
- Broadcast hanya untuk pesanan berstatus "Siap disebar" (pratinjau sudah disetujui klien, DP terverifikasi).
- Foto tamu & bukti bayar di bucket privat, diakses lewat signed URL berumur pendek.
- Simpan waktu dalam UTC, tampilkan sesuai zona waktu acara (WIB/WITA/WIT).
- Teks UI dalam Bahasa Indonesia.

## Cara kerja
- Kerjakan per fitur kecil, sertakan tes untuk logika bisnis (pembayaran, check-in, kuota).
- Jalankan lint, typecheck, dan tes terkait sebelum menyatakan selesai.
- Jangan menyimpan rahasia di repo; semua kunci lewat environment variable (lihat .env.example).
````

## 4. Isi Tiap Skill

Setiap `SKILL.md` diawali frontmatter `name` dan `description`. **Description menentukan kapan Claude Code memakai skill itu**, jadi tulis dengan jelas kapan skill tersebut berlaku. Di bawah ini kerangka isi yang disarankan untuk tiap skill.

### 4.1 `supabase-db-rls`

```markdown
---
name: supabase-db-rls
description: Gunakan saat membuat atau mengubah tabel, migrasi, kebijakan RLS, fungsi SQL, atau query Supabase di Digivit.
---
```
Isi yang disarankan:
- Daftar entitas dan relasinya (salin dari PRD bagian Model Data).
- Aturan: setiap perubahan skema lewat file migrasi baru, tidak mengedit migrasi lama.
- Pola RLS per peran: admin (berdasarkan `vendor_id`), klien (berdasarkan `client_id`, hanya pesanannya), usher (akses lewat fungsi server yang memeriksa token + PIN, bukan akses tabel langsung), publik (hanya lewat RPC/route server).
- Contoh kebijakan RLS yang benar dan contoh yang salah.
- Cara menguji RLS: query sebagai peran berbeda, pastikan data acara lain tidak terlihat.
- Index penting: `guests(event_id, code)`, unique partial index check-in valid.

### 4.2 `nextjs-conventions`

```markdown
---
name: nextjs-conventions
description: Gunakan saat membuat halaman, komponen, server action, atau route handler Next.js di Digivit.
---
```
Isi yang disarankan:
- Kapan memakai Server Component, Client Component, server action, dan route handler.
- Pola validasi: skema Zod dipakai bersama di form dan server.
- Pola autentikasi per area (admin, klien, usher, publik) dan middleware.
- Penanganan error dan pesan ramah dalam Bahasa Indonesia.
- Konvensi penamaan file, komponen UI (shadcn/ui), dan tata letak mobile-first.

### 4.3 `qr-checkin-offline`

```markdown
---
name: qr-checkin-offline
description: Gunakan saat mengerjakan kode unik tamu, pembuatan QR, halaman scan usher, form walk-in, mode offline (PWA/IndexedDB), atau sinkronisasi check-in.
---
```
Isi yang disarankan:
- Format kode tamu dan cara regenerate.
- Alur validasi scan: hijau (berhasil), kuning (sudah check-in), merah (tidak dikenal/acara lain).
- Desain mode offline: data yang di-cache (minimal), antrean lokal, ID check-in dibuat di perangkat (idempoten), aturan konflik (jam paling awal sah).
- Pustaka scanner yang dipakai dan cara menangani izin kamera ditolak.
- Skenario uji: scan ganda, dua perangkat offline, sinkron ulang, QR acara lain.

### 4.4 `guest-import-export`

```markdown
---
name: guest-import-export
description: Gunakan saat mengerjakan impor daftar tamu dari Excel/CSV, validasi data tamu, atau ekspor laporan kehadiran ke Excel/PDF.
---
```
Isi yang disarankan:
- Format template Excel (kolom wajib/opsional) dan contoh file.
- Aturan validasi: nama wajib, normalisasi nomor ke `62…`, deteksi duplikat, cek kuota paket.
- Alur pratinjau sebelum simpan.
- Struktur laporan PDF (kop acara, ringkasan, tabel) dan kolom Excel.
- Aturan penahanan: ekspor untuk klien dikunci bila pesanan belum lunas.

### 4.5 `testing-qa`

```markdown
---
name: testing-qa
description: Gunakan saat menulis, menjalankan, atau memperbaiki tes (unit, integrasi, end-to-end) di Digivit.
---
```
Isi yang disarankan:
- Vitest untuk logika bisnis, Playwright untuk alur utama (pesan → bayar → verifikasi → broadcast → scan → laporan).
- Data contoh (seed) untuk acara, tamu, pesanan.
- Cara memakai Midtrans sandbox dan nomor uji WhatsApp.
- Kebiasaan: jalankan hanya tes yang gagal saat memperbaiki; jangan menonaktifkan tes untuk membuat hijau.

### 4.6 `security-privacy-check`

```markdown
---
name: security-privacy-check
description: Gunakan sebelum menyelesaikan fitur yang menyentuh data tamu, foto, pembayaran, webhook, atau akses publik.
---
```
Isi yang disarankan (daftar periksa):
- RLS aktif dan teruji; tidak ada service key di klien.
- Endpoint publik dibatasi laju (rate limit) dan divalidasi.
- Webhook memverifikasi tanda tangan.
- Data pribadi: persetujuan tamu, masking nomor di tampilan klien, foto di bucket privat, retensi data.
- Tidak ada data pribadi di log.

### 4.7 `midtrans-payment`

```markdown
---
name: midtrans-payment
description: Gunakan saat mengerjakan pembayaran DP/pelunasan, integrasi Midtrans (Snap/Core API), webhook notifikasi, verifikasi QRIS statis, atau status pembayaran pesanan.
---
```
Isi yang disarankan:
- Aturan bisnis: DP 50% harga paket; pelunasan jatuh tempo H-1, batas akhir H+1; DP hangus bila klien batal; hasil ditahan bila belum lunas.
- Pembuatan transaksi: `order_id` unik per tagihan (mis. nomor pesanan + jenis), nominal dari server, bukan dari browser.
- Webhook: verifikasi `signature_key` (SHA512 dari `order_id + status_code + gross_amount + server key`), lalu cek ulang status ke API Midtrans; proses idempoten.
- Pemetaan status Midtrans (`settlement`, `capture`, `pending`, `expire`, `cancel`, `deny`) ke status pembayaran Digivit.
- Alur QRIS statis: unggah bukti → antrean verifikasi admin.
- Sandbox vs production, variabel environment yang dibutuhkan.

### 4.8 `invoice-pdf`

```markdown
---
name: invoice-pdf
description: Gunakan saat membuat atau mengubah invoice DP/pelunasan, penomoran invoice, atau PDF invoice.
---
```
Isi yang disarankan:
- Format nomor invoice berurutan dan cara mencegah nomor ganda (sequence di database).
- Isi invoice: identitas Digivit & klien, nomor pesanan, rincian paket/add-on, jenis (DP/pelunasan), jumlah, jatuh tempo, status.
- Pembuatan PDF dengan @react-pdf/renderer, penyimpanan di bucket privat, pengiriman via email.
- Invoice tidak boleh diubah setelah terbit; koreksi lewat invoice baru/void.

### 4.9 `whatsapp-broadcast`

```markdown
---
name: whatsapp-broadcast
description: Gunakan saat mengerjakan pengiriman undangan atau pengingat ke tamu via WhatsApp Cloud API atau email, template pesan, antrean kirim, atau webhook status pesan.
---
```
Isi yang disarankan:
- Prasyarat: akun Meta Business terverifikasi, nomor khusus, template pesan yang sudah disetujui (nama template dan variabelnya).
- Pengiriman lewat antrean (job queue) dengan pembatasan laju; jangan kirim massal dalam satu request.
- Webhook Meta: verifikasi `hub.verify_token` saat pendaftaran dan header `X-Hub-Signature-256` untuk setiap notifikasi; perbarui status per tamu (terkirim, diterima, dibaca, gagal).
- Syarat kirim: pesanan "Siap disebar", nomor tervalidasi.
- Cadangan email (Resend) untuk tamu tanpa WhatsApp atau yang gagal.
- Pencatatan biaya pesan per acara.

### 4.10 `invitation-templates`

```markdown
---
name: invitation-templates
description: Gunakan saat menambah atau mengubah template undangan online, halaman undangan tamu, atau pratinjau undangan.
---
```
Isi yang disarankan:
- Struktur folder template dan skema field yang bisa diisi klien (teks, jadwal, lokasi, foto).
- Aturan: hanya template tetap; klien mengganti isi, bukan desain.
- Personalisasi nama tamu dan QR yang langsung tampil di link pribadi.
- Meta tag Open Graph untuk pratinjau link di WhatsApp.
- Target performa (gambar terkompresi, tampil cepat di 4G) dan kontras warna.

## 5. Urutan Menyiapkan

| Kapan | Siapkan |
|---|---|
| Sebelum menulis kode | CLAUDE.md, `docs/PRD.md`, `nextjs-conventions`, `supabase-db-rls`, `testing-qa`, `security-privacy-check` |
| Tahap 1 (check-in) | `qr-checkin-offline`, `guest-import-export` |
| Tahap 2 (pemesanan & undangan) | `midtrans-payment`, `invoice-pdf`, `whatsapp-broadcast`, `invitation-templates` |

Skill sebaiknya diperbarui setiap kali ada keputusan baru di PRD atau kesalahan yang berulang, supaya Claude Code tidak mengulang kesalahan yang sama.
