---
name: invoice-pdf
description: Gunakan saat membuat atau mengubah invoice DP/pelunasan, penomoran invoice, atau PDF invoice.
---

# Invoice

Acuan: `docs/PRD.md` 4.4 (Invoice) dan tabel `invoices` di 11.2.

## Penomoran
- Nomor unik dan berurutan dari **sequence database**, bukan dihitung di aplikasi (mencegah nomor ganda saat paralel).
- Format sementara `INV/DGV/2026/12/0001` adalah **[Asumsi]** di PRD; format resmi (NPWP/pajak) masih terbuka → jangan finalkan tanpa founder.

## Kapan terbit
- Invoice DP dibuat saat form pemesanan dikirim (50% × harga paket).
- Invoice pelunasan dibuat setelah DP terverifikasi, jatuh tempo H-1 (batas akhir H+1).

## Isi
- Identitas Digivit & klien, nomor pesanan, rincian paket/add-on (dari `package_snapshot`), jenis (DP/pelunasan), jumlah, jatuh tempo, status (belum dibayar/lunas/void), tanggal bayar.
- Logo Digivit dari `public/brand/`. Format Rupiah `Rp1.500.000`, tanggal `2 Desember 2026`.

## Teknis
- PDF dengan `@react-pdf/renderer`, disimpan di bucket privat, akses via signed URL; dikirim lewat email (Resend).
- Invoice **tidak boleh diubah** setelah terbit. Koreksi = void + invoice baru, tercatat di audit log.
