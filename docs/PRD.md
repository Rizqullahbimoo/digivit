# PRD: Digivit, Platform Buku Tamu Digital & Undangan Online untuk Event dan Wedding

| Item | Keterangan |
|---|---|
| Versi dokumen | 0.6 (draf, keputusan founder putaran 2) |
| Tanggal | 2 Desember 2026 |
| Produk | **Digivit**, platform buku tamu digital dan undangan online |
| Founder & product owner | Rizqullah Bimo |
| Penyusun | Rizqullah Bimo (dibantu Claude) |
| Pengembang | Rizqullah Bimo bersama Claude Code |
| Status | Draf, menunggu review |

> Catatan: **Digivit** adalah nama produk yang dibangun oleh Rizqullah Bimo. Semua angka target, batas, dan detail bisnis yang belum dikonfirmasi ditandai **[Asumsi]** atau dimasukkan ke bagian **Pertanyaan Terbuka**. Harga dan rincian paket sengaja tidak ditetapkan.

---

## Daftar Isi

1. [Ringkasan](#1-ringkasan)
2. [Tujuan](#2-tujuan)
3. [Latar Belakang Masalah](#3-latar-belakang-masalah)
4. [Proses Bisnis Digivit](#4-proses-bisnis-digivit)
5. [Target Pengguna & Persona](#5-target-pengguna--persona)
6. [Ruang Lingkup](#6-ruang-lingkup)
7. [User Stories & Kriteria Penerimaan](#7-user-stories--kriteria-penerimaan)
8. [Kebutuhan Fungsional per Modul](#8-kebutuhan-fungsional-per-modul)
9. [Kebutuhan Non-Fungsional](#9-kebutuhan-non-fungsional)
10. [Alur Pengguna](#10-alur-pengguna)
11. [Model Data / Entitas](#11-model-data--entitas)
12. [Daftar Halaman / Layar](#12-daftar-halaman--layar)
13. [Rekomendasi Teknologi](#13-rekomendasi-teknologi)
14. [Roadmap per Tahap](#14-roadmap-per-tahap)
15. [Metrik Keberhasilan](#15-metrik-keberhasilan)
16. [Risiko & Asumsi](#16-risiko--asumsi)
17. [Pertanyaan Terbuka](#17-pertanyaan-terbuka)
18. [Glosarium](#18-glosarium)

---

## 1. Ringkasan

> **Positioning:** Digivit menggantikan **buku tamu dan undangan konvensional** (kertas/cetak) menjadi **digital**, dalam satu alur dari undangan sampai laporan kehadiran.

**Digivit** adalah platform web buku tamu digital dan undangan online untuk acara resmi (seminar, peresmian, gala dinner) dan pernikahan, dibangun oleh Rizqullah Bimo. Tim Digivit (admin) melayani klien (pemilik acara) dalam mengelola tamu: membuat acara, mengimpor daftar tamu, membuat undangan online, membagikan QR unik per tamu, lalu pada hari-H usher memindai QR di pintu masuk sehingga kehadiran tercatat otomatis lengkap dengan jamnya. Tamu yang tidak terdaftar (walk-in) mengisi form manual. Setelah acara, admin dan klien bisa melihat serta mengekspor laporan kehadiran ke Excel/PDF.

Selain alat operasional, platform juga menjadi **jalur pemesanan layanan Digivit**: klien memilih paket (harga berbeda berdasarkan jumlah undangan dan fasilitas), mengisi form pemesanan beserta daftar tamu, membayar **DP sebagai tanda jadi booking** lewat sistem, lalu admin memverifikasi pesanan, menyiapkan undangan dari template, dan **sistem mengirim undangan otomatis** (broadcast) ke setiap tamu berisi link pribadi dengan QR tamu tersebut. Pelunasan dilakukan jatuh tempo H-1 acara (batas akhir H+1). Prinsipnya: klien **terima beres**, tidak perlu mengirim undangan satu per satu. Lihat bagian [Proses Bisnis Digivit](#4-proses-bisnis-digivit).

Satu operator mengelola banyak acara/klien, dengan data tiap acara terpisah. **Digivit hanya dijalankan oleh tim Digivit sendiri** (sesuai proses bisnis: klien menghubungi Digivit). Dukungan untuk vendor event lain (multi-vendor/SaaS) tidak direncanakan, tetapi struktur data tetap disiapkan agar bisa dibuka kelak bila arah bisnis berubah.

## 2. Tujuan

### 2.1 Tujuan Produk

1. Menggantikan buku tamu kertas dengan pencatatan digital yang cepat, rapi, dan mudah dilaporkan.
2. Menggantikan undangan cetak dengan undangan digital yang dikirim otomatis ke setiap tamu, lengkap dengan QR pribadi untuk masuk.
3. Mempercepat antrean di pintu masuk lewat check-in berbasis scan QR.
4. Memberi klien visibilitas kehadiran secara real-time dan laporan akhir yang siap pakai.
5. Memberi tim Digivit satu alat untuk mengelola banyak acara sekaligus, dari pemesanan dan undangan sampai laporan.

### 2.2 Tujuan Bisnis (bagi Digivit)

1. Menambah nilai jual layanan buku tamu (undangan online + check-in QR + laporan).
2. Mengurangi tenaga dan waktu rekap manual setelah acara.
3. Menyiapkan fondasi teknis (data terpisah per operator) agar Digivit tetap bisa dibuka untuk vendor lain bila kelak diputuskan, tanpa membangunnya sekarang.
4. Memindahkan pemesanan, pembayaran, dan pengumpulan daftar tamu dari chat manual ke sistem, sehingga setiap pesanan punya status yang jelas dan tercatat.

### 2.3 Non-Tujuan

- Bukan sistem ticketing berbayar (tidak ada penjualan tiket atau pembayaran oleh **tamu**). Pembayaran hanya dari **klien** ke Digivit atas paket layanan.
- Bukan platform manajemen event menyeluruh (rundown, katering, seating chart, dsb.).
- Bukan editor website bebas (drag-and-drop) pada tahap awal.

## 3. Latar Belakang Masalah

| Masalah saat ini | Dampak |
|---|---|
| Buku tamu kertas: tulisan sulit dibaca, data tidak lengkap | Klien sulit tahu siapa saja yang hadir; data instansi/kontak hilang |
| Rekap manual setelah acara | Memakan waktu vendor berjam-jam, rawan salah ketik |
| Antrean menulis di meja tamu | Tamu menunggu lama, kesan pertama acara buruk |
| Tidak ada data kehadiran real-time | Klien/panitia tidak bisa memantau jumlah tamu yang sudah datang |
| Undangan cetak: biaya cetak dan kirim, lama sampai ke tamu, mudah hilang, sulit diubah bila ada perubahan jadwal | Biaya tinggi, informasi tidak sampai, tidak bisa dilacak siapa yang sudah menerima |
| Undangan online dan buku tamu terpisah (alat berbeda) | Data RSVP tidak tersambung dengan data kehadiran |
| Tamu tanpa undangan (walk-in) | Tetap harus dicatat dengan cara yang konsisten |

### Proposisi Nilai: Konvensional vs Digivit

| Aspek | Cara konvensional | Dengan Digivit |
|---|---|---|
| Undangan | Dicetak, diantar/dikirim satu per satu; biaya cetak dan kurir | Undangan digital dengan link pribadi per tamu, dikirim otomatis lewat WhatsApp |
| Perubahan info acara | Harus cetak ulang atau mengabari manual | Ubah sekali di sistem, link undangan langsung ter-update |
| Konfirmasi kehadiran | Ditanya lewat telepon/chat, tidak tercatat rapi | RSVP di undangan, rekap otomatis |
| Pencatatan tamu | Tamu menulis di buku tamu kertas, antre, tulisan sulit dibaca | Usher scan QR, tercatat dalam detik beserta jamnya; walk-in isi form digital |
| Pemantauan saat acara | Tidak ada; harus menghitung manual | Klien melihat daftar hadir real-time |
| Rekap setelah acara | Diketik ulang dari buku tamu, berjam-jam, rawan salah | Ekspor Excel/PDF dalam hitungan menit |
| Arsip | Buku fisik, mudah rusak/hilang | Data digital tersimpan aman sesuai kebijakan retensi |

**Ringkasnya:** klien cukup memesan dan membayar, Digivit yang mengurus undangan sampai laporan (terima beres), tanpa kertas.

## 4. Proses Bisnis Digivit

Bagian ini menjelaskan proses bisnis yang dirancang oleh founder Digivit, dari kontak pertama klien sampai undangan tersebar. Proses setelahnya (hari-H, check-in, laporan) dijelaskan di [Alur Pengguna](#10-alur-pengguna).

### 4.1 Langkah-langkah

| # | Langkah | Aktor | Di dalam sistem? | Keterangan |
|---|---|---|---|---|
| 1 | Calon klien menghubungi Digivit | Klien | **Tidak** (manual) | Lewat WhatsApp, Instagram, telepon, dsb. Sistem cukup menyediakan halaman katalog paket dan tombol kontak. |
| 2 | Digivit menerima kebutuhan klien | Admin, Klien | **Tidak** (manual) | Diskusi jenis acara, perkiraan jumlah tamu, tanggal, tema. Hasilnya: klien diarahkan ke link pemesanan. |
| 3 | Klien memilih paket | Klien | Ya | Harga berbeda berdasarkan **jumlah undangan** dan **fasilitas pendukung**. Rincian paket diatur admin (tidak ditetapkan di PRD ini). |
| 4 | Klien mengisi form pemesanan, daftar tamu, dan membayar DP | Klien | Ya | **Standar layanan:** klien sendiri yang mengisi form pesan, memilih paket, dan membayar lewat portal klien. Form berisi data pemesan, detail acara, pilihan template (dari katalog template tetap), daftar nama tamu + nomor WhatsApp (unggah Excel atau isi manual), lalu pembayaran **DP 50% sebagai tanda jadi booking**. Pelunasan jatuh tempo **H-1 acara** (batas akhir H+1) (lihat 4.4). |
| 5 | Admin mengecek data pemesanan | Admin | Ya | Verifikasi kelengkapan data acara, daftar tamu (jumlah sesuai kuota paket, format nomor), dan status pembayaran. Admin bisa menyetujui, meminta revisi, atau menolak. |
| 6 | Admin membuat undangan sesuai form klien dan detail acara | Admin | Ya | Admin memakai **template yang dipilih klien saat memesan**, mengisi detail acara dan foto dari data pesanan, lalu mengirim pratinjau. **Klien wajib menyetujui pratinjau** sebelum undangan dikirim. |
| 7 | Sistem mengirim undangan otomatis (broadcast) | Admin memicu, sistem mengirim | Ya | Admin menyiapkan pesan dan menekan kirim (atau menjadwalkan); **sistem mengirim otomatis** ke setiap tamu lewat WhatsApp (layanan pesan resmi), berisi undangan dan **link pribadi per tamu** yang memuat QR tamu tersebut. Klien tidak perlu mengirim satu per satu. |
| 8 | Template baru untuk permintaan khusus | Admin | **Tidak sekarang** | Diputuskan: Digivit menyediakan beberapa template tetap; klien hanya mengganti detail acara, foto, dsb., **tanpa desain kustom**. Template/desain kustom menjadi fitur lanjutan (lihat 4.5). |

Setelah langkah 7, proses berlanjut: tamu membuka undangan dan RSVP, hari-H usher memindai QR, admin dan klien memantau serta mengunduh laporan.

### 4.2 Diagram Proses Bisnis

```mermaid
flowchart TD
    subgraph Manual["Di luar sistem (manual)"]
        S1[1. Calon klien menghubungi Digivit] --> S2[2. Digivit menerima kebutuhan klien]
    end
    S2 --> S3[3. Klien memilih paket<br/>jumlah undangan + fasilitas]
    S3 --> S4[4. Klien isi form pemesanan<br/>+ daftar tamu + bayar DP]
    S4 --> S5{5. Admin cek pesanan}
    S5 -- Perlu revisi --> S4
    S5 -- Ditolak --> X[Pesanan ditolak / dibatalkan]
    S5 -- Disetujui --> S6[6. Admin buat undangan<br/>dari template + data acara]
    S6 --> T{Minta desain kustom?}
    T -- Ya --> S8[8. Desain kustom<br/>fitur lanjutan, belum tersedia]
    S8 --> S6
    T -- Tidak --> R[Pratinjau dikirim ke klien<br/>wajib disetujui]
    R -- Revisi --> S6
    R -- Setuju --> S7[7. Sistem kirim undangan otomatis<br/>link pribadi + QR per tamu]
    S7 --> A[Tamu buka undangan, RSVP, simpan QR]
    A --> H[Hari-H: usher scan QR, check-in]
    S7 --> P[Tagihan pelunasan<br/>jatuh tempo H-1, batas akhir H+1]
    P --> H
    H --> Q{Sudah lunas?}
    Q -- Ya --> L[Hasil buku tamu & laporan dibuka<br/>pesanan selesai]
    Q -- Belum --> W[Hasil buku tamu ditahan<br/>sampai lunas]
    W --> L
```

### 4.3 Status Pesanan

```mermaid
stateDiagram-v2
    [*] --> Draf: klien mulai isi form
    Draf --> MenungguDP: form dikirim
    MenungguDP --> MenungguVerifikasi: DP masuk (gateway) / bukti QRIS diunggah
    MenungguVerifikasi --> PerluRevisi: data kurang/salah
    PerluRevisi --> MenungguVerifikasi: klien memperbaiki
    MenungguVerifikasi --> Diproses: admin menyetujui
    Diproses --> MenungguPersetujuanKlien: pratinjau undangan dikirim
    MenungguPersetujuanKlien --> Diproses: klien minta revisi
    MenungguPersetujuanKlien --> SiapDisebar: klien setuju
    SiapDisebar --> Disebar: broadcast dikirim
    Disebar --> Berlangsung: hari-H
    Berlangsung --> Selesai: sudah lunas, laporan diserahkan
    Berlangsung --> HasilDitahan: belum lunas setelah acara
    HasilDitahan --> Selesai: pelunasan terverifikasi
    MenungguDP --> Kedaluwarsa: lewat batas bayar DP
    MenungguVerifikasi --> Ditolak
    Draf --> Dibatalkan
    Diproses --> Dibatalkan
```

| Status | Arti | Siapa yang mengubah |
|---|---|---|
| Draf | Klien sedang mengisi form | Klien |
| Menunggu DP | Form terkirim, tagihan DP dibuat | Sistem |
| Menunggu verifikasi | DP masuk (gateway, otomatis) atau bukti bayar QRIS statis diunggah (perlu dicek admin) | Sistem / Klien |
| Perlu revisi | Admin meminta perbaikan data | Admin |
| Diproses | Pesanan disetujui, undangan sedang dibuat | Admin |
| Menunggu persetujuan klien | Pratinjau undangan dikirim; **wajib disetujui klien** sebelum broadcast | Admin |
| Siap disebar | Undangan final | Klien / Admin |
| Disebar | Broadcast terkirim | Admin |
| Berlangsung | Hari acara | Sistem (otomatis berdasarkan tanggal) |
| Hasil ditahan | Acara usai tetapi belum lunas; daftar hadir, laporan, dan ekspor ditahan dari klien sampai pelunasan terverifikasi | Sistem |
| Selesai | Acara usai, lunas, laporan diserahkan | Admin / Sistem |
| Ditolak / Dibatalkan / Kedaluwarsa | Pesanan tidak dilanjutkan | Admin / Klien / Sistem |

> **Keputusan:** klien membayar DP dulu sebagai tanda jadi booking, baru admin memverifikasi pesanan. Status pembayaran dicatat terpisah dari status pesanan (lihat 4.4). Layanan hari-H tetap berjalan walau belum lunas; yang ditahan hanya hasil buku tamu. Perlakuan DP bila pesanan **ditolak admin** (bukan dibatalkan klien) masih terbuka.

### 4.4 Pembayaran (diputuskan)

**Keputusan founder:**
- **DP 50% dari harga paket** yang dipilih, dibayar lebih dulu sebagai tanda jadi booking (tanggal acara terkunci setelah DP terverifikasi).
- **Pelunasan (50% sisanya, ditambah add-on bila ada):** jatuh tempo H-1 acara, dengan **batas akhir H+1**.
- Bila belum lunas: layanan hari-H tetap berjalan, tetapi **hasil buku tamu ditahan** (daftar hadir di portal klien, laporan, dan ekspor Excel/PDF) sampai pelunasan terverifikasi.
- **DP tidak dikembalikan bila klien membatalkan.**
- Saluran pembayaran: **Midtrans** (payment gateway utama, dipilih karena founder sudah familiar sebagai developer) dan **QRIS statis** sebagai alternatif.
- **Invoice resmi diperlukan** untuk DP dan pelunasan.

| Saluran | Cara kerja | Verifikasi | Catatan |
|---|---|---|---|
| Midtrans (utama) | Sistem membuat transaksi Midtrans (VA, QRIS dinamis, e-wallet, kartu); klien bayar; Midtrans mengirim notifikasi (webhook) | **Otomatis** | Nominal tepat; ada biaya per transaksi; perlu akun merchant Midtrans |
| QRIS statis (alternatif) | Sistem menampilkan QRIS milik Digivit + nominal; klien bayar lalu **unggah bukti** | **Manual** oleh admin | Untuk klien yang tidak bisa memakai Midtrans; perlu antrean verifikasi |

**Status pembayaran pesanan** (terpisah dari status pesanan):

| Status | Arti |
|---|---|
| Belum bayar | Pesanan dibuat, DP belum masuk atau belum terverifikasi |
| DP | DP 50% terverifikasi; booking terkunci; sisa tagihan = total − DP |
| Lunas | Seluruh tagihan terverifikasi; hasil buku tamu terbuka untuk klien |

Aturan sistem:
- Tagihan dan **invoice DP** dibuat saat form dikirim (50% × harga paket).
- Setelah DP terverifikasi, sistem membuat tagihan dan **invoice pelunasan** dengan jatuh tempo H-1 dan batas akhir H+1.
- Pelunasan boleh dibayar lebih awal: H-1 adalah batas akhir, bukan waktu paling awal. Invoice langsung berstatus lunas dengan tanggal bayar sebenarnya **[Diputuskan founder 2026-12-05]**.
- Bila kelak paket atau harga bisa berubah setelah DP/lunas, sistem membuat **tagihan selisih** (invoice baru), bukan menolak perubahan; invoice lama tidak diubah **[Diputuskan founder 2026-12-05]**.
- Pengingat pelunasan otomatis ke klien **[Asumsi: H-7, H-3, H-1, dan H+1]**.
- Setelah acara, bila status belum "Lunas", akses klien ke daftar hadir, laporan, dan ekspor dikunci dengan pesan "Selesaikan pelunasan untuk membuka hasil buku tamu" beserta tombol bayar. Admin tetap bisa melihat semua data.
- Setelah pelunasan terverifikasi, akses terbuka otomatis dan klien menerima notifikasi bahwa laporan siap.
- Pembatalan oleh klien: status pesanan "Dibatalkan", DP dicatat sebagai **hangus (tidak dikembalikan)**; syarat ini ditampilkan dan wajib disetujui klien di form pemesanan.
- Bila lewat H+1 masih belum lunas: tindak lanjut di luar sistem (ditagih manual oleh tim Digivit) **[Asumsi]**; data tetap ditahan sesuai kebijakan retensi.
- Pembayaran QRIS statis berstatus "menunggu verifikasi" sampai admin menyetujui atau menolak (dengan alasan).

**Invoice:** nomor invoice unik berurutan, identitas Digivit dan klien, nomor pesanan, rincian paket/add-on, jenis (DP atau pelunasan), jumlah, jatuh tempo, status (belum dibayar/lunas), dan tanggal bayar. Tersedia sebagai PDF di portal klien dan dikirim lewat email. Format nomor `INV/DGV/YYYY/MM/NNNN` (unik dan berurutan; bila brand berganti nama, cukup ganti "DGV") **[Diputuskan founder 2026-12-05]**. Selama usaha belum PKP, invoice tanpa NPWP sudah sah; NPWP dicantumkan bila diisi di Pengaturan. Invoice mencantumkan nama usaha, alamat, dan kontak. Tanggal bayar = waktu bayar sebenarnya (waktu settlement gateway atau waktu unggah bukti QRIS), bukan waktu verifikasi.

**Masih terbuka:** batas waktu bayar DP setelah form dikirim, perlakuan DP bila pesanan **ditolak admin**, dan legalitas usaha untuk akun merchant Midtrans.

### 4.5 Template Undangan (diputuskan)

**Keputusan founder:** Digivit menyediakan **beberapa template tetap**. Klien **memilih template saat memesan** dan hanya mengganti isi: detail acara, nama, jadwal, lokasi, foto, dan sejenisnya. **Tidak ada desain kustom** untuk saat ini. Klien **wajib menyetujui pratinjau** sebelum undangan dikirim.

Desain kustom ditempatkan sebagai **fitur lanjutan**. Bila kelak dibangun, opsinya:

| Opsi | Penjelasan | Usaha |
|---|---|---|
| A. Template baru dibuat developer di kode | Permintaan khusus dikerjakan sebagai pekerjaan kustom berbayar, lalu ditambahkan ke katalog | Rendah di sistem, tinggi per permintaan |
| B. Varian tema di panel admin | Admin menduplikasi template lalu mengganti font, palet, ornamen, urutan bagian | Sedang |
| C. Editor bebas (drag-and-drop) | Admin menyusun halaman dari blok | Tinggi |

Rekomendasi untuk nanti: mulai dari A bila ada permintaan, lalu B bila permintaan tema sering muncul.

### 4.6 Hal yang Masih Rancu dari Proses

Hal berikut tidak ditebak dan dimasukkan ke [Pertanyaan Terbuka](#17-pertanyaan-terbuka):
- Berapa kali revisi pratinjau undangan yang termasuk dalam paket?
- Bagaimana bila jumlah tamu melebihi kuota paket (tolak, upgrade paket, atau biaya tambahan per tamu)?
- Bisakah klien menambah/mengubah daftar tamu setelah pesanan diverifikasi, dan sampai kapan?
- Apa saja "fasilitas pendukung" dan add-on dalam paket (detail akan dikirim founder)?

### 4.7 Pengiriman Undangan via WhatsApp: Opsi Penyedia

Broadcast otomatis butuh akses resmi ke WhatsApp (WhatsApp Business Platform milik Meta). Ada dua jalur:

| | **A. Meta Cloud API langsung** | **B. Lewat BSP (mitra resmi Meta)** |
|---|---|---|
| Cara kerja | Sistem Digivit terhubung langsung ke API Meta | Sistem Digivit terhubung ke API penyedia, penyedia yang terhubung ke Meta |
| Biaya | Hanya tarif pesan Meta (per pesan template; tarif berbeda per kategori, mis. *utility* vs *marketing*) | Tarif Meta **ditambah** biaya langganan bulanan dan/atau markup per pesan dari BSP |
| Kesulitan setup | Lebih teknis: buat akun Meta Business, aplikasi developer, daftarkan nomor, atur webhook sendiri | Lebih mudah: dipandu, ada dashboard siap pakai, dukungan pelanggan |
| Dokumen | Verifikasi bisnis Meta (umumnya dokumen legal usaha seperti NIB/akta, situs/domain bisnis) + nomor telepon khusus yang tidak dipakai di aplikasi WhatsApp biasa | Sama (verifikasi tetap ke Meta), tetapi BSP biasanya membantu prosesnya |
| Kendali | Penuh, tanpa ketergantungan pihak ketiga | Bergantung pada layanan dan harga BSP |

**Rekomendasi:** pilih **A (Meta Cloud API langsung)**. Digivit dibangun sendiri oleh developer (Bimo bersama Claude Code), sehingga setup teknis bisa ditangani, dan biayanya paling rendah. Pindah ke B hanya bila verifikasi bisnis Meta sulit tembus tanpa bantuan. Mulai proses verifikasi Meta sejak tahap 1 karena bisa memakan waktu. Tarif pesan dicek ulang di situs resmi Meta saat implementasi.

**Email sebagai cadangan [Usulan]:** undangan juga dikirim lewat email untuk tamu yang tidak punya nomor WhatsApp, nomornya gagal dikirimi, atau tamu instansi yang lebih sering memakai email. Biayanya jauh lebih murah (layanan email transaksional) dan setupnya sederhana. Karena itu, kolom email tamu disarankan diisi bila ada.

**Jadwal kirim [Usulan]:** undangan dikirim sekitar H-14 sampai H-7, pengingat ke tamu pada H-1. Admin bisa mengubah jadwal per acara.

## 5. Target Pengguna & Persona

### 5.1 Pihak-pihak

| Pihak | Siapa | Status |
|---|---|---|
| Pemilik produk | Digivit, didirikan dan dipimpin Rizqullah Bimo (founder & product owner) | Pasti |
| Operator layanan | Tim Digivit yang menerima pesanan, memverifikasi, membuat undangan, menjalankan broadcast, dan menugaskan usher | **Pasti: hanya tim Digivit** |
| Vendor event pihak ketiga | Vendor buku tamu/WO lain yang memakai Digivit untuk klien mereka sendiri | **Tidak direncanakan.** Struktur data (`vendor_id`) tetap disiapkan agar bisa dibuka kelak |
| Klien | Pemilik acara yang memesan layanan | Pasti |
| Usher | Petugas penerima tamu di hari-H (staf/freelancer Digivit **[Asumsi]**); masuk lewat link + PIN per acara | Pasti |
| Tamu | Undangan dan walk-in | Pasti |

### 5.2 Peran dalam Sistem

| Peran | Deskripsi | Akses |
|---|---|---|
| **Admin (Operator Digivit)** | Founder/tim Digivit | Penuh: paket, pesanan, verifikasi, pembayaran, semua acara, template, tamu, broadcast, laporan, pengguna usher |
| **Usher** | Petugas di pintu masuk saat hari-H | Hanya halaman scan + form walk-in, **untuk acara yang ditugaskan saja** |
| **Klien** | Pemilik acara (pengantin, panitia instansi) yang memesan layanan | **Portal klien:** pilih paket dan template, isi form pemesanan & daftar tamu, bayar DP dan pelunasan, unduh invoice, pantau status pesanan, **wajib** menyetujui pratinjau undangan; lalu lihat daftar hadir real-time dan unduh laporan acaranya sendiri (hasil akhir ditahan bila belum lunas). Tidak bisa mengubah data check-in. Cara masuk (akun atau link + OTP) masih terbuka |
| **Tamu** | Undangan atau walk-in | Membuka undangan, RSVP, menampilkan QR, mengisi form tamu |

### 5.3 Persona

**Persona 1: Rina, Admin/Staf Digivit (32 th, persona ilustratif)**
- Mengelola acara klien Digivit; menangani 4 sampai 10 acara per bulan **[Asumsi]**.
- Bekerja di laptop saat persiapan, di ponsel saat hari-H.
- Kebutuhan: menyiapkan acara dengan cepat, impor daftar tamu dari Excel kiriman klien, laporan rapi untuk diserahkan ke klien.
- Frustrasi: rekap manual, klien bertanya "sudah berapa tamu yang datang?" berkali-kali.

**Persona 2: Dimas, Usher (22 th)**
- Pekerja lepas, bertugas di meja tamu, memakai ponsel sendiri atau perangkat vendor.
- Kebutuhan: layar scan yang sederhana, cepat, jelas hasilnya (hijau/merah), tetap berfungsi walau sinyal di gedung buruk.
- Frustrasi: aplikasi lambat, antrean menumpuk, tamu tanpa QR.

**Persona 3: Bu Sari, Klien / Pemilik Acara (48 th)**
- Ibu dari mempelai atau kepala bagian humas instansi.
- Kebutuhan: memesan dengan mudah, tahu harga paket dengan jelas, yakin pembayaran tercatat, tahu siapa yang sudah datang (terutama tamu VIP), menerima laporan akhir.
- Frustrasi: tidak ingin proses daftar yang ribet atau memasang aplikasi; bingung status pesanannya sampai mana.

**Persona 4: Pak Hendra, Tamu (55 th)**
- Menerima undangan via WhatsApp, tidak terlalu paham teknologi.
- Kebutuhan: membuka undangan tanpa install aplikasi, menunjukkan QR dengan mudah, proses masuk cepat.
- Frustrasi: harus daftar akun, QR sulit ditemukan kembali.

## 6. Ruang Lingkup

### 6.1 In Scope (seluruh tahap 1 dan 2)

- Katalog paket (dikelola admin) berdasarkan jumlah undangan dan fasilitas.
- **Portal klien (standar layanan):** klien sendiri mengisi form pesan, memilih paket, mengunggah daftar tamu, membayar DP dan pelunasan, serta memantau status pesanan.
- Pembayaran DP + pelunasan H-1 lewat QRIS statis (bukti diverifikasi admin) dan payment gateway (otomatis).
- Verifikasi pesanan oleh admin (setujui, minta revisi, tolak) dan verifikasi pembayaran QRIS statis.
- Pembuatan undangan oleh admin dari template berdasarkan data pesanan.
- **Broadcast undangan otomatis oleh sistem** lewat WhatsApp (layanan pesan resmi) berisi link pribadi tiap tamu yang memuat QR, dengan laporan status kirim.
- Login admin dan manajemen akun usher.
- Manajemen acara (CRUD), data terpisah per acara.
- Impor daftar tamu (Excel/CSV) dan input manual.
- Pembuatan kode unik, link undangan, dan QR per tamu.
- Halaman scan QR untuk usher dengan pencatatan jam otomatis, aturan sekali scan sah.
- Form tamu walk-in (nama, instansi, nomor HP/email, foto selfie opsional).
- Halaman terima kasih setelah check-in/isi form, menampilkan jam kunjungan.
- Panel admin: daftar tamu, pencarian, filter tanggal/status, ekspor Excel dan PDF.
- Pemantauan klien (daftar hadir real-time + laporan) lewat portal klien atau link lihat-saja.
- Undangan online berbasis 3 sampai 5 template tetap (ubah teks, warna, foto).
- RSVP tamu dan penampilan QR di undangan.

### 6.2 Out of Scope (untuk sekarang)

- Multi-vendor / langganan vendor ke platform (**tidak direncanakan**; struktur data saja yang disiapkan).
- Pembuatan template baru/varian tema di panel admin (tahap 3, opsional; lihat 4.5).
- Kanal broadcast selain WhatsApp (mis. email, SMS) (tahap 3).
- Statistik/analitik lanjutan dan dashboard grafik (tahap 3).
- Fitur ucapan/doa (guest wishes) di undangan (tahap 3).
- Editor template drag-and-drop.
- Aplikasi native (Android/iOS); semua berbasis web (PWA).
- Pengenalan wajah, cetak label/badge otomatis, integrasi printer **[dapat dipertimbangkan nanti]**.
- Penukaran souvenir, seating/denah meja.

## 7. User Stories & Kriteria Penerimaan

Format: *Sebagai [peran], saya ingin [aksi], agar [manfaat].* Prioritas: **P0** wajib tahap 1, **P1** tahap 2, **P2** tahap 3.

### 7.1 Admin

**US-A01 (P0) Login admin**
Sebagai admin, saya ingin login dengan email dan kata sandi, agar hanya saya yang bisa mengelola data acara.
- [ ] Login dengan email + kata sandi berhasil membuka dashboard.
- [ ] Kata sandi salah menampilkan pesan umum ("Email atau kata sandi salah") tanpa membocorkan email mana yang terdaftar.
- [ ] Tersedia fitur lupa kata sandi via email.
- [ ] Sesi berakhir otomatis setelah periode tidak aktif **[Asumsi: 7 hari]**.

**US-A02 (P0) Membuat acara**
Sebagai admin, saya ingin membuat acara baru (nama, jenis, tanggal, jam, lokasi, nama klien), agar data tamu tiap acara terpisah.
- [ ] Field wajib: nama acara, jenis (resmi/wedding/lainnya), tanggal mulai, lokasi.
- [ ] Acara mendapat slug/ID unik.
- [ ] Data tamu dan kehadiran hanya muncul di acara terkait.
- [ ] Acara bisa diedit, diarsipkan, dan dihapus (hapus meminta konfirmasi).

**US-A03 (P0) Impor daftar tamu**
Sebagai admin, saya ingin mengunggah file Excel/CSV berisi daftar tamu, agar tidak perlu mengetik satu per satu.
- [ ] Tersedia template Excel yang bisa diunduh (kolom: nama, instansi, no HP, email, kategori, jumlah pendamping).
- [ ] Sistem menampilkan pratinjau dan menandai baris bermasalah (nama kosong, format HP salah, duplikat) sebelum disimpan.
- [ ] Admin bisa memilih: lewati baris bermasalah atau batalkan.
- [ ] Setelah impor, setiap tamu otomatis mendapat kode unik dan QR.
- [ ] Impor 1.000 baris selesai dalam waktu wajar **[Asumsi: < 30 detik]**.

**US-A04 (P0) Tambah/edit tamu manual**
Sebagai admin, saya ingin menambah atau mengubah tamu secara manual, agar perubahan menit terakhir bisa ditangani.
- [ ] Form tambah tamu dengan field yang sama dengan impor.
- [ ] Edit dan hapus tamu; menghapus tamu yang sudah check-in meminta konfirmasi.

**US-A05 (P0) Link dan QR per tamu**
Sebagai admin, saya ingin setiap tamu punya link dan QR unik, agar bisa dibagikan dan dipindai di pintu masuk.
- [ ] QR berisi kode acak unik (bukan nama/HP tamu).
- [ ] Admin bisa menyalin link per tamu, mengunduh QR (PNG), dan membuka tautan `wa.me` dengan pesan terisi.
- [ ] Admin bisa membuat ulang (regenerate) kode jika link bocor; kode lama langsung tidak berlaku.
- [ ] Admin bisa mengunduh semua QR sekaligus (ZIP) **[P1]**.

**US-A06 (P0) Daftar tamu, cari, filter**
Sebagai admin, saya ingin melihat daftar tamu dengan pencarian dan filter, agar mudah menemukan data.
- [ ] Kolom: nama, instansi, kategori, status RSVP, status hadir, jam hadir, sumber (undangan/walk-in).
- [ ] Pencarian berdasarkan nama, instansi, no HP.
- [ ] Filter: rentang tanggal/jam hadir, status hadir, kategori, sumber.
- [ ] Data kehadiran ter-update tanpa perlu refresh manual (real-time atau polling ≤ 10 detik).

**US-A07 (P0) Ekspor laporan**
Sebagai admin, saya ingin mengekspor daftar tamu ke Excel dan PDF, agar bisa diserahkan ke klien.
- [ ] Ekspor mengikuti filter yang sedang aktif.
- [ ] Excel (.xlsx) berisi semua kolom data + jam hadir.
- [ ] PDF berisi kop acara (nama, tanggal, lokasi), ringkasan (jumlah diundang, hadir, walk-in), dan tabel tamu.
- [ ] Opsi menyertakan thumbnail foto selfie di PDF **[P1]**.

**US-A08 (P0) Kelola usher**
Sebagai admin, saya ingin membuat akun/akses usher untuk acara tertentu, agar usher hanya bisa memindai di acara yang ditugaskan.
- [ ] Admin membuat akses usher per acara berupa **link + PIN** (4 sampai 6 digit); tanpa akun email.
- [ ] Akses usher bisa dicabut kapan saja.
- [ ] Akses usher berlaku hanya dalam rentang waktu acara **[Asumsi: H-1 sampai H+1]**.

**US-A09 (P0) Link klien**
Sebagai admin, saya ingin membuat link lihat-saja untuk klien, agar klien bisa memantau kehadiran tanpa login.
- [ ] Link berisi token acak panjang, bisa dicabut/dibuat ulang.
- [ ] Opsional dilindungi PIN **[P1]**.
- [ ] Klien tidak bisa mengubah data apa pun.

**US-A10 (P1) Membuat undangan online dari template**
Sebagai admin, saya ingin memilih template undangan dan mengisi teks, warna, serta foto, agar setiap acara punya undangan online.
- [ ] Tersedia 3 sampai 5 template (mis. 2 wedding, 1 to 2 resmi, 1 netral).
- [ ] Bisa ubah: judul, nama mempelai/penyelenggara, tanggal, lokasi + link peta, teks sambutan, warna utama, foto sampul/galeri (batas jumlah **[Asumsi: maks 6]**).
- [ ] Pratinjau sebelum publikasi; status draf/terbit.
- [ ] Undangan bisa ditampilkan dengan nama tamu (personalisasi lewat link unik).

**US-A11 (P1) Melihat RSVP**
Sebagai admin, saya ingin melihat status RSVP tamu, agar bisa memperkirakan jumlah kehadiran.
- [ ] Status: belum merespons, hadir, tidak hadir, beserta jumlah pendamping.
- [ ] Ringkasan angka RSVP di dashboard acara.

**US-A12 (P1) Kelola paket**
Sebagai admin, saya ingin mengatur daftar paket layanan, agar klien bisa memilih sesuai kebutuhan.
- [ ] CRUD paket: nama, deskripsi, kuota jumlah undangan, daftar fasilitas, harga, status aktif.
- [ ] Paket nonaktif tidak tampil di katalog, tetapi pesanan lama tetap menyimpan data paket saat dipesan (snapshot).
- [ ] Harga tidak ditetapkan di PRD; diisi admin.

**US-A13 (P1) Verifikasi pesanan**
Sebagai admin, saya ingin memeriksa pesanan yang masuk, agar hanya pesanan lengkap dan sah yang diproses.
- [ ] Daftar pesanan dengan filter status dan tanggal acara; pesanan baru diberi penanda.
- [ ] Detail pesanan menampilkan data pemesan, acara, paket, daftar tamu (dengan hasil validasi), dan pembayaran.
- [ ] Aksi: setujui, minta revisi (wajib isi catatan), tolak (wajib isi alasan).
- [ ] Klien mendapat notifikasi setiap perubahan status **[Asumsi: email/WhatsApp manual]**.
- [ ] Menyetujui pesanan otomatis membuat acara dan memindahkan daftar tamu ke acara tersebut.

**US-A14 (P1) Verifikasi pembayaran**
Sebagai admin, saya ingin memverifikasi pembayaran DP dan pelunasan, agar status keuangan pesanan jelas.
- [ ] Antrean pembayaran QRIS statis yang menunggu verifikasi: bukti bayar, nominal seharusnya, tanggal.
- [ ] Pembayaran via gateway terverifikasi otomatis dan tidak masuk antrean.
- [ ] Menandai pembayaran diterima atau ditolak (dengan alasan).
- [ ] Status pembayaran pesanan: belum bayar, DP, lunas.
- [ ] Daftar pesanan yang acaranya ≤ 3 hari lagi tetapi belum lunas.

**US-A15 (P1) Broadcast undangan otomatis**
Sebagai admin, saya ingin sistem mengirim undangan ke semua tamu secara otomatis, agar klien terima beres dan tidak ada yang mengirim satu per satu.
- [ ] Admin memilih template pesan yang sudah disetujui penyedia WhatsApp, mengisi variabel (`{nama}`, `{link}`, `{acara}`, `{tanggal}`), lalu kirim sekarang atau jadwalkan.
- [ ] Sistem mengirim ke setiap tamu yang punya nomor WhatsApp valid, bertahap sesuai batas kirim penyedia.
- [ ] Setiap tamu menerima link pribadinya; halaman link memuat QR tamu tersebut.
- [ ] Status per tamu: antre, terkirim, diterima, dibaca, gagal (beserta alasan).
- [ ] Kirim ulang otomatis/manual untuk yang gagal; kirim susulan untuk tamu yang ditambahkan belakangan.
- [ ] Pengingat otomatis ke tamu (mis. H-1) **[Asumsi]**.
- [ ] Cadangan: tombol `wa.me` per tamu dan ekspor CSV bila layanan pesan bermasalah.
- [ ] Broadcast hanya bisa dikirim bila pesanan berstatus "Siap disebar" dan DP sudah terverifikasi.
- [ ] Klien bisa melihat ringkasan status kirim di portalnya.

**US-A16 (P2, opsional) Template/varian tema baru**
Sebagai admin, saya ingin membuat varian tema dari template yang ada, agar bisa melayani permintaan tema khusus tanpa developer.
- [ ] Duplikasi template; ubah font, palet, gambar latar/ornamen, urutan dan tampil/sembunyi bagian.
- [ ] Simpan sebagai template baru (privat untuk satu pesanan atau umum).
- [ ] Lihat rekomendasi di 4.5.

### 7.2 Usher

**US-U01 (P0) Scan QR**
Sebagai usher, saya ingin memindai QR tamu dengan kamera ponsel, agar tamu tercatat hadir dengan cepat.
- [ ] Kamera terbuka otomatis di halaman scan (dengan izin browser).
- [ ] Hasil scan tampil < 1 detik pada koneksi normal: **hijau** (berhasil, nama + kategori + jumlah pendamping), **kuning** (sudah check-in sebelumnya, tampilkan jam pertama), **merah** (kode tidak dikenal / bukan acara ini).
- [ ] Jam kehadiran dicatat otomatis oleh sistem.
- [ ] Ada umpan balik suara/getar **[Asumsi]**.
- [ ] Tersedia pencarian nama manual sebagai cadangan jika QR rusak/tidak terbawa.

**US-U02 (P0) Sekali scan sah**
Sebagai usher, saya ingin sistem menolak QR yang sudah dipakai, agar satu undangan tidak dipakai berkali-kali.
- [ ] Scan kedua menampilkan peringatan "Sudah check-in pukul HH:MM oleh [usher]".
- [ ] Scan kedua tidak mengubah jam check-in pertama.
- [ ] Admin bisa membatalkan check-in (undo) jika salah scan.

**US-U03 (P0) Tamu walk-in**
Sebagai usher, saya ingin mencatat tamu tanpa undangan lewat form singkat, agar semua tamu tetap terdata.
- [ ] Form: nama (wajib), instansi, nomor HP/email, foto selfie (opsional).
- [ ] Bisa diisi oleh usher, atau tamu sendiri lewat QR form umum yang dipajang di meja tamu.
- [ ] Tercatat dengan sumber "walk-in" dan jam otomatis.

**US-U04 (P0) Bekerja saat sinyal buruk**
Sebagai usher, saya ingin tetap bisa memindai saat koneksi putus, agar antrean tidak berhenti.
- [ ] Daftar tamu acara diunduh ke perangkat sebelum acara (mode siap offline).
- [ ] Scan saat offline divalidasi terhadap data lokal dan disimpan di antrean lokal.
- [ ] Indikator status koneksi dan jumlah data belum tersinkron selalu terlihat.
- [ ] Sinkronisasi otomatis saat online kembali; konflik (tamu sama di-scan di dua perangkat) diselesaikan dengan menyimpan jam paling awal.

### 7.3 Klien

**US-K03 (P1) Memilih paket**
Sebagai klien, saya ingin melihat dan membandingkan paket, agar bisa memilih yang sesuai jumlah tamu dan kebutuhan.
- [ ] Katalog menampilkan nama, kuota undangan, fasilitas, dan harga paket aktif.
- [ ] Tombol "Pesan" membuka form pemesanan dengan paket terpilih.

**US-K04 (P1) Mengisi form pemesanan**
Sebagai klien, saya ingin mengisi data pesanan dan acara secara online, agar tidak perlu mengirim data berkali-kali lewat chat.
- [ ] Data pemesan: nama, nomor WhatsApp, email.
- [ ] Data acara: jenis, nama acara/nama mempelai, tanggal & jam (bisa beberapa sesi), lokasi + link peta, catatan tema/permintaan khusus, unggah foto untuk undangan.
- [ ] **Pilih template undangan** dari katalog (dengan contoh tampilan); desain kustom tidak tersedia.
- [ ] Menyetujui syarat layanan, termasuk: DP 50% tidak dikembalikan bila klien membatalkan, dan hasil buku tamu ditahan sampai lunas.
- [ ] Draf tersimpan otomatis sehingga bisa dilanjutkan nanti.

**US-K05 (P1) Mengisi daftar tamu**
Sebagai klien, saya ingin mengunggah atau mengetik daftar tamu, agar Digivit bisa membuat undangan pribadi.
- [ ] Unggah Excel dari template yang disediakan atau isi manual per baris.
- [ ] Validasi yang sama dengan impor admin (nama wajib, format nomor, duplikat).
- [ ] Jumlah tamu dibandingkan dengan kuota paket; bila lebih, tampil peringatan (aturan lanjutnya masih terbuka).

**US-K06 (P1) Membayar**
Sebagai klien, saya ingin membayar DP dan pelunasan lewat sistem, agar booking saya terkunci dan pembayaran tercatat.
- [ ] Ringkasan tagihan: paket, fasilitas tambahan bila ada, total, DP 50%, sisa, dan jatuh tempo pelunasan.
- [ ] Bayar **DP 50% dari harga paket** untuk mengunci booking, lalu pelunasan dengan jatuh tempo H-1 (batas akhir H+1).
- [ ] Unduh invoice DP dan invoice pelunasan (PDF).
- [ ] Pilihan saluran: Midtrans (otomatis) atau QRIS statis + unggah bukti (diverifikasi admin).
- [ ] Klien melihat status pembayaran: belum bayar, DP, lunas (dan "menunggu verifikasi" untuk QRIS statis).
- [ ] Klien menerima pengingat pelunasan.

**US-K07 (P1) Memantau status pesanan**
Sebagai klien, saya ingin tahu pesanan saya sedang di tahap mana, agar tidak perlu bertanya terus.
- [ ] Halaman status menampilkan tahap saat ini dan riwayatnya (lihat 4.3).
- [ ] Bila diminta revisi, catatan admin terlihat dan form bisa diperbaiki.

**US-K08 (P1) Menyetujui pratinjau undangan (wajib)**
Sebagai klien, saya ingin melihat dan menyetujui undangan sebelum disebar, agar tidak ada kesalahan nama atau jadwal.
- [ ] Link pratinjau, tombol "Setuju" dan "Minta revisi" (dengan catatan).
- [ ] Broadcast tidak bisa dikirim sebelum klien menyetujui.
- [ ] Batas jumlah revisi gratis **[Pertanyaan Terbuka]**.

**US-K01 (P0) Pantau kehadiran**
Sebagai klien, saya ingin membuka link dan melihat siapa saja yang sudah hadir, agar bisa memantau acara.
- [ ] Tanpa login; cukup link (dan PIN jika diaktifkan).
- [ ] Menampilkan angka ringkasan (diundang, hadir, walk-in) dan daftar hadir terbaru di atas.
- [ ] Pencarian nama.
- [ ] Ter-update otomatis.

**US-K02 (P1) Unduh laporan**
Sebagai klien, saya ingin mengunduh laporan akhir, agar punya arsip.
- [ ] Tombol unduh PDF/Excel jika diizinkan admin.

### 7.4 Tamu

**US-T01 (P1) Membuka undangan**
Sebagai tamu, saya ingin membuka undangan dari link tanpa install aplikasi atau membuat akun.
- [ ] Halaman terbuka cepat di ponsel (lihat target performa).
- [ ] Menampilkan nama tamu, detail acara, peta, dan tombol RSVP.

**US-T02 (P1) RSVP dan dapat QR**
Sebagai tamu, saya ingin konfirmasi kehadiran dan mendapat QR, agar bisa masuk dengan cepat.
- [ ] Pilihan hadir/tidak hadir + jumlah pendamping (dibatasi kuota per tamu).
- [ ] QR **langsung tampil** di link pribadi tamu (tanpa harus RSVP dulu) dan bisa disimpan sebagai gambar.
- [ ] QR selalu bisa dibuka kembali lewat link yang sama.
- [ ] RSVP bisa diubah sampai batas waktu yang ditentukan admin.

**US-T03 (P0) Halaman terima kasih**
Sebagai tamu, saya ingin melihat konfirmasi setelah check-in/mengisi form, agar tahu saya sudah tercatat.
- [ ] Menampilkan "Terima kasih, [Nama]", nama acara, dan jam kunjungan otomatis (format `HH:MM WIB` sesuai zona waktu acara).
- [ ] Untuk walk-in: tampil di perangkat tempat form diisi. Untuk scan QR: tampil di layar usher dan, jika tamu membuka link undangannya, status berubah menjadi "Sudah hadir pukul HH:MM".

**US-T04 (P0) Persetujuan data**
Sebagai tamu, saya ingin tahu untuk apa data dan foto saya dipakai, agar saya merasa aman.
- [ ] Form menampilkan pemberitahuan singkat penggunaan data + checkbox persetujuan (wajib jika mengunggah foto).

## 8. Kebutuhan Fungsional per Modul

### M1. Autentikasi & Otorisasi
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-AUTH-01 | Login admin dengan email + kata sandi; reset kata sandi via email | P0 |
| F-AUTH-02 | Akses usher lewat link + PIN per acara, terikat ke acara tertentu dan masa berlaku; PIN dibatasi percobaan salahnya | P0 |
| F-AUTH-03 | Akses klien lewat token link (read-only), bisa dicabut | P0 |
| F-AUTH-04 | Akses tamu lewat kode unik di link (tanpa akun) | P0 |
| F-AUTH-05 | Otorisasi di level database (Row Level Security) per acara | P0 |
| F-AUTH-06 | Struktur data sudah menyertakan `vendor_id` agar siap multi-vendor | P0 |
| F-AUTH-07 | Beberapa akun admin dalam satu vendor (staf) | P2 |

### M2. Manajemen Acara
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-EVT-01 | CRUD acara: nama, jenis, tanggal/jam mulai-selesai, zona waktu, lokasi, link peta, nama klien, kontak klien | P0 |
| F-EVT-02 | Status acara: draf, aktif, selesai, diarsipkan | P0 |
| F-EVT-03 | Pengaturan acara: kuota pendamping default, wajib/tidak foto walk-in, aktif/tidaknya form walk-in mandiri | P0 |
| F-EVT-04 | Duplikasi acara (salin pengaturan tanpa tamu) | P1 |
| F-EVT-05 | Kategori tamu per acara (mis. VIP, Keluarga, Rekan Kerja) dengan warna label | P0 |

### M3. Manajemen Tamu
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-GST-01 | Impor Excel/CSV dengan validasi dan pratinjau | P0 |
| F-GST-02 | Tambah/edit/hapus manual | P0 |
| F-GST-03 | Deteksi duplikat (no HP/email sama dalam satu acara) | P0 |
| F-GST-04 | Pembuatan kode unik acak per tamu (≥ 10 karakter, alfabet aman, tidak berurutan) | P0 |
| F-GST-05 | Generate & unduh QR (PNG); unduh massal ZIP | P0 / P1 |
| F-GST-06 | Salin link & tombol `wa.me` dengan template pesan | P0 |
| F-GST-07 | Regenerate kode (invalidasi kode lama) | P0 |
| F-GST-08 | Pencarian & filter (nama, instansi, HP, kategori, status RSVP, status hadir, sumber, rentang waktu) | P0 |

### M4. Check-in (Scan QR)
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-CHK-01 | Pemindai QR berbasis kamera browser (mendukung kamera belakang ponsel) | P0 |
| F-CHK-02 | Validasi: kode ada, milik acara ini, belum check-in | P0 |
| F-CHK-03 | Catat waktu check-in dari server (atau waktu perangkat saat offline, ditandai) | P0 |
| F-CHK-04 | Tampilan hasil hijau/kuning/merah layar penuh, auto-reset untuk scan berikutnya | P0 |
| F-CHK-05 | Cari nama manual sebagai cadangan | P0 |
| F-CHK-06 | Batalkan check-in (oleh admin), tercatat di log | P0 |
| F-CHK-07 | Mode offline: cache daftar tamu, antrean lokal, sinkron otomatis | P0 |
| F-CHK-08 | Input jumlah pendamping yang benar-benar hadir saat scan | P1 |
| F-CHK-09 | Dukungan scanner QR eksternal (USB/Bluetooth yang berperilaku sebagai keyboard) | P2 |

### M5. Form Tamu (Walk-in) & Halaman Terima Kasih
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-FRM-01 | Form: nama (wajib), instansi, nomor HP/email (minimal salah satu **[Asumsi]**), foto selfie opsional | P0 |
| F-FRM-02 | Ambil foto langsung dari kamera depan; kompresi di sisi klien (mis. maks 1080px, < 300 KB) | P0 |
| F-FRM-03 | Mode "kiosk": tablet di meja tamu, form kembali kosong setelah submit | P0 |
| F-FRM-04 | Link/QR form walk-in umum per acara yang bisa dipajang | P0 |
| F-FRM-05 | Proteksi spam pada form publik (rate limit, honeypot/captcha ringan) | P0 |
| F-FRM-06 | Halaman terima kasih: nama, nama acara, jam kunjungan otomatis | P0 |
| F-FRM-07 | Checkbox persetujuan penggunaan data/foto | P0 |

### M6. Dashboard & Laporan
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-RPT-01 | Ringkasan per acara: diundang, RSVP hadir, check-in, walk-in, belum hadir | P0 |
| F-RPT-02 | Daftar real-time kedatangan terbaru | P0 |
| F-RPT-03 | Ekspor Excel (.xlsx) sesuai filter | P0 |
| F-RPT-04 | Ekspor PDF dengan kop acara dan ringkasan | P0 |
| F-RPT-05 | Foto selfie di laporan PDF (opsional) | P1 |
| F-RPT-06 | Grafik kedatangan per jam, statistik antar acara | P2 |

### M7. Akses Klien
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-CLT-01 | Link read-only per acara dengan token acak (tetap ada untuk pihak lain yang ditunjuk klien, mis. panitia) | P0 |
| F-CLT-05 | Pemantauan kehadiran juga tersedia di portal klien setelah pesanan aktif | P1 |
| F-CLT-02 | Ringkasan + daftar hadir real-time + cari | P0 |
| F-CLT-03 | PIN opsional, unduh laporan opsional | P1 |
| F-CLT-04 | Admin mengatur kolom yang boleh dilihat klien (mis. sembunyikan no HP) | P1 |

### M8. Template Undangan Online
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-INV-01 | 3 sampai 5 template tetap, responsif mobile | P1 |
| F-INV-02 | Kustomisasi: teks, warna utama/aksen, foto sampul & galeri, link peta, jadwal sesi (akad/resepsi) | P1 |
| F-INV-03 | Pratinjau, status draf/terbit | P1 |
| F-INV-04 | Personalisasi "Kepada Yth. [Nama Tamu]" dari link unik | P1 |
| F-INV-05 | Musik latar | P2 **[perlu keputusan, terkait hak cipta]** |
| F-INV-06 | Meta tag pratinjau link (Open Graph) agar tampil bagus saat dibagikan di WhatsApp | P1 |
| F-INV-07 | Isi undangan otomatis terisi dari data form pemesanan (nama, tanggal, lokasi, foto) | P1 |
| F-INV-08 | Desain kustom / template baru untuk permintaan khusus (fitur lanjutan, lihat 4.5) | Backlog |

### M9. RSVP
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-RSV-01 | Pilihan hadir/tidak hadir, jumlah pendamping (≤ kuota) | P1 |
| F-RSV-02 | Batas waktu RSVP per acara | P1 |
| F-RSV-03 | Setelah RSVP hadir, tampilkan QR + tombol simpan gambar | P1 |
| F-RSV-04 | Ucapan/doa tamu | P2 |

### M11. Paket Layanan
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-PKG-01 | CRUD paket: nama, deskripsi, kuota undangan, fasilitas, harga, aktif/nonaktif, urutan tampil | P1 |
| F-PKG-02 | Fasilitas tambahan (add-on) yang bisa dipilih terpisah **[Pertanyaan Terbuka]** | P2 |
| F-PKG-03 | Katalog paket publik dengan tombol pesan | P1 |
| F-PKG-04 | Snapshot paket (nama, kuota, harga) disimpan di pesanan saat dipesan | P1 |
| F-PKG-05 | Kuota paket membatasi jumlah tamu di acara (peringatan atau blokir, sesuai keputusan) | P1 |

### M12. Pemesanan & Portal Klien
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-ORD-01 | Form pemesanan multi-langkah: paket, data pemesan, detail acara, tema/foto, daftar tamu, ringkasan | P1 |
| F-ORD-02 | Simpan draf otomatis; lanjutkan lewat link/akun klien | P1 |
| F-ORD-03 | Nomor pesanan unik yang mudah dibaca (mis. `DGV-2612-0001`) **[Asumsi format]** | P1 |
| F-ORD-04 | Status pesanan sesuai 4.3 beserta riwayat perubahan (siapa, kapan, catatan) | P1 |
| F-ORD-05 | Verifikasi admin: setujui, minta revisi, tolak | P1 |
| F-ORD-06 | Pesanan disetujui → acara dan daftar tamu dibuat otomatis | P1 |
| F-ORD-07 | Notifikasi perubahan status ke klien (awal: email + tautan WhatsApp manual) | P1 |
| F-ORD-08 | Persetujuan pratinjau undangan oleh klien (**wajib** sebelum broadcast) | P1 |
| F-ORD-09 | Admin juga bisa membuat pesanan atas nama klien (untuk klien yang tidak mau mengisi sendiri) | P0 |
| F-ORD-10 | Masuk klien: akun email + kata sandi, atau link ajaib/OTP **[Pertanyaan Terbuka]** | P1 |

### M13. Pembayaran
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-PAY-01 | Tagihan per pesanan: total, DP 50%, sisa, jatuh tempo H-1, batas akhir H+1 | P1 |
| F-PAY-02 | DP sebagai tanda jadi; booking terkunci setelah DP terverifikasi | P1 |
| F-PAY-03 | QRIS statis: tampilkan QRIS + nominal, klien unggah bukti, admin verifikasi | P1 |
| F-PAY-04 | **Midtrans** (VA, QRIS dinamis, e-wallet, kartu) dengan webhook terverifikasi | P1 |
| F-PAY-05 | Status pembayaran pesanan: belum bayar, DP, lunas | P1 |
| F-PAY-06 | Pengingat pelunasan otomatis ke klien dan daftar "belum lunas mendekati hari-H" untuk admin | P1 |
| F-PAY-07 | Batas waktu bayar DP; pesanan kedaluwarsa otomatis | P1 |
| F-PAY-08 | **Invoice PDF** untuk DP dan pelunasan: nomor berurutan, rincian, status; unduh di portal dan kirim email | P1 |
| F-PAY-10 | Penahanan hasil buku tamu (daftar hadir klien, laporan, ekspor) bila belum lunas; terbuka otomatis setelah lunas | P1 |
| F-PAY-09 | Pembatalan oleh klien: DP dicatat hangus; persetujuan syarat di form pemesanan | P1 |

### M14. Broadcast Undangan Otomatis
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-BRD-01 | Integrasi layanan pesan WhatsApp resmi (WhatsApp Business Platform/Cloud API langsung atau lewat penyedia/BSP) | P1 |
| F-BRD-02 | Kelola template pesan (harus disetujui Meta sebelum dipakai) dengan variabel nama, link pribadi, acara, tanggal | P1 |
| F-BRD-03 | Kirim massal otomatis sekarang atau terjadwal, dengan antrean dan pembatasan laju sesuai batas penyedia | P1 |
| F-BRD-04 | Status per penerima dari webhook penyedia: antre, terkirim, diterima, dibaca, gagal | P1 |
| F-BRD-05 | Kirim ulang untuk yang gagal; kirim susulan untuk tamu baru | P1 |
| F-BRD-06 | Link pribadi tamu membuka undangan yang **langsung menampilkan QR** tamu | P1 |
| F-BRD-07 | Validasi & normalisasi nomor WhatsApp (format `62…`) sebelum kirim | P1 |
| F-BRD-08 | Pengingat otomatis ke tamu (mis. H-1) | P1 |
| F-BRD-09 | Pencatatan biaya pesan per acara (untuk dihitung ke harga paket) | P1 |
| F-BRD-10 | Cadangan: tombol `wa.me` per tamu dan ekspor CSV | P1 |
| F-BRD-11 | Email sebagai kanal cadangan (tamu tanpa WhatsApp atau gagal kirim) **[Usulan]** | P1 |

### M10. Fitur Tahap Lanjut
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-ADV-01 | Multi-vendor (tenant), pendaftaran vendor, paket langganan (**tidak direncanakan**, hanya bila arah bisnis berubah) | Backlog |
| F-ADV-03 | Statistik & analitik | P2 |
| F-ADV-04 | Log audit lengkap per aksi admin | P2 |

## 9. Kebutuhan Non-Fungsional

### 9.1 Keamanan
- Seluruh lalu lintas melalui HTTPS.
- Kata sandi di-hash (dikelola penyedia auth, mis. Supabase Auth).
- Row Level Security di database: admin hanya melihat data `vendor_id`-nya; usher hanya acara yang ditugaskan; token klien hanya acara terkait.
- Kode tamu dan token klien dibuat dengan generator acak kriptografis; panjang cukup untuk mencegah tebakan (≥ 10 karakter untuk kode tamu, ≥ 24 karakter untuk token klien) **[Asumsi]**.
- Rate limiting pada endpoint publik (validasi kode, form walk-in, RSVP) untuk mencegah brute force dan spam.
- Validasi input di sisi server; sanitasi teks template undangan untuk mencegah XSS.
- Kunci rahasia (service key) hanya di server, tidak pernah dikirim ke browser.
- Pencatatan aksi sensitif: hapus tamu, batalkan check-in, regenerate kode, cabut akses, ubah status pesanan, konfirmasi pembayaran.
- Pembayaran: sistem **tidak menyimpan data kartu**; webhook gateway diverifikasi tanda tangannya dan diproses idempoten. Bukti bayar QRIS statis disimpan di storage privat.
- Broadcast: token API layanan pesan hanya di server; webhook status pesan diverifikasi; pesan hanya dikirim ke nomor tamu milik acara terkait. Hanya admin yang bisa mengubah status pembayaran manual.
- Klien hanya bisa melihat pesanan dan acaranya sendiri (RLS berdasarkan `client_id`).

### 9.2 Privasi Data Tamu & Foto
- Mengacu pada **UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)**. Dalam praktiknya klien/vendor bertindak sebagai pengendali data dan platform sebagai pemroses; perlu dikonfirmasi dengan penasihat hukum **[Pertanyaan Terbuka]**.
- Pengumpulan data minimal: hanya nama, instansi, kontak, foto opsional.
- Nomor WhatsApp tamu diserahkan oleh klien untuk dikirimi undangan; klien menyatakan di form pemesanan bahwa ia berhak membagikan nomor tersebut untuk keperluan undangan **[Usulan]**. Nomor tidak dipakai untuk promosi Digivit.
- Persetujuan eksplisit sebelum mengunggah foto; tujuan penggunaan dijelaskan singkat.
- Foto disimpan di bucket **privat**; diakses lewat signed URL berumur pendek, bukan URL publik.
- Nomor HP/email disamarkan sebagian di tampilan klien (mis. `0812****789`) kecuali admin mengizinkan.
- Kebijakan retensi: data tamu dan foto dihapus otomatis setelah periode tertentu pasca-acara **[Asumsi: 90 hari, bisa diatur]**; admin bisa menghapus lebih awal.
- Tamu dapat meminta penghapusan data (melalui vendor).
- Halaman kebijakan privasi tersedia di setiap form publik.

### 9.3 Performa
- Halaman undangan dan form walk-in: tampil pertama (LCP) < 2,5 detik di 4G **[Asumsi]**.
- Respons scan (online) < 1 detik dari QR terbaca sampai hasil tampil.
- Mendukung acara hingga **[Asumsi]** 2.000 tamu dan 5 perangkat usher bersamaan tanpa penurunan berarti.
- Lonjakan check-in: puncak **[Asumsi]** 30 sampai 60 check-in/menit per acara.
- Ekspor 2.000 baris Excel < 10 detik; PDF < 20 detik.
- Foto dikompresi di perangkat sebelum diunggah.

### 9.4 Offline & Koneksi Buruk Saat Scan
- Halaman scan dibuat sebagai **PWA** dengan service worker sehingga bisa dibuka tanpa internet setelah pernah dimuat.
- Tombol "Siapkan mode offline" mengunduh daftar tamu acara (kode, nama, kategori, status) ke IndexedDB. Hanya data minimal yang disimpan di perangkat.
- Saat offline:
  - Validasi QR dilakukan terhadap data lokal.
  - Check-in disimpan ke antrean lokal dengan waktu perangkat dan ID perangkat.
  - Walk-in (termasuk foto) disimpan lokal dan diunggah saat online.
- Saat online kembali: sinkron otomatis, idempoten (setiap check-in memiliki ID unik klien agar tidak dobel).
- Aturan konflik: jika satu tamu di-check-in di dua perangkat saat offline, jam paling awal dianggap sah, yang lain dicatat sebagai duplikat.
- Keterbatasan yang diterima: saat offline, perangkat A tidak tahu scan di perangkat B, sehingga QR yang sama bisa lolos dua kali di dua pintu berbeda. Mitigasi: dalam keadaan offline, satu pintu disarankan satu perangkat, dan laporan menandai duplikat.
- Data lokal dihapus dari perangkat setelah sinkron dan acara selesai.

### 9.5 Akses Mobile & Kompatibilitas
- Mobile-first untuk halaman tamu, usher, dan klien; panel admin responsif (dioptimalkan desktop, tetap bisa dipakai di ponsel).
- Didukung: Chrome Android dan Safari iOS versi 2 tahun terakhir **[Asumsi]**; Chrome/Edge/Safari desktop terbaru.
- Akses kamera memerlukan HTTPS dan izin pengguna; sediakan panduan bila izin ditolak.
- Ukuran tombol dan huruf ramah pengguna lanjut usia (minimal 16px, area sentuh ≥ 44px).

### 9.6 Keandalan & Operasional
- Ketersediaan target **[Asumsi]** 99,5% terutama di jam acara.
- Backup database harian (fitur penyedia).
- Monitoring error (mis. Sentry) dan log server.
- Zona waktu: disimpan dalam UTC, ditampilkan sesuai zona waktu acara (WIB/WITA/WIT).

### 9.7 Bahasa & Aksesibilitas
- Antarmuka Bahasa Indonesia; teks undangan bisa diisi bahasa apa pun.
- Kontras warna memenuhi WCAG AA pada template bawaan.

## 10. Alur Pengguna

### 10.1 Alur Utama (End-to-End)

```mermaid
flowchart TD
    O1[Klien pilih paket & isi form pesanan<br/>+ daftar tamu + bayar] --> O2{Admin verifikasi}
    O2 -- Revisi --> O1
    O2 -- Setuju --> B
    A[Admin login] --> B[Buat acara<br/>otomatis dari pesanan atau manual]
    B --> C[Pilih template undangan & isi konten]
    C --> D[Impor daftar tamu Excel / input manual]
    D --> E[Sistem buat kode, link & QR unik per tamu]
    E --> F[Sistem kirim undangan otomatis<br/>link pribadi + QR via WhatsApp]
    F --> G[Tamu buka undangan & RSVP]
    G --> H[Tamu dapat QR]
    H --> I[Hari-H: usher scan QR]
    I --> J{Valid?}
    J -- Ya, belum check-in --> K[Tercatat hadir + jam otomatis]
    J -- Sudah check-in --> L[Peringatan: sudah masuk pukul HH:MM]
    J -- Tidak dikenal --> M[Cari nama manual / form walk-in]
    M --> K
    K --> N[Halaman/notifikasi terima kasih]
    K --> O[Dashboard admin & link klien ter-update real-time]
    O --> P[Setelah acara: admin ekspor Excel/PDF]
```

> Catatan tahap 1: langkah C, G, dan H (undangan online + RSVP) belum ada. Tamu menerima link berisi QR saja (halaman QR sederhana), atau QR dicetak/dikirim sebagai gambar.

### 10.2 Alur Persiapan Acara (Admin)
1. Login → Dashboard → "Acara Baru".
2. Isi detail acara → Simpan (status draf).
3. Tab "Tamu" → Unduh template Excel → Unggah → Pratinjau & perbaiki → Simpan.
4. Tab "Undangan" (tahap 2) → Pilih template → Isi teks/warna/foto → Pratinjau → Terbitkan.
5. Tab "Bagikan" → Salin link per tamu / unduh QR / buka `wa.me`.
6. Tab "Tim" → Buat akses usher → Kirim link/akses ke usher.
7. Tab "Klien" → Buat link lihat-saja → Kirim ke klien.
8. Ubah status acara menjadi "Aktif".

### 10.3 Alur Hari-H (Usher)
1. Buka link/akses usher → masuk ke halaman scan acara.
2. Tekan "Siapkan mode offline" (unduh data tamu).
3. Tamu menunjukkan QR → kamera memindai → hasil hijau/kuning/merah.
4. Hijau: persilakan masuk (konfirmasi jumlah pendamping jika diaktifkan).
5. Kuning: cek ke tamu; jika salah, hubungi admin untuk koreksi.
6. Merah atau tamu tanpa QR: cari nama manual; bila tidak ada, isi form walk-in.
7. Pantau indikator sinkron; pastikan semua data tersinkron sebelum meninggalkan lokasi.

### 10.4 Alur Tamu Walk-in Mandiri (Kiosk/QR Meja)
1. Tamu memindai QR form umum di meja atau menggunakan tablet kiosk.
2. Isi nama, instansi, kontak, ambil selfie (opsional), centang persetujuan.
3. Kirim → halaman terima kasih dengan jam kunjungan → (kiosk) kembali ke form kosong setelah beberapa detik.

### 10.5 Alur Klien
**Sebelum acara (pemesanan, tahap 2):**
1. Klien menerima link pemesanan dari Digivit setelah konsultasi (langkah 1 dan 2 manual).
2. Melihat katalog, memilih paket, mengisi form pemesanan dan daftar tamu.
3. Membayar DP (gateway atau QRIS statis + unggah bukti) sebagai tanda jadi booking, lalu menunggu verifikasi.
4. Memperbaiki data jika diminta revisi.
5. Menyetujui pratinjau undangan (wajib sebelum dikirim).
6. Menerima kabar bahwa undangan sudah dikirim otomatis oleh sistem dan memantau status kirimnya.
7. Melunasi (jatuh tempo H-1, batas akhir H+1). Bila belum lunas, hasil buku tamu ditahan sampai pembayaran terverifikasi.

**Saat dan setelah acara:**
1. Klien membuka portal atau link dari Digivit (masukkan PIN jika diaktifkan).
2. Melihat ringkasan dan daftar hadir real-time; mencari nama tamu.
3. Setelah acara, mengunduh laporan (jika diizinkan).

## 11. Model Data / Entitas

### 11.1 Diagram Relasi

```mermaid
erDiagram
    VENDOR ||--o{ ADMIN_USER : memiliki
    VENDOR ||--o{ EVENT : mengelola
    VENDOR ||--o{ INVITATION_TEMPLATE : "punya (bawaan sistem)"
    EVENT ||--o{ GUEST_CATEGORY : memiliki
    EVENT ||--o{ GUEST : memiliki
    EVENT ||--o| INVITATION : memiliki
    EVENT ||--o{ USHER_ACCESS : menugaskan
    EVENT ||--o{ CLIENT_ACCESS : membagikan
    EVENT ||--o{ CHECKIN : mencatat
    GUEST ||--o| RSVP : merespons
    GUEST ||--o{ CHECKIN : "check-in (1 sah)"
    GUEST_CATEGORY ||--o{ GUEST : mengelompokkan
    INVITATION_TEMPLATE ||--o{ INVITATION : dipakai
    USHER_ACCESS ||--o{ CHECKIN : melakukan
    VENDOR ||--o{ PACKAGE : menawarkan
    VENDOR ||--o{ CLIENT : melayani
    CLIENT ||--o{ ORDER : membuat
    PACKAGE ||--o{ ORDER : dipilih
    ORDER ||--o| EVENT : menghasilkan
    ORDER ||--o{ PAYMENT : dibayar
    ORDER ||--o{ INVOICE : ditagih
    ORDER ||--o{ ORDER_STATUS_LOG : riwayat
    EVENT ||--o{ BROADCAST : mengirim
    BROADCAST ||--o{ BROADCAST_RECIPIENT : berisi
    GUEST ||--o{ BROADCAST_RECIPIENT : menerima
```

### 11.2 Detail Entitas

**vendors**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| name | text | Nama vendor |
| created_at | timestamptz | |

**admin_users**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | = id user di sistem auth |
| vendor_id | uuid FK | |
| name, email | text | |
| role | enum(owner, staff) | staff untuk tahap 3 |

**events**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| vendor_id | uuid FK | |
| name | text | |
| type | enum(formal, wedding, other) | |
| starts_at, ends_at | timestamptz | |
| timezone | text | mis. `Asia/Jakarta` |
| venue_name, venue_address, map_url | text | |
| client_name, client_contact | text | |
| status | enum(draft, active, finished, archived) | |
| settings | jsonb | kuota pendamping default, foto wajib, walk-in mandiri aktif, retensi data, dll. |
| walkin_token | text unik | untuk link/QR form walk-in umum |
| created_at, updated_at | timestamptz | |

**guest_categories**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| event_id | uuid FK | |
| name | text | VIP, Keluarga, dll. |
| color | text | |

**guests**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| event_id | uuid FK | |
| category_id | uuid FK null | |
| code | text unik | kode acak untuk link & QR |
| name | text | |
| institution | text null | |
| phone | text null | dinormalisasi ke format `62…` |
| email | text null | |
| max_companions | int | kuota pendamping |
| source | enum(invited, walkin) | |
| photo_path | text null | path di storage privat |
| consent_at | timestamptz null | waktu persetujuan data |
| notes | text null | |
| created_at, updated_at | timestamptz | |

**rsvps** (tahap 2)
| Kolom | Tipe | Keterangan |
|---|---|---|
| guest_id | uuid PK/FK | satu RSVP per tamu (bisa diubah) |
| status | enum(pending, attending, not_attending) | |
| companions | int | |
| message | text null | ucapan (tahap 3) |
| responded_at | timestamptz | |

**checkins**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | dibuat di perangkat (untuk idempotensi offline) |
| event_id | uuid FK | |
| guest_id | uuid FK | |
| usher_access_id | uuid FK null | null jika walk-in mandiri |
| checked_in_at | timestamptz | waktu kejadian |
| recorded_at | timestamptz | waktu diterima server |
| method | enum(qr, manual_search, walkin_form) | |
| companions_present | int null | |
| device_id | text | |
| was_offline | boolean | |
| status | enum(valid, duplicate, cancelled) | hanya satu `valid` per tamu (unique partial index) |
| cancelled_by, cancelled_at | | untuk undo |

**usher_access**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| event_id | uuid FK | |
| label | text | mis. "Pintu Utara - Dimas" |
| token / pin_hash | text | tergantung keputusan mekanisme akses |
| valid_from, valid_until | timestamptz | |
| revoked_at | timestamptz null | |

**client_access**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| event_id | uuid FK | |
| token | text unik | |
| pin_hash | text null | |
| can_download | boolean | |
| visible_fields | jsonb | kolom yang boleh dilihat |
| revoked_at | timestamptz null | |

**invitation_templates** (tahap 2)
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | text PK | mis. `wedding-classic` |
| parent_template_id | text null | untuk varian tema (opsional, tahap 3) |
| is_custom | boolean | template khusus satu klien |
| name | text | |
| category | enum(wedding, formal, general) | |
| schema | jsonb | daftar field yang bisa diubah |
| preview_image | text | |

**invitations** (tahap 2)
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| event_id | uuid FK unik | |
| template_id | text FK | |
| content | jsonb | teks, warna, foto, jadwal sesi |
| rsvp_deadline | timestamptz null | |
| status | enum(draft, published) | |
| published_at | timestamptz null | |

**packages**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| vendor_id | uuid FK | |
| name, description | text | |
| max_invites | int | kuota jumlah undangan |
| features | jsonb | daftar fasilitas pendukung |
| price | numeric | diisi admin, tidak ditetapkan di PRD |
| is_active | boolean | |
| sort_order | int | |

**clients**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | = id user auth bila klien punya akun |
| vendor_id | uuid FK | |
| name | text | |
| phone, email | text | |
| created_at | timestamptz | |

**orders**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| order_number | text unik | mis. `DGV-2612-0001` |
| vendor_id, client_id | uuid FK | |
| package_id | uuid FK | |
| package_snapshot | jsonb | nama, kuota, fasilitas, harga saat dipesan |
| addons | jsonb | fasilitas tambahan **[bila ada]** |
| total_amount | numeric | |
| event_details | jsonb | data acara dari form (jenis, nama, sesi, lokasi, tema, catatan) |
| requested_template_id | text null | bila klien memilih template |
| draft_guests | jsonb / tabel terpisah | daftar tamu sebelum diverifikasi |
| status | enum (lihat 4.3) | status pesanan |
| payment_status | enum(unpaid, dp, paid) | belum bayar / DP / lunas |
| dp_amount | numeric | 50% × harga paket |
| results_locked | boolean | true bila acara selesai tetapi belum lunas |
| event_id | uuid FK null | terisi setelah disetujui |
| payment_due_at | timestamptz null | |
| admin_notes | text null | |
| created_at, updated_at | timestamptz | |

**order_status_logs**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | bigint PK | |
| order_id | uuid FK | |
| from_status, to_status | text | |
| actor | text | admin/klien/sistem |
| note | text null | alasan revisi/penolakan |
| created_at | timestamptz | |

**payments**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| order_id | uuid FK | |
| type | enum(dp, settlement) | DP atau pelunasan |
| method | enum(qris_static, gateway) | |
| amount | numeric | |
| due_at | timestamptz | pelunasan: H-1 acara (batas akhir H+1) |
| proof_path | text null | bukti bayar QRIS statis (storage privat) |
| gateway_ref | text null | ID transaksi gateway |
| status | enum(pending, awaiting_verification, paid, rejected, expired, refunded) | |
| confirmed_by, confirmed_at | | admin yang mengonfirmasi |
| created_at | timestamptz | |

**invoices**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| invoice_number | text unik | berurutan, format `INV/DGV/YYYY/MM/NNNN`, mis. `INV/DGV/2026/12/0001` **[Diputuskan founder 2026-12-05]** |
| order_id | uuid FK | |
| payment_id | uuid FK null | pembayaran yang melunasi invoice |
| type | enum(dp, settlement) | |
| items | jsonb | rincian paket/add-on |
| amount | numeric | |
| due_at | timestamptz | |
| status | enum(unpaid, paid, void) | |
| pdf_path | text | storage privat |
| issued_at, paid_at | timestamptz | |

**broadcasts**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| event_id | uuid FK | |
| channel | enum(whatsapp_api, whatsapp_manual, email) | otomatis = whatsapp_api |
| provider_template_name | text | nama template yang disetujui penyedia |
| variables | jsonb | pemetaan variabel |
| scheduled_at | timestamptz null | |
| status | enum(draft, scheduled, sending, done) | |
| created_by, created_at | | |

**broadcast_recipients**
| Kolom | Tipe | Keterangan |
|---|---|---|
| broadcast_id | uuid FK | |
| guest_id | uuid FK | |
| status | enum(queued, sent, delivered, read, failed) | dari webhook penyedia |
| provider_message_id | text null | |
| error | text null | alasan gagal |
| cost | numeric null | biaya pesan bila tersedia |
| sent_at | timestamptz null | |

**audit_logs**
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | bigint PK | |
| event_id | uuid | |
| actor | text | admin/usher id |
| action | text | delete_guest, cancel_checkin, regenerate_code, revoke_access, dll. |
| payload | jsonb | |
| created_at | timestamptz | |

## 12. Daftar Halaman / Layar

### 12.1 Admin (`/admin/...`)
| # | Halaman | Isi utama | Tahap |
|---|---|---|---|
| A1 | Login / Lupa kata sandi | Form email + kata sandi | 1 |
| A2 | Dashboard | Daftar acara (aktif, mendatang, selesai), tombol acara baru | 1 |
| A3 | Form Acara | Buat/edit detail & pengaturan acara | 1 |
| A4 | Detail Acara: Ringkasan | Angka kehadiran, kedatangan terbaru (real-time) | 1 |
| A5 | Detail Acara: Tamu | Tabel tamu, cari, filter, tambah, edit, hapus, kategori | 1 |
| A6 | Impor Tamu | Unggah, pratinjau, validasi, konfirmasi | 1 |
| A7 | Detail Acara: Bagikan | Link & QR per tamu, `wa.me`, unduh massal | 1 |
| A8 | Detail Acara: Tim (Usher) | Buat/cabut akses usher | 1 |
| A9 | Detail Acara: Klien | Buat/cabut link klien, pengaturan visibilitas | 1 |
| A10 | Detail Acara: Laporan | Ekspor Excel/PDF, opsi foto | 1 |
| A11 | Detail Acara: Undangan | Pilih template, editor isi, pratinjau, terbitkan | 2 |
| A12 | Detail Acara: RSVP | Ringkasan dan daftar respons | 2 |
| A13 | Pengaturan Akun | Profil, ganti kata sandi, data vendor, info rekening pembayaran | 1 |
| A14 | Paket | Daftar & form paket layanan | 2 |
| A15 | Pesanan | Daftar pesanan, filter status/tanggal, penanda pesanan baru | 2 |
| A16 | Detail Pesanan & Verifikasi | Data pemesan, acara, daftar tamu tervalidasi, pembayaran, riwayat status, aksi setujui/revisi/tolak | 2 |
| A17 | Detail Acara: Broadcast | Pilih template pesan, kirim/jadwalkan, progres & status per tamu, kirim ulang, cadangan `wa.me`/CSV | 2 |
| A19 | Pembayaran | Antrean verifikasi QRIS statis, pesanan belum lunas mendekati hari-H | 2 |
| A18 | Template & Varian Tema | Kelola template, duplikasi jadi varian (opsional) | 3 |

### 12.2 Usher (`/u/...`)
| # | Halaman | Isi utama | Tahap |
|---|---|---|---|
| U1 | Masuk Usher | Buka link akses acara, masukkan PIN | 1 |
| U2 | Scan | Kamera, hasil hijau/kuning/merah, indikator online/sinkron, tombol cari & walk-in | 1 |
| U3 | Cari Tamu | Pencarian nama untuk check-in manual | 1 |
| U4 | Form Walk-in (oleh usher) | Form singkat + kamera selfie | 1 |

### 12.3 Klien (portal `/klien/...` dan link `/c/[token]`)
| # | Halaman | Isi utama | Tahap |
|---|---|---|---|
| C3 | Katalog Paket (publik) | Daftar paket, fasilitas, harga, tombol pesan & kontak | 2 |
| C4 | Masuk Klien | Akun atau link/OTP (belum diputuskan) | 2 |
| C5 | Form Pemesanan | Multi-langkah: paket, pemesan, acara, tema/foto, ringkasan | 2 |
| C6 | Daftar Tamu Pesanan | Unggah Excel / isi manual, validasi, cek kuota | 2 |
| C7 | Pembayaran | Tagihan DP 50% & pelunasan, bayar via Midtrans atau QRIS statis + bukti, unduh invoice, status belum bayar/DP/lunas | 2 |
| C10 | Status Undangan | Ringkasan status kirim undangan ke tamu | 2 |
| C11 | Hasil Ditahan | Pesan bahwa hasil buku tamu terbuka setelah lunas + tombol bayar | 2 |
| C8 | Status Pesanan | Tahap saat ini, riwayat, catatan revisi | 2 |
| C9 | Pratinjau Undangan | Lihat, setujui (wajib), minta revisi | 2 |
| C1 | Pantau Kehadiran | Ringkasan, daftar hadir real-time, cari | 1 |
| C2 | Unduh Laporan | Tombol PDF/Excel | 2 |

### 12.4 Tamu (publik)
| # | Halaman | Isi utama | Tahap |
|---|---|---|---|
| T1 | Halaman QR Tamu (`/g/[kode]`) | Nama, detail acara, QR, status hadir | 1 |
| T2 | Undangan Online (`/i/[slug]?to=[kode]`) | Template undangan + personalisasi | 2 |
| T3 | RSVP | Form hadir/tidak + pendamping, lalu QR | 2 |
| T4 | Form Tamu Walk-in (`/w/[walkin_token]`) | Form + selfie + persetujuan; mode kiosk | 1 |
| T5 | Terima Kasih | Nama, acara, jam kunjungan | 1 |
| T6 | Kebijakan Privasi | Penjelasan penggunaan data | 1 |
| T7 | Error/Link Tidak Valid | Pesan ramah + kontak vendor | 1 |

## 13. Rekomendasi Teknologi

| Lapisan | Rekomendasi | Alasan |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Satu basis kode untuk panel admin, halaman publik (undangan butuh SSR/SEO & pratinjau link WhatsApp), dan API. Ekosistem besar. |
| UI | Tailwind CSS + komponen (mis. shadcn/ui) | Cepat dibangun, konsisten, mudah dibuat tema per template undangan. |
| Database & Auth | **Supabase** (PostgreSQL + Auth + Storage + Realtime) | Dipilih dibanding Firebase karena: data sangat relasional (acara, tamu, check-in) cocok dengan SQL; **Row Level Security** memudahkan isolasi data per acara/vendor dan persiapan multi-vendor; laporan & filter lebih mudah dengan SQL; Realtime untuk dashboard live; Storage privat + signed URL untuk foto. Firebase tetap layak bila tim lebih familiar dan butuh offline bawaan Firestore, tetapi query laporan dan isolasi data lebih repot. |
| Offline scan | PWA (service worker, mis. Serwist/next-pwa) + **IndexedDB** (Dexie.js) | Halaman scan tetap jalan saat sinyal buruk; antrean sinkron ditangani di sisi klien. |
| Pemindai QR | `html5-qrcode` / `@zxing/browser` (atau `BarcodeDetector` API bila tersedia) | Berjalan di browser tanpa install aplikasi. |
| Generator QR | `qrcode` (npm) | Ringan, bisa server maupun klien. |
| Impor/Ekspor Excel | **SheetJS (xlsx)** atau ExcelJS | Baca/tulis .xlsx; ExcelJS lebih fleksibel untuk format. |
| Ekspor PDF | `@react-pdf/renderer` (server) | Layout laporan konsisten tanpa browser headless. |
| Kode unik | `nanoid` dengan alfabet tanpa karakter ambigu | Acak kriptografis, pendek, aman ditulis manual. |
| Validasi | Zod | Validasi sama di klien & server. |
| Hosting | **Vercel** | Integrasi Next.js terbaik, HTTPS otomatis, preview per branch. Region Supabase pilih Singapura agar latensi rendah dari Indonesia. |
| Monitoring | Sentry + log Vercel | Melacak error saat hari-H. |
| Rate limit | Upstash Redis / middleware | Melindungi endpoint publik. |
| Pembayaran | **Midtrans** (Snap/Core API) sebagai gateway utama + **QRIS statis** sebagai alternatif manual | Dipilih founder karena sudah familiar sebagai developer; webhook untuk status otomatis |
| Invoice PDF | `@react-pdf/renderer` (sama dengan laporan) | Satu pustaka untuk laporan dan invoice |
| Email | Layanan email transaksional (mis. Resend) | Notifikasi status pesanan, invoice, dan kanal cadangan undangan |
| Broadcast WhatsApp | **Meta Cloud API langsung** (rekomendasi, lihat 4.7); BSP sebagai alternatif bila verifikasi sulit. Hindari gateway WhatsApp tidak resmi | Satu-satunya cara kirim massal otomatis yang sesuai kebijakan WhatsApp; ada webhook status kirim. Antrean kirim memakai job queue (mis. Supabase queue/cron atau Upstash QStash) |

**Catatan biaya:** Vercel dan Supabase memiliki paket gratis yang cukup untuk uji coba, tetapi untuk produksi (terutama penyimpanan foto dan backup) kemungkinan perlu paket berbayar. Batasan dan harga paket perlu dicek ulang saat implementasi **[Pertanyaan Terbuka]**.

## 14. Roadmap per Tahap

> Tahap 2 bertambah besar karena broadcast otomatis dan pembayaran kini masuk inti layanan. Durasi adalah perkiraan kasar untuk **satu developer (Bimo) dibantu Claude Code** **[Asumsi]**, belum termasuk desain visual detail dan uji lapangan.

> Catatan urutan: proses bisnis berjalan dari pemesanan ke check-in, tetapi roadmap sengaja dimulai dari **check-in**, karena itu inti layanan yang dijual dan paling berisiko gagal di hari-H. Selama tahap 1, pemesanan dan pembayaran tetap lewat chat/transfer seperti sekarang, dan admin memasukkan acara serta daftar tamu sendiri.

### Tahap 1: MVP Buku Tamu Digital (perkiraan 4 sampai 6 minggu)
**Tujuan:** bisa dipakai di acara nyata untuk check-in dan laporan.
- Login admin, struktur data siap multi-vendor (`vendor_id`).
- CRUD acara + kategori tamu.
- Impor Excel/CSV + input manual tamu.
- Kode unik, halaman QR tamu sederhana (T1), salin link/`wa.me`, unduh QR.
- Akses usher per acara, halaman scan + cari manual + walk-in.
- Mode offline untuk scan (PWA + IndexedDB + sinkron).
- Form walk-in mandiri/kiosk + selfie + persetujuan + halaman terima kasih.
- Dashboard acara real-time, cari, filter, ekspor Excel & PDF.
- Link klien read-only.
- Kebijakan privasi & retensi data.
- Admin bisa mencatat pesanan atas nama klien (paket, nominal, status bayar) secara sederhana, agar data pesanan sudah terkumpul sejak awal.
- **Uji lapangan** di minimal 1 acara uji (simulasi atau acara kecil) sebelum dipakai di acara klien.

### Tahap 2: Pemesanan, Pembayaran, Undangan Online, RSVP & Broadcast Otomatis (perkiraan 6 sampai 8 minggu)
- Katalog paket dan pengelolaan paket oleh admin.
- Portal klien: form pemesanan, pilih paket, daftar tamu, bayar DP dan pelunasan, status pesanan & status kirim undangan.
- Pembayaran: **Midtrans** (DP 50% dan pelunasan) + QRIS statis sebagai alternatif; invoice PDF; penahanan hasil buku tamu bila belum lunas.
- Verifikasi pesanan dan pembayaran oleh admin; pesanan disetujui membuat acara otomatis; pengingat pelunasan H-1.
- Notifikasi status pesanan (email).
- Pratinjau undangan yang wajib disetujui klien sebelum broadcast.
- **Broadcast otomatis via WhatsApp Business Platform** (template pesan, antrean, status per tamu, kirim ulang, pengingat tamu), dengan cadangan `wa.me`/CSV.
- Persiapan paralel sejak tahap 1: verifikasi bisnis Meta, nomor WhatsApp khusus, pengajuan template pesan (proses ini bisa makan waktu).
- Beberapa template undangan tetap (klien memilih saat memesan; isi detail acara dan foto, tanpa desain kustom).
- Editor isi undangan + pratinjau + terbit.
- Personalisasi nama tamu.
- RSVP + kuota pendamping + batas waktu; QR langsung tampil di link pribadi tamu.
- Ringkasan RSVP di dashboard.
- Unduh QR massal (ZIP), PIN untuk link klien, foto di laporan PDF, pengaturan kolom terlihat klien.

### Tahap 3: Skala & Fitur Lanjutan (berkelanjutan)
- (Fitur lanjutan) Desain kustom / template untuk permintaan khusus.
- Kanal tambahan selain WhatsApp dan email (mis. SMS) bila dibutuhkan.
- (Backlog, tidak direncanakan) Multi-vendor: pendaftaran vendor, akun staf, paket langganan vendor ke platform.
- Statistik: grafik kedatangan per jam, rasio RSVP vs hadir, perbandingan antar acara.
- Ucapan/doa di undangan (dengan moderasi).
- Log audit lengkap, dukungan scanner eksternal, kemungkinan cetak label.

## 15. Metrik Keberhasilan

Target angka adalah **[Asumsi]** awal dan perlu disepakati.

| Kategori | Metrik | Target awal |
|---|---|---|
| Kecepatan | Rata-rata waktu dari scan sampai hasil tampil | < 1 detik (online) |
| Kecepatan | Rata-rata waktu proses tamu di meja (scan) | < 5 detik/tamu |
| Kecepatan | Waktu isi form walk-in | < 60 detik |
| Keandalan | Check-in yang hilang/gagal sinkron | 0 |
| Pemesanan (tahap 2) | Persentase pesanan yang diisi klien sendiri lewat sistem (bukan diinput admin) | ≥ 70% |
| Pemesanan (tahap 2) | Waktu dari pesanan lengkap sampai diverifikasi admin | < 1 hari kerja |
| Pemesanan (tahap 2) | Waktu dari pesanan disetujui sampai undangan disebar | Ditentukan Digivit |
| Broadcast | Persentase undangan yang berhasil diterima (delivered) | ≥ 95% dari nomor valid |
| Broadcast | Klien yang perlu mengirim undangan sendiri | 0 (target "terima beres") |
| Pembayaran | Pesanan lunas sebelum batas akhir H+1 | 100% |
| Pembayaran | Waktu verifikasi bukti QRIS statis | < 1 hari kerja |
| Pemesanan (tahap 2) | Pesanan yang perlu revisi lebih dari sekali | < 20% |
| Keandalan | Acara tanpa insiden sistem kritis di hari-H | 100% |
| Efisiensi vendor | Waktu persiapan acara (buat acara sampai link siap dibagikan) untuk 300 tamu | < 30 menit |
| Efisiensi vendor | Waktu membuat laporan akhir | < 2 menit (sebelumnya: jam) |
| Kualitas data | Persentase tamu hadir yang tercatat digital (bukan kertas) | ≥ 95% |
| Adopsi tamu (tahap 2) | Persentase tamu undangan yang RSVP | ≥ 60% |
| Adopsi tamu (tahap 2) | Persentase tamu hadir yang check-in via QR (bukan cari manual) | ≥ 80% |
| Kepuasan | Kepuasan klien terhadap laporan/pemantauan (survei sederhana 1 sampai 5) | ≥ 4 |
| Bisnis | Jumlah acara yang dikelola lewat platform per bulan | Ditentukan vendor |

## 16. Risiko & Asumsi

### 16.1 Risiko
| Risiko | Dampak | Kemungkinan | Mitigasi |
|---|---|---|---|
| Sinyal buruk di gedung/ballroom | Scan lambat/gagal, antrean | Tinggi | Mode offline, wajib "siapkan offline" sebelum acara, opsi hotspot/modem vendor |
| Ponsel usher lambat atau kamera buruk | Scan lambat | Sedang | Daftar perangkat yang direkomendasikan, cari manual, dukungan scanner eksternal (tahap 3) |
| Tamu tidak membawa/menemukan QR | Antrean | Tinggi | Cari nama manual, link QR selalu bisa dibuka ulang, sarankan simpan gambar QR |
| QR/link dibagikan ke orang lain | Orang tak diundang masuk | Sedang | Sekali scan sah, tampilkan nama/kategori di layar usher untuk dicocokkan, regenerate kode |
| Duplikat check-in saat offline di beberapa pintu | Data ganda | Rendah–Sedang | Aturan konflik (jam paling awal), penanda duplikat, saran satu perangkat per pintu |
| Kebocoran data pribadi/foto | Hukum & reputasi | Rendah | RLS, storage privat, signed URL, retensi, masking, persetujuan |
| Pelanggaran UU PDP | Sanksi | Rendah–Sedang | Konsultasi hukum, kebijakan privasi, mekanisme hapus data |
| Spam pada form walk-in publik | Data kotor | Sedang | Rate limit, token walk-in per acara yang bisa dinonaktifkan, honeypot |
| Data Excel dari klien tidak rapi | Impor gagal/berantakan | Tinggi | Template baku, validasi dan pratinjau, normalisasi nomor HP |
| Batas paket gratis Vercel/Supabase terlampaui | Layanan terhenti saat acara | Sedang | Pantau pemakaian, siapkan paket berbayar sebelum acara besar |
| Lingkup melebar (scope creep) ke editor bebas, seating, dll. | Rilis tertunda | Sedang | Pegang roadmap, catat ide di backlog |
| Bukti bayar QRIS statis palsu atau nominal tidak cocok | Kerugian | Sedang | Admin cocokkan dengan notifikasi/mutasi merchant QRIS; dorong klien memakai gateway |
| Klien belum melunasi sampai H+1 | Pendapatan tertunda | Sedang | Pengingat otomatis, hasil buku tamu ditahan sampai lunas, DP 50% sudah di tangan, syarat layanan disetujui saat memesan |
| Klien kesulitan mengisi form panjang | Pesanan tertunda, kembali ke chat | Sedang | Form multi-langkah dengan simpan draf; admin bisa mengisi atas nama klien |
| Akun/nomor WhatsApp dibatasi atau diblokir (kualitas rendah, banyak tamu memblokir/melaporkan) | Undangan gagal terkirim | Sedang | Pakai API resmi (bukan gateway tidak resmi), pesan personal dan relevan, kirim bertahap, pantau rating kualitas nomor, siapkan cadangan `wa.me`/CSV |
| Biaya pesan WhatsApp per pesan/percakapan (berbeda per kategori template, dapat berubah) | Margin paket tergerus | Tinggi | Hitung biaya per tamu ke dalam harga paket, catat biaya per acara (F-BRD-09), cek tarif terbaru Meta/BSP |
| Template pesan ditolak atau dikategorikan "marketing" (lebih mahal, batas lebih ketat) | Pengiriman tertunda | Sedang | Ajukan template lebih awal, isi bersifat informatif (undangan pribadi), siapkan beberapa varian |
| Batas kirim harian akun baru (tier pesan) | Undangan acara besar tidak terkirim sekaligus | Sedang | Mulai kirim lebih awal, naikkan tier secara bertahap, jadwalkan broadcast beberapa hari sebelum batas |
| Proses verifikasi bisnis Meta/BSP lama atau butuh dokumen legal | Broadcast otomatis belum siap saat tahap 2 rilis | Sedang | Mulai proses sejak tahap 1; cadangan `wa.me` |
| Nomor tamu salah/tidak terdaftar di WhatsApp | Tamu tidak menerima undangan | Tinggi | Validasi nomor, laporan gagal ke admin & klien, kirim ulang setelah koreksi |
| Tamu menerima pesan dari nomor yang tidak dikenal (privasi) | Keluhan, laporan spam | Sedang | Nama pengirim jelas (profil bisnis terverifikasi), sebut nama klien di pesan, persetujuan klien atas penggunaan nomor tamu |
| Pesanan ditolak setelah klien membayar DP | Perlu refund, keluhan | Rendah–Sedang | Tetapkan kebijakan DP/refund di syarat layanan; cek ketersediaan tanggal sebelum klien membayar |
| Permintaan desain kustom dari klien | Klien kecewa atau rilis tertunda | Sedang | Tegaskan di katalog bahwa hanya template tetap; desain kustom = fitur lanjutan |

### 16.2 Asumsi
1. Digivit hanya dioperasikan oleh tim Digivit sendiri dengan satu atau beberapa admin. Kolom `vendor_id` di database disiapkan agar kelak bisa dibuka untuk operator lain bila diputuskan.
2. Usher memakai ponsel Android/iOS modern dengan kamera berfungsi.
3. Tamu umumnya memakai WhatsApp dan bisa membuka link di browser ponsel.
4. Klien menyediakan daftar tamu dalam Excel atau mengisinya di form pemesanan; bila tidak, admin yang mengetik.
5. Ukuran acara tipikal ratusan sampai sekitar 2.000 tamu.
6. Broadcast undangan dikirim otomatis oleh sistem lewat layanan WhatsApp resmi atas nama Digivit; klien tidak mengirim sendiri.
7. Pembayaran klien: DP 50% sebagai tanda jadi (hangus bila klien batal), pelunasan jatuh tempo H-1 dengan batas akhir H+1, lewat Midtrans atau QRIS statis. Tidak ada pembayaran oleh tamu.
12. Biaya pengiriman pesan WhatsApp ditanggung Digivit dan diperhitungkan dalam harga paket **[Asumsi]**.
10. Langkah 1 dan 2 proses bisnis (kontak awal dan penerimaan kebutuhan) tetap dilakukan manual di luar sistem.
11. Harga dan isi paket ditentukan Digivit dan dapat berubah kapan saja oleh admin.
8. Data hanya untuk keperluan acara terkait, tidak dipakai lintas acara atau untuk pemasaran.
9. Waktu check-in mengikuti jam server (online) atau jam perangkat (offline).

## 17. Pertanyaan Terbuka

### 17.1 Sudah Terjawab

| Pertanyaan | Jawaban (Rizqullah Bimo, 2 Des 2026) |
|---|---|
| Nama produk | **Digivit** |
| Founder & product owner | Rizqullah Bimo |
| Siapa yang membangun | Rizqullah Bimo bersama Claude Code |
| Siapa yang menjalankan layanan | Hanya tim Digivit; multi-vendor tidak direncanakan (struktur data tetap disiapkan) |
| Model harga ke klien | Paket, harga berbeda berdasarkan jumlah undangan dan fasilitas pendukung (detail menyusul) |
| Skema pembayaran | DP dulu sebagai tanda jadi booking, pelunasan jatuh tempo H-1 |
| Besaran DP | 50% dari harga paket yang dipilih |
| Bila belum lunas | Batas akhir H+1; hasil buku tamu ditahan sampai dibayar (layanan hari-H tetap jalan) |
| Pembatalan oleh klien | DP tidak dikembalikan |
| Payment gateway | Midtrans (founder familiar sebagai developer); QRIS statis sebagai alternatif |
| Invoice | Diperlukan, untuk DP dan pelunasan |
| Urutan bayar dan verifikasi | Klien mengisi form, memilih paket, dan membayar DP dulu, lalu admin mengecek |
| Siapa yang mengisi form pesanan | Klien sendiri lewat portal klien (standar layanan) |
| Pemilihan template | Klien memilih template saat memesan |
| Persetujuan pratinjau | Wajib disetujui klien sebelum undangan dikirim |
| Template/desain kustom | Belum; hanya beberapa template tetap (ganti detail acara, foto, dll.). Kustom = fitur lanjutan |
| Siapa yang mengirim broadcast | Sistem, otomatis; klien terima beres |
| Tampilnya QR | Langsung tampil di link pribadi tamu |
| Akses usher | Link + PIN per acara |

### 17.2 Masih Terbuka

**Paket** *(detail akan dikirim founder)*
1. Isi tiap paket: kuota undangan, fasilitas pendukung, harga. Fasilitas mana yang memengaruhi sistem (mis. usher, kiosk, cetak QR, laporan berfoto)?
2. Daftar add-on dan harganya.
3. Bila jumlah tamu melebihi kuota paket: ditolak, wajib upgrade paket, atau biaya per tamu tambahan?
4. Apakah biaya pesan WhatsApp sudah termasuk dalam harga paket, atau dihitung terpisah per tamu?

**Pembayaran**
5. Berapa lama batas bayar DP setelah form dikirim sebelum pesanan kedaluwarsa?
6. Bila pesanan **ditolak admin** (bukan dibatalkan klien) setelah DP dibayar, apakah DP dikembalikan?
7. Apakah Digivit sudah punya legalitas usaha/rekening bisnis untuk akun merchant Midtrans?
8. ~~Format invoice resmi: perlu NPWP/kebutuhan pajak tertentu (mis. untuk klien instansi)?~~ **Terjawab 2026-12-05:** format `INV/DGV/YYYY/MM/NNNN`; NPWP opsional selama belum PKP (lihat 4.4).
9. Apa tindak lanjut bila lewat H+1 masih belum lunas (selain hasil ditahan)?

**Portal klien & undangan**
10. Klien masuk portal dengan akun (email + kata sandi) atau cukup link/OTP ke WhatsApp/email?
11. Berapa kali revisi pratinjau undangan yang gratis?
12. Apakah klien boleh menambah/mengubah tamu setelah pesanan disetujui atau setelah broadcast? Sampai kapan?
13. Berapa template tetap yang disediakan saat peluncuran, dan untuk jenis acara apa saja?

**Broadcast** *(founder belum familiar; penjelasan opsi dan rekomendasi ada di 4.7)*
14. Penyedia WhatsApp: Meta Cloud API langsung (rekomendasi) atau lewat BSP? Apakah Digivit sudah punya nomor khusus dan dokumen legal untuk verifikasi bisnis Meta?
15. Jadwal kirim undangan dan pengingat: setuju dengan usulan H-14 sampai H-7 dan pengingat H-1?
16. Setuju email sebagai kanal cadangan untuk tamu tanpa WhatsApp atau yang gagal dikirimi?

**Fungsional (hari-H)**
17. Siapa usher di hari-H: staf/freelancer Digivit, atau orang dari pihak klien?
18. Apakah setiap tamu undangan bisa membawa pendamping dan perlu dihitung saat check-in?
19. Untuk acara multi-sesi (akad dan resepsi), apakah check-in perlu dipisah per sesi?
20. Apakah tamu walk-in perlu persetujuan admin/klien sebelum dianggap sah?
21. Apakah foto selfie juga diminta untuk tamu yang check-in lewat QR, atau hanya walk-in?
22. Apakah halaman terima kasih perlu menampilkan sesuatu yang lain (mis. nomor meja, info souvenir)?
23. Apakah butuh fitur cetak (label nama, struk) di meja tamu?
24. Format laporan PDF: adakah contoh laporan yang ingin diserahkan ke klien?
25. Musik latar di undangan: perlu atau tidak? (Ada isu hak cipta untuk lagu komersial.)
26. Berapa lama data dan foto tamu disimpan setelah acara? Siapa yang memutuskan (Digivit atau klien)?

**Teknis & operasional**
27. Berapa target jumlah acara dan tamu per bulan di awal peluncuran?
28. Setuju memakai Supabase (rekomendasi) dibanding Firebase?
29. Apakah akan memakai domain sendiri? Apakah perlu subdomain per acara?
30. Anggaran bulanan untuk hosting, layanan pesan, email, dan gateway?
31. Perlukah dukungan scanner QR eksternal atau tablet khusus dari Digivit?

**Hukum**
32. Bagaimana pembagian peran pengendali/pemroses data sesuai UU PDP antara Digivit dan klien, termasuk untuk nomor WhatsApp tamu yang dikirimi undangan? Perlu perjanjian pemrosesan data dengan klien?

## 18. Glosarium

| Istilah | Arti |
|---|---|
| Digivit | Nama produk: platform buku tamu digital dan undangan online |
| Operator | Pihak yang menjalankan layanan Digivit untuk klien (tahap awal: tim Digivit) |
| Vendor event | Penyedia jasa buku tamu/WO lain (tidak dilayani Digivit saat ini) |
| Admin | Pengguna dari pihak vendor yang mengelola sistem |
| Usher | Petugas penerima tamu di pintu masuk |
| Klien | Pemilik acara (pengantin/keluarga, instansi/panitia) |
| Walk-in | Tamu yang datang tanpa terdaftar/tanpa QR |
| RSVP | Konfirmasi kehadiran oleh tamu sebelum acara |
| Check-in | Pencatatan kedatangan tamu di lokasi acara |
| QR | Kode batang dua dimensi berisi kode unik tamu |
| PWA | Progressive Web App, web yang bisa berjalan seperti aplikasi dan offline |
| RLS | Row Level Security, pembatasan akses data per baris di database |
| Paket | Produk layanan Digivit dengan kuota undangan, fasilitas, dan harga tertentu |
| Pesanan | Permintaan layanan dari klien untuk satu acara, dari pemilihan paket sampai selesai |
| Broadcast | Pengiriman undangan massal berisi link pribadi tiap tamu |
| Payment gateway | Layanan pihak ketiga untuk menerima pembayaran online secara otomatis |
| DP | Uang muka 50% sebagai tanda jadi booking; tidak dikembalikan bila klien batal |
| Invoice | Tagihan resmi untuk DP dan pelunasan |
| Hasil ditahan | Kondisi setelah acara saat klien belum lunas: daftar hadir, laporan, dan ekspor dikunci sampai lunas |
| QRIS statis | Kode QRIS tetap milik merchant; nominal diisi pembayar, sehingga perlu dicek manual |
| WhatsApp Business Platform | Layanan resmi Meta untuk mengirim pesan WhatsApp otomatis dari sistem |
| BSP | Business Solution Provider, mitra resmi Meta penyedia akses WhatsApp API |
| Kiosk | Perangkat (tablet) di meja tamu untuk pengisian form mandiri |
| UU PDP | Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi |

## Lampiran

- [Skill Claude Code untuk Digivit](Claude-Code-Skills-Digivit.md): draf CLAUDE.md dan 10 skill yang disarankan untuk membangun Digivit bersama Claude Code.

## Riwayat Perubahan

| Versi | Tanggal | Perubahan |
|---|---|---|
| 0.1 | 2 Des 2026 | Draf awal: buku tamu, check-in QR, undangan, RSVP |
| 0.6+ | 2 Des 2026 | Lampiran: dokumen pendamping skill Claude Code |
| 0.6 | 2 Des 2026 | Keputusan founder putaran 2: hanya tim Digivit yang menjalankan; DP 50% hangus bila batal; pelunasan H-1 batas akhir H+1 dengan hasil ditahan; Midtrans; invoice; template tetap dipilih klien + pratinjau wajib; QR langsung tampil; usher link + PIN; penjelasan opsi WhatsApp & email cadangan |
| 0.5 | 2 Des 2026 | Positioning: Digivit menggantikan buku tamu dan undangan konvensional; tabel proposisi nilai; masalah undangan cetak di latar belakang |
| 0.4 | 2 Des 2026 | Digivit ditetapkan sebagai nama produk; Rizqullah Bimo founder & product owner; menambah tabel pihak-pihak; pertanyaan terbuka soal operator/vendor pihak ketiga |
| 0.3 | 2 Des 2026 | Keputusan founder: DP + pelunasan H-1 via gateway/QRIS statis, broadcast otomatis oleh sistem, portal klien sebagai standar; menambah risiko & biaya WhatsApp; menutup pertanyaan yang terjawab |
| 0.2 | 2 Des 2026 | Menambah proses bisnis Digivit (bagian 4): paket, pemesanan, pembayaran, verifikasi, broadcast, template khusus; menyesuaikan peran klien, ruang lingkup, user stories, modul, model data, halaman, roadmap, risiko, dan pertanyaan terbuka |
