---
name: nextjs-conventions
description: Gunakan saat membuat halaman, komponen, server action, atau route handler Next.js di Digivit.
---

# Konvensi Next.js Digivit

Versi Next.js di repo ini (16.x) bisa berbeda dari ingatanmu. Baca panduan di `node_modules/next/dist/docs/` untuk API yang dipakai (lihat `AGENTS.md`).

## Kapan memakai apa
- **Server Component** (default): ambil data, render halaman. Tidak ada state/efek.
- **Client Component** (`"use client"`): hanya untuk interaksi (form, dialog, scanner, toast). Jaga sekecil mungkin, taruh di daun pohon komponen.
- **Server Action**: mutasi dari form milik aplikasi sendiri (simpan tamu, setujui pratinjau).
- **Route Handler** (`app/api/...`): webhook (Midtrans, WhatsApp), endpoint yang dipanggil pihak luar atau perangkat usher (sinkronisasi offline).

## Validasi
- Satu skema Zod per input, dipakai bersama di form (klien) dan server. Server **selalu** memvalidasi ulang.
- Nominal, status, dan hak akses ditentukan server, tidak pernah dari nilai yang dikirim browser.

## Autentikasi per area
- `/admin` → sesi Supabase Auth + baris `admin_users`.
- `/klien` → sesi klien; hanya pesanan miliknya.
- `/u` (usher) → link + PIN per acara, sesi pendek, tanpa akses finansial.
- Publik (`/i/[slug]`, `/g/[kode]`, `/w/[token]`) → token acak, data minimum, rate limit.
- Pemeriksaan akses dilakukan di server (layout/route/middleware), bukan hanya menyembunyikan tombol.

## Error & pesan
- Pesan error ramah dalam Bahasa Indonesia, spesifik ("Nomor WhatsApp belum valid. Gunakan format 08… atau 62…."), bukan kode teknis.
- Setiap halaman data punya state loading, kosong, error (dengan tombol coba lagi), offline, dan izin ditolak. Pakai `components/ui/state.tsx` dan `empty-state.tsx`.

## Penamaan & UI
- File kebab-case (`order-table.tsx`), komponen PascalCase, hook `useXxx`.
- Komponen dasar di `components/ui` (gaya shadcn/ui, di atas `radix-ui`). Gunakan yang ada sebelum membuat baru; jangan menduplikasi.
- Warna/radius/shadow hanya lewat token (`app/globals.css`), tidak menulis hex di komponen.
- Mobile-first: rancang 375px dulu, lalu `md:`/`lg:`. Tabel desktop menjadi list card di mobile (`DataTable` sudah melakukannya).
- Target sentuh ≥44px, fokus terlihat, ikon tanpa teks wajib `aria-label`.
- Teks UI Bahasa Indonesia; format `Rp1.500.000`, `2 Desember 2026`, `19.00 WIB` (lihat `lib/format.ts`).
