# Perbaikan Tertunda

Hal yang sudah disetujui founder untuk dikerjakan belakangan. Kerjakan sebelum rilis produksi atau saat tahap terkait.

| No | Sejak | Area | Perbaikan | Alasan |
|---|---|---|---|---|
| 1 | Tahap 3 (2026-12-04) | Walk-in | Cocokkan walk-in dengan daftar undangan lewat nomor HP atau email. Bila cocok, catat check-in pada tamu undangan itu, jangan buat tamu walk-in baru. | Tamu undangan yang mengisi form walk-in sekarang tercatat dua kali, sehingga laporan kehadiran bisa menghitung ganda. Kode: `recordWalkin` di `lib/data/checkins.ts`. |
| 2 | Tahap 3 (2026-12-04) | Usher | Uji scanner QR dan selfie di HP asli (Android Chrome dan iPhone Safari). | Kamera di halaman butuh HTTPS. Uji setelah deploy atau lewat tunnel HTTPS, **jangan** lewat IP laptop. |
| 3 | Tahap 4 (2026-12-05) | Pembayaran | Bila nanti ada fitur ubah paket (upgrade) atau harga yang bergantung jumlah tamu, perubahan setelah DP/lunas harus membuat **tagihan selisih** (invoice baru), bukan menolak perubahan. Invoice lama tidak diubah. | Keputusan founder. Saat ini harga terkunci setelah form dikirim: klien tidak bisa mengganti paket, admin belum punya aksi ubah paket, dan jumlah tamu tidak memengaruhi harga (kuota hanya peringatan), jadi belum ada selisih yang perlu ditagih. |
