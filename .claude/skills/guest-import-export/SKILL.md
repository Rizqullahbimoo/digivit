---
name: guest-import-export
description: Gunakan saat mengerjakan impor daftar tamu dari Excel/CSV, validasi data tamu, atau ekspor laporan kehadiran ke Excel/PDF.
---

# Impor & ekspor tamu

Acuan: `docs/PRD.md` M3, M6; skema `guests` di PRD 11.2.

## Template Excel impor
- Kolom wajib: `Nama`.
- Kolom opsional: `Nomor WhatsApp`, `Email`, `Instansi`, `Kategori`, `Jumlah Pendamping`, `Catatan`.
- Sediakan file contoh yang bisa diunduh dari UI; baris pertama = header.

## Validasi
- Nama wajib, dipangkas spasi.
- Nomor dinormalisasi ke `62…` (08xx → 628xx, +62 → 62). Tandai nomor tidak valid, jangan dibuang diam-diam.
- Deteksi duplikat (nomor sama, atau nama + instansi sama) di dalam file dan terhadap data yang sudah ada.
- Cek kuota paket (`package_snapshot.max_invites`). Perlakuan bila melebihi kuota **belum diputuskan** (PRD 4.6) → tampilkan peringatan, tanyakan founder sebelum memblokir/menagih.

## Alur
1. Unggah → parse di server (atau worker) → 2. Pratinjau: baris valid, baris bermasalah beserta alasannya → 3. Pengguna memperbaiki/mengabaikan → 4. Simpan. Tidak ada penyimpanan sebelum pratinjau dikonfirmasi.

## Ekspor
- Excel: kolom nama, instansi, kategori, RSVP, status kehadiran, jam check-in (zona waktu acara), metode, walk-in.
- PDF: logo Digivit, nama acara, tanggal, ringkasan (jumlah tamu, RSVP, hadir, walk-in, belum hadir, persentase), tabel kehadiran, footer.
- Nomor HP di-mask pada tampilan/ekspor klien bila tidak diperlukan.

## Aturan penahanan
- Ekspor dan daftar hadir untuk **klien** dikunci bila acara selesai dan pesanan belum lunas (`results_locked`). Admin tetap bisa mengekspor. Pemeriksaan di server.
