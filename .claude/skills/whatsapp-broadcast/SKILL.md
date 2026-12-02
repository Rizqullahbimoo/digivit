---
name: whatsapp-broadcast
description: Gunakan saat mengerjakan pengiriman undangan atau pengingat ke tamu via WhatsApp Cloud API atau email, template pesan, antrean kirim, atau webhook status pesan.
---

# Broadcast undangan

Acuan: `docs/PRD.md` 4.7 dan M14. **Penyedia WhatsApp belum diputuskan founder.**

## Abstraksi wajib
- Semua pengiriman lewat satu interface `MessagingService` (mis. `sendTemplate(recipient, template, variables)`, `parseStatusWebhook(req)`).
- Implementasi awal: `MockMessagingService` (tidak mengirim apa pun, status disimulasikan & diberi label DEMO). Implementasi Meta Cloud API/BSP ditambahkan belakangan tanpa mengubah UI atau logika lain.

## Prasyarat produksi
- Akun Meta Business terverifikasi, nomor khusus, template pesan yang disetujui (catat nama template + variabelnya di sini).

## Aturan kirim
- Hanya untuk pesanan berstatus **Siap disebar** (pratinjau disetujui klien, DP terverifikasi). Periksa di server.
- Admin memicu atau menjadwalkan; sistem mengirim. Klien tidak bisa memicu broadcast.
- Lewat antrean (job queue) dengan pembatasan laju; jangan mengirim massal dalam satu request.
- Setiap pesan memuat link pribadi tamu (`/i/[slug]?…` atau `/g/[kode]`), nomor tervalidasi `62…`.
- Konfirmasi modal sebelum mengirim.

## Status
- Per penerima: `queued → sent → delivered → read`, atau `failed` (+ alasan). Hanya dari webhook penyedia. Jangan menampilkan "terkirim" sebelum ada konfirmasi.
- Webhook Meta: verifikasi `hub.verify_token` saat pendaftaran dan `X-Hub-Signature-256` di setiap notifikasi; idempoten.
- Retry untuk yang gagal; catat biaya pesan per acara bila tersedia.

## Cadangan email
- Resend untuk tamu tanpa WhatsApp atau yang gagal dikirimi (usulan PRD).
