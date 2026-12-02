---
name: midtrans-payment
description: Gunakan saat mengerjakan pembayaran DP/pelunasan, integrasi Midtrans (Snap/Core API), webhook notifikasi, verifikasi QRIS statis, atau status pembayaran pesanan.
---

# Pembayaran (Midtrans + QRIS statis)

Acuan: `docs/PRD.md` 4.4 dan M13. Jangan mengubah aturan bisnis di bawah tanpa keputusan founder.

## Aturan bisnis
- DP = 50% harga paket, dibayar dulu sebagai tanda jadi booking.
- Pelunasan (50% sisa + add-on bila ada): jatuh tempo H-1 acara, batas akhir H+1.
- DP hangus bila **klien** membatalkan (syarat wajib disetujui eksplisit di form). Perlakuan DP bila pesanan **ditolak admin** masih terbuka → tanyakan.
- Belum lunas: layanan hari-H tetap berjalan, hasil buku tamu (daftar hadir, laporan, ekspor) ditahan dari klien sampai pelunasan terverifikasi.
- Status pembayaran pesanan (`unpaid|dp|paid`) terpisah dari status pesanan.

## Membuat transaksi
- `order_id` Midtrans unik per tagihan, mis. `<order_number>-DP` / `<order_number>-PL` (+ sufiks percobaan bila dibuat ulang).
- Nominal dihitung di server dari data pesanan, tidak pernah dari browser.
- Menampilkan halaman bayar ≠ lunas. Jangan menampilkan sukses hanya karena tombol diklik atau redirect `finish`.

## Webhook
1. Verifikasi `signature_key` = SHA512(`order_id + status_code + gross_amount + server_key`).
2. Cek ulang status ke API Midtrans (`GET /v2/<order_id>/status`).
3. Proses idempoten (abaikan notifikasi yang sudah diproses), catat perubahan.
- Pemetaan: `settlement`/`capture` (fraud `accept`) → `paid`; `pending` → `pending`; `expire` → `expired`; `cancel`/`deny` → `rejected`.

## QRIS statis
- Tampilkan QRIS Digivit + nominal → klien unggah bukti (bucket privat) → `awaiting_verification` → admin setujui/tolak dengan alasan; tercatat di audit log.

## Environment
- `MIDTRANS_SERVER_KEY`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`. Sandbox untuk dev/tes.
