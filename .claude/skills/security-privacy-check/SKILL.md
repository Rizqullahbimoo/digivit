---
name: security-privacy-check
description: Gunakan sebelum menyelesaikan fitur yang menyentuh data tamu, foto, pembayaran, webhook, atau akses publik.
---

# Daftar periksa keamanan & privasi (UU PDP)

Acuan: `docs/PRD.md` 9.1 dan 9.2. Centang semua sebelum menyatakan fitur selesai.

- [ ] RLS aktif di tabel yang disentuh dan ada tes yang membuktikan data acara/vendor lain tidak terlihat.
- [ ] Tidak ada service role key atau rahasia lain di kode klien/browser maupun di repo (gunakan env, perbarui `.env.example`).
- [ ] Endpoint publik (undangan, QR tamu, walk-in, RSVP, sinkron usher) divalidasi (Zod) dan dibatasi laju.
- [ ] Webhook memverifikasi tanda tangan (Midtrans `signature_key`, Meta `X-Hub-Signature-256`) dan diproses idempoten.
- [ ] Status pembayaran tidak bisa diubah dari browser; perubahan manual admin tercatat di audit log.
- [ ] Data pribadi: persetujuan tamu dicatat (`consent_at`) untuk walk-in/foto; nomor HP di-mask di tampilan klien/usher bila tidak perlu.
- [ ] Foto tamu & bukti bayar di bucket privat, akses via signed URL berumur pendek.
- [ ] Usher tidak bisa mengakses data finansial atau konfigurasi admin.
- [ ] Hasil buku tamu klien terkunci di server bila belum lunas.
- [ ] Tidak ada data pribadi (nama, HP, email, kode QR) di log atau pesan error.
- [ ] Kebijakan retensi data diikuti (lihat PRD; nilai yang belum diputuskan → tanyakan founder).
