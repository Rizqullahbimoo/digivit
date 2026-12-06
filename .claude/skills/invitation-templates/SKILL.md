---
name: invitation-templates
description: Gunakan saat menambah atau mengubah template undangan online, halaman undangan tamu, atau pratinjau undangan.
---

# Template undangan

Acuan bisnis: `docs/PRD.md` 4.5, M8, M9. Acuan visual: `docs/Prompt-Desain-Digivit.md` bagian 9 (lima template) dan 11 (terima kasih).

## Aturan
- Template **tetap**. Klien hanya mengganti isi (teks, nama, jadwal, lokasi, foto) dan pilihan warna yang disediakan template. Tidak ada desain kustom per klien, tidak ada editor bebas/drag-and-drop.
- Lima template harus berbeda art direction-nya, bukan hanya warna: Elegant Classic, Modern Minimalist, Floral/Rustic, Formal Corporate, Adat/Nusantara.
- Semua template memakai struktur data yang sama (cover, personalisasi nama tamu, intro, detail acara, countdown, lokasi+maps, galeri, RSVP, info tambahan, QR pribadi, footer, halaman terima kasih). Corporate mengganti bagian pasangan/akad/resepsi dengan agenda.

## Struktur
- `templates/undangan/<id-template>/` berisi komponen template + `schema.ts` (field yang bisa diisi, Zod) + `palettes.ts` (pilihan warna yang diizinkan).
- `id-template` cocok dengan `invitation_templates.id` (mis. `wedding-classic`).
- Font: Plus Jakarta Sans, Playfair Display, Cormorant Garamond (khusus template tertentu), dimuat hanya di route undangan.

## Personalisasi & QR
- Nama tamu dan QR pribadi tampil langsung di link pribadi. QR dari `guests.code` (lihat skill `qr-checkin-offline`). QR dummy hanya untuk demo dan diberi label.
- Tombol simpan gambar QR dan layar QR penuh.

## Performa & aksesibilitas
- Meta tag Open Graph per undangan untuk pratinjau link di WhatsApp.
- Gambar terkompresi (WebP/AVIF), galeri lazy-load, tampil cepat di 4G.
- Musik (keputusan founder 2026-12-06): mengikuti permintaan klien; satu file per acara diunggah admin; diputar otomatis dan berulang saat tamu membuka undangan (mulai pada sentuhan pertama bila browser memblokir), tombol jeda selalu ada, pratinjau tidak memutar sendiri.
- Kontras teks memenuhi WCAG AA pada setiap pilihan warna; `prefers-reduced-motion` dihormati; animasi pembuka ≤500ms.
- Uji di 360, 375, 390, 414px.
