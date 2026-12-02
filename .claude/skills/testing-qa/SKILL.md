---
name: testing-qa
description: Gunakan saat menulis, menjalankan, atau memperbaiki tes (unit, integrasi, end-to-end) di Digivit.
---

# Tes & QA

## Alat
- **Vitest** untuk logika bisnis (pembayaran DP/pelunasan, check-in, kuota, normalisasi nomor, format). Belum dipasang: pasang saat logika bisnis pertama ditulis dan tambahkan `npm test`.
- **Playwright** untuk alur utama: pesan → bayar → verifikasi → pratinjau disetujui → broadcast → scan → laporan. Tambahkan `npm run e2e`.
- Selalu jalankan `npm run lint` dan `npm run typecheck` sebelum menyatakan selesai.

## Data contoh
- Seed untuk acara, tamu, pesanan disimpan terpisah dan berlabel DEMO (`lib/demo/`, kelak `supabase/seed.sql`).
- Jangan memakai data pribadi asli di fixture.

## Integrasi pihak ketiga
- Midtrans: mode sandbox, kunci sandbox lewat env. Uji webhook dengan payload + signature sandbox.
- WhatsApp: lewat `MessagingService` mock di tes; nomor uji resmi penyedia hanya untuk uji manual.

## Kebiasaan
- Saat memperbaiki, jalankan dulu tes yang gagal saja, lalu seluruh suite sebelum selesai.
- Jangan menonaktifkan, melewati, atau melemahkan tes agar hijau. Perbaiki kodenya atau laporkan.
- Tes regresi untuk setiap bug yang diperbaiki.
- QA visual: periksa 320, 375, 390, 768, 1024, 1440px; tidak ada overflow horizontal; target sentuh ≥44px; fokus keyboard terlihat.
