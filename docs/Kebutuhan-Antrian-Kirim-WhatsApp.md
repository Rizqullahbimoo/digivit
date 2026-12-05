# Kebutuhan Fitur: Antrian Kirim WhatsApp (Tahap 4b)

| Item | Keterangan |
|---|---|
| Produk | **Digivit**, platform buku tamu digital dan undangan online |
| Versi dokumen | 0.2 (draf) |
| Tanggal | 4 Desember 2026 |
| Founder & product owner | Rizqullah Bimo |
| Dokumen induk | `docs/PRD.md` (PRD Digivit v0.6, file `PRD-Buku-Tamu-Digital.md`) |
| Kapan dikerjakan | **Tahap 4b**: pekerjaan terpisah **setelah Tahap 4 (Client Portal) selesai dan ditinjau**, sebelum Tahap 5 |
| Status | Draf, menunggu review Bimo |

> **Catatan untuk Claude Code:** dokumen ini menambah modul baru (M15) di atas PRD. Bila ada yang bertentangan dengan PRD, **dokumen ini yang berlaku untuk pengiriman undangan lewat WhatsApp** (lihat bagian 11, Bentrokan dengan PRD). Aturan lain di PRD (data, keamanan, RLS, status pesanan) tetap berlaku. Jangan mengubah isi `docs/PRD.md`; simpan dokumen ini sebagai `docs/Kebutuhan-Antrian-Kirim-WhatsApp.md`. Setelah Tahap 4b selesai, **BERHENTI** dan tunjukkan hasilnya kepada Bimo.

---

## Daftar Isi

1. Ringkasan dan Tujuan
2. Istilah
3. Alur Pengguna
4. Kebutuhan Fungsional (M15)
5. Layar dan Status
6. Aturan Batas Kirim
7. Keamanan dan Privasi
8. Perubahan Data
9. Kriteria Selesai
10. Di Luar Cakupan
11. Bentrokan dengan PRD
12. Pertanyaan Terbuka

---

## 1. Ringkasan dan Tujuan

### 1.1 Ringkasan

Digivit belum memakai WhatsApp Business API (butuh verifikasi bisnis Meta, nomor khusus, template disetujui, dan biaya per pesan). **Keputusan founder (4 Des 2026): pakai cara semi-manual.** Bukan WhatsApp Business API, dan **bukan gateway QR tidak resmi** (layanan pihak ketiga yang mengendalikan WhatsApp Web secara otomatis).

Cara kerjanya:
1. Klien menyerahkan daftar tamu (nama + nomor HP) dan memilih teks undangan.
2. Sistem membuat **link chat WhatsApp per tamu** berisi **teks personal**: nama tamu, detail acara, dan link undangan/QR pribadi tamu tersebut.
3. Tim Digivit mengirim dari **akun WhatsApp milik klien** yang ditautkan lewat **WhatsApp Web (Perangkat Tertaut / Linked Devices)** di laptop tim. Klien memindai QR satu kali; tim **logout** setelah pengiriman selesai.
4. Di halaman admin **"Antrian Kirim"**, tim menekan tombol **Kirim** per tamu. Tombol membuka chat dengan teks sudah terisi; **manusia yang menekan tombol kirim di WhatsApp**. Tim lalu menandai status **Belum / Terkirim / Gagal**.
5. Opsi tambahan: **klien mengirim sendiri dari HP-nya** lewat daftar link yang sama di portal klien.

Undangan terkirim dari nomor klien (nama yang dikenal tamu), sehingga tamu lebih percaya dan balasan tamu langsung masuk ke WhatsApp klien. Alasan lengkap meninggalkan skema lama (kirim dari nomor Digivit atas nama klien) ada di bagian 11.1.

### 1.2 Tujuan

| # | Tujuan | Ukuran |
|---|---|---|
| 1 | Undangan personal sampai ke tamu tanpa WhatsApp Business API | ≥ 95% tamu dengan nomor valid berstatus Terkirim **[Asumsi]** |
| 2 | Pengiriman cepat dan rapi bagi tim | Satu operator bisa mengirim ±150 sampai 250 pesan per jam termasuk jeda dan istirahat **[Asumsi]** |
| 3 | Akun WhatsApp klien tetap aman dari pembatasan/blokir | Kirim bertahap, pesan personal, tidak ada otomatisasi pengiriman |
| 4 | Klien tetap "terima beres" | Standar layanan: tim yang mengirim; klien cukup memindai QR sekali |
| 5 | Tim dan klien tahu siapa yang belum menerima atau belum membuka | Filter Belum/Gagal dan "Belum membuka undangan" |
| 6 | Tidak ada kredensial atau isi chat klien yang disimpan sistem | Lihat bagian 7 |

---

## 2. Istilah

| Istilah | Arti |
|---|---|
| **Antrian Kirim** | Daftar tamu satu acara yang akan dikirimi undangan lewat WhatsApp, beserta status per tamu |
| **Sesi kirim** | Satu periode ketika WhatsApp klien tertaut di laptop tim, dari tautkan sampai logout |
| **Batch** | Sekelompok pesan yang dikirim berurutan sebelum istirahat (bawaan 40 pesan) |
| **Jeda** | Waktu tunggu minimal antar pesan dalam satu batch |
| **Istirahat** | Waktu tunggu antar batch |
| **Teks undangan** | Teks pesan WhatsApp dengan variabel (mis. `{nama_tamu}`) yang diisi otomatis per tamu |
| **Link kirim** | Link `wa.me` atau `web.whatsapp.com/send` per tamu yang membuka chat dengan teks terisi |
| **Pengirim** | Siapa yang mengirim pesan tamu tertentu: `tim` atau `klien` |

---

## 3. Alur Pengguna

### 3.1 Alur Utama (dikirim tim Digivit)

```mermaid
flowchart TD
    A[Pesanan berstatus Siap disebar<br/>pratinjau undangan disetujui klien] --> B[Klien memilih teks undangan<br/>di portal klien]
    B --> C[Admin memeriksa teks + daftar tamu<br/>nomor dinormalisasi, nomor ganda ditandai]
    C --> D[Admin membuat Antrian Kirim<br/>status semua tamu: Belum]
    D --> E[Jadwal sesi disepakati dengan klien]
    E --> F[Tim membuka WhatsApp Web di laptop tim<br/>profil browser khusus]
    F --> G[Klien memindai QR dari HP-nya<br/>Perangkat Tertaut]
    G --> H[Admin mencatat sesi dimulai di Antrian Kirim]
    H --> I[Tim tekan Kirim per tamu<br/>chat terbuka, teks terisi]
    I --> J[Tim tekan kirim di WhatsApp<br/>lalu tandai Terkirim atau Gagal]
    J --> K{Batch penuh?}
    K -- Belum --> L[Tunggu jeda] --> I
    K -- Ya --> M[Istirahat antar batch] --> I
    J --> N{Semua tamu diproses?}
    N -- Ya --> O[Tim logout WhatsApp Web<br/>+ klien cek Perangkat Tertaut]
    O --> P[Admin mencatat sesi selesai<br/>centang daftar periksa logout]
    P --> Q[Filter Gagal / Belum membuka<br/>kirim ulang di sesi berikutnya]
```

Langkah rinci:

1. **Syarat awal:** pesanan berstatus *Siap disebar* (pratinjau undangan sudah disetujui klien, F-ORD-08) dan undangan sudah terbit.
2. **Klien memilih teks undangan** di portal klien dari beberapa teks bawaan (formal, santai, islami, dsb.), boleh menyunting kalimat, lalu melihat pratinjau dengan contoh nama tamu.
3. **Admin memeriksa** teks dan daftar tamu: nomor dinormalisasi ke `62…` (F-BRD-07), nomor kosong/tidak valid dan nomor ganda ditandai.
4. **Admin membuat Antrian Kirim** untuk acara itu. Semua tamu yang punya nomor valid masuk dengan status *Belum*.
5. **Jadwal sesi** disepakati dengan klien (klien harus siap memindai QR). Admin mencatat jadwal di sistem.
6. **Penautan:** tim membuka `web.whatsapp.com` di laptop tim memakai **profil browser khusus Digivit**; klien memindai QR dari HP (WhatsApp > Perangkat Tertaut > Tautkan Perangkat), bisa lewat video call atau tatap muka. Admin menekan "Mulai sesi" di Antrian Kirim.
7. **Pengiriman:** tim menekan **Kirim** pada baris tamu. Chat dengan tamu itu terbuka di WhatsApp Web dengan teks sudah terisi. Tim memeriksa sekilas, menekan tombol kirim di WhatsApp, lalu kembali ke Antrian Kirim dan menandai **Terkirim** atau **Gagal** (dengan alasan).
8. **Batas kirim** dijaga sistem: tombol Kirim berikutnya terkunci selama jeda, dan setelah satu batch penuh muncul hitung mundur istirahat (bagian 6).
9. **Selesai:** tim logout dari WhatsApp Web, klien memastikan di HP bahwa perangkat sudah tidak ada di daftar Perangkat Tertaut. Admin menekan "Akhiri sesi" dan mencentang daftar periksa logout.
10. **Tindak lanjut:** filter *Gagal* untuk dikoreksi (mis. nomor salah dibetulkan klien) dan kirim ulang; filter *Belum membuka undangan* untuk pengingat bila disepakati klien.
11. Bila semua tamu sudah Terkirim atau Gagal final, admin menandai pesanan **Disebar**.

### 3.2 Alur Opsional: Klien Kirim Sendiri dari HP

1. Admin mengaktifkan opsi "Klien kirim sendiri" untuk acara (seluruh tamu, atau sebagian tamu yang dipilih).
2. Di portal klien muncul halaman **Kirim Undangan Sendiri**: daftar tamu dengan tombol Kirim per tamu (link `wa.me`), memakai teks yang sama.
3. Klien menekan Kirim di HP, WhatsApp terbuka dengan teks terisi, klien menekan kirim, lalu kembali ke portal dan menandai Terkirim/Gagal.
4. Aturan jeda dan batch yang sama berlaku dan ditampilkan sebagai panduan.
5. Admin melihat kemajuan klien di Antrian Kirim (kolom Pengirim = klien).

### 3.3 Alur Pelacakan "Belum Membuka Undangan"

1. Tamu membuka link pribadinya (`/i/[slug]?to=[kode]` atau `/g/[kode]`).
2. Halaman mengirim sinyal "dibuka" dari browser **setelah halaman benar-benar tampil** (bukan dari permintaan server pertama), agar bot pratinjau link WhatsApp tidak terhitung sebagai "dibuka".
3. Sistem mencatat waktu buka pertama dan terakhir serta jumlah buka per tamu.
4. Di Antrian Kirim, admin memfilter "Terkirim tetapi belum membuka" untuk dikirimi pengingat.

---

## 4. Kebutuhan Fungsional (M15. Antrian Kirim WhatsApp)

Prioritas: P0 = wajib di Tahap 4b, P1 = sebaiknya di Tahap 4b, P2 = boleh menyusul.

### 4.1 Teks Undangan

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-WAQ-01 | Admin mengelola **teks undangan bawaan** (judul, isi, aktif/nonaktif) dengan variabel: `{nama_tamu}`, `{sapaan}`, `{nama_acara}`, `{nama_mempelai}`/`{nama_penyelenggara}`, `{tanggal}`, `{jam}`, `{lokasi}`, `{link_undangan}`, `{link_qr}`, `{nama_klien}` | P0 |
| F-WAQ-02 | Klien memilih satu teks bawaan di portal klien dan boleh menyunting isinya; variabel ditampilkan sebagai "chip" yang tidak bisa rusak saat disunting | P0 |
| F-WAQ-03 | Pratinjau teks dengan data tamu contoh dan tamu sungguhan; peringatan bila ada variabel tidak dikenal atau `{link_undangan}` tidak ada | P0 |
| F-WAQ-04 | Teks final dikunci setelah admin menyetujui; perubahan setelah antrian dibuat hanya berlaku untuk pesan yang belum terkirim dan tercatat di riwayat | P0 |
| F-WAQ-05 | **Pesan personal, bukan teks seragam:** setiap pesan wajib memuat nama tamu dan link pribadi tamu; sistem menolak teks tanpa `{nama_tamu}` dan `{link_undangan}` | P0 |
| F-WAQ-06 | **Variasi kalimat pembuka/penutup:** teks boleh memuat 2 sampai 3 varian salam (mis. `[[Assalamu'alaikum|Selamat pagi|Halo]]`); sistem memilih varian per tamu secara acak tetapi tetap (seed dari ID tamu) | P1 |
| F-WAQ-07 | Sapaan per tamu (Bapak/Ibu/Saudara/kosong) dari kolom tamu atau kategori; bawaan kosong | P1 |
| F-WAQ-08 | Panjang teks dibatasi (mis. ≤ 1.500 karakter) agar link kirim tetap aman di semua browser; peringatan bila melebihi | P0 |

### 4.2 Antrian Kirim

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-WAQ-10 | Buat Antrian Kirim per acara dari daftar tamu (semua tamu, per kategori, atau pilihan); hanya bila pesanan *Siap disebar* atau sudah *Disebar* (untuk susulan) | P0 |
| F-WAQ-11 | Normalisasi dan validasi nomor sebelum masuk antrian (F-BRD-07); tamu tanpa nomor atau nomor tidak valid masuk kelompok **"Perlu perbaikan"**, tidak bisa dikirim | P0 |
| F-WAQ-12 | Nomor yang sama untuk lebih dari satu tamu ditandai; admin memilih kirim terpisah atau gabung (satu pesan berisi beberapa link) | P1 |
| F-WAQ-13 | Sistem membuat **link kirim per tamu**: mode laptop `https://web.whatsapp.com/send?phone=62…&text=…`, mode HP `https://wa.me/62…?text=…`; teks dienkode dengan `encodeURIComponent` (UTF-8, baris baru, emoji aman) | P0 |
| F-WAQ-14 | Tombol **Kirim** per tamu membuka chat di **satu tab/jendela bernama yang sama** (mis. `target="digivit-wa"`), sehingga tidak menumpuk banyak tab WhatsApp | P0 |
| F-WAQ-15 | Setelah menekan Kirim, baris tamu menampilkan pilihan **Terkirim** dan **Gagal**; status tidak berubah sendiri tanpa konfirmasi operator | P0 |
| F-WAQ-16 | Status Gagal wajib memilih alasan: nomor tidak terdaftar di WhatsApp, nomor salah/milik orang lain, pesan tidak terkirim, lainnya (catatan) | P0 |
| F-WAQ-17 | Pintasan keyboard: `K` kirim tamu berikutnya, `T` tandai Terkirim, `G` tandai Gagal; fokus otomatis pindah ke tamu berikutnya | P1 |
| F-WAQ-18 | Filter: status (Belum/Terkirim/Gagal/Perlu perbaikan), pembukaan (sudah/belum membuka), kategori, pengirim (tim/klien), batch; pencarian nama/HP | P0 |
| F-WAQ-19 | **Kirim ulang:** dari filter Gagal atau Belum membuka, tamu bisa dimasukkan lagi ke antrian (status kembali Belum, percobaan ke-n tercatat); jenis pesan bisa "undangan ulang" atau "pengingat" | P0 |
| F-WAQ-20 | **Tamu susulan:** tamu yang ditambahkan setelah antrian dibuat otomatis masuk dengan status Belum | P0 |
| F-WAQ-21 | Koreksi nomor dari baris Gagal/Perlu perbaikan (oleh admin, atau permintaan koreksi ke klien) lalu kirim ulang | P1 |
| F-WAQ-22 | Ringkasan kemajuan: total, Terkirim, Gagal, Belum, Perlu perbaikan, sudah membuka; batch berjalan, sisa jeda/istirahat, jumlah terkirim hari ini dari nomor ini | P0 |
| F-WAQ-23 | Tombol "Salin teks" dan "Salin nomor" per tamu sebagai cadangan bila link kirim tidak terbuka | P1 |
| F-WAQ-24 | Ekspor antrian ke Excel/CSV (nama, HP, link kirim, status, alasan, waktu) | P1 |
| F-WAQ-25 | Admin menandai pesanan **Disebar** dari Antrian Kirim bila tidak ada lagi tamu berstatus Belum; sistem menyarankan, tidak otomatis | P0 |
| F-WAQ-26 | Satu antrian aktif per acara; dua operator tidak bisa memproses tamu yang sama bersamaan (kunci baris singkat saat Kirim ditekan) | P1 |

### 4.3 Sesi Kirim

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-WAQ-30 | Admin mencatat **sesi kirim**: mulai (operator, waktu, perangkat/laptop), akhir, jumlah terkirim dalam sesi | P0 |
| F-WAQ-31 | Tombol Kirim hanya aktif saat ada sesi berjalan (untuk pengirim tim) | P0 |
| F-WAQ-32 | **Daftar periksa akhir sesi** wajib dicentang sebelum sesi ditutup: sudah logout dari WhatsApp Web; klien sudah memastikan perangkat hilang dari Perangkat Tertaut; profil browser sudah dibersihkan bila dipakai bersama | P0 |
| F-WAQ-33 | Peringatan di dashboard admin bila sesi masih terbuka lebih dari batas (bawaan 4 jam) atau melewati tengah malam | P0 |
| F-WAQ-34 | Panduan penautan (langkah memindai QR, cara logout dari HP) dapat dibagikan ke klien sebagai teks/link | P1 |
| F-WAQ-35 | Riwayat sesi per acara (untuk ditunjukkan ke klien bila diminta) | P1 |

### 4.4 Klien Kirim Sendiri

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-WAQ-40 | Admin mengaktifkan "Klien kirim sendiri" per acara, untuk semua tamu atau sebagian tamu | P1 |
| F-WAQ-41 | Halaman portal klien berisi daftar tamu bagiannya, tombol Kirim (`wa.me`), tandai Terkirim/Gagal, filter, dan ringkasan | P1 |
| F-WAQ-42 | Aturan jeda/batch berlaku juga di halaman klien (tombol terkunci selama jeda, pengingat istirahat) | P1 |
| F-WAQ-43 | Pesan yang sudah ditandai Terkirim oleh tim tidak muncul di daftar klien, dan sebaliknya (tidak ada kiriman ganda) | P1 |
| F-WAQ-44 | Halaman klien hanya menampilkan tamu acara klien itu (RLS berdasarkan `client_id`) | P1 |

### 4.5 Pelacakan Pembukaan Undangan

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-WAQ-50 | Catat pembukaan link pribadi tamu: waktu buka pertama, terakhir, jumlah buka | P0 |
| F-WAQ-51 | Pembukaan dicatat lewat sinyal dari browser setelah halaman tampil (mis. `navigator.sendBeacon` ke endpoint khusus), **bukan** dari GET pertama, agar crawler pratinjau link WhatsApp/Facebook tidak terhitung | P0 |
| F-WAQ-52 | Pembukaan oleh admin/klien dari pratinjau tidak dihitung (mis. parameter pratinjau atau sesi admin) | P0 |
| F-WAQ-53 | Endpoint pencatatan dibatasi laju (rate limit) dan hanya menerima kode tamu yang valid | P0 |
| F-WAQ-54 | Kolom "Dibuka" di Antrian Kirim dan ringkasan "Sudah membuka X dari Y" di C10 Status Undangan | P0 |
| F-WAQ-55 | RSVP atau check-in juga dianggap "sudah membuka" | P1 |

---

## 5. Layar dan Status

### 5.1 Layar Baru dan yang Berubah

| # | Layar | Isi utama | Baru/Ubah |
|---|---|---|---|
| A20 | **Detail Acara: Antrian Kirim** | Ringkasan kemajuan, panel sesi (mulai/akhiri, timer jeda & istirahat, terkirim hari ini), tabel tamu (nama, kategori, HP, status, dibuka, pengirim, percobaan, aksi Kirim/Terkirim/Gagal), filter, kirim ulang, ekspor | Baru |
| A21 | Teks Undangan WhatsApp | Kelola teks bawaan dan variabel | Baru |
| A17 | Detail Acara: Broadcast | Untuk sementara diarahkan ke A20; integrasi API tetap backlog | Ubah |
| A16 | Detail Pesanan | Tambah bagian "Teks undangan WhatsApp" (pilihan klien, setujui/minta ubah) | Ubah |
| C12 | Pilih Teks Undangan (portal klien) | Pilih teks bawaan, sunting, pratinjau dengan nama tamu | Baru |
| C13 | Kirim Undangan Sendiri (portal klien, opsional) | Daftar tamu, tombol Kirim `wa.me`, tandai status, panduan jeda | Baru |
| C10 | Status Undangan (portal klien) | Ringkasan Terkirim/Gagal/Belum + sudah/belum membuka; daftar Gagal yang perlu koreksi nomor dari klien | Ubah |
| C5/C6 | Form Pemesanan / Daftar Tamu | Tambah persetujuan klausul pengiriman (bagian 7.4) | Ubah |

Tampilan mengikuti design system Tahap 1 (navy #14243A, emas #C5A46D). Antrian Kirim harus nyaman dipakai di laptop berdampingan dengan jendela WhatsApp Web (lebar ±50% layar tetap terbaca).

### 5.2 Status Kirim per Tamu

| Status | Arti | Diubah oleh |
|---|---|---|
| **Perlu perbaikan** | Nomor kosong/tidak valid; tidak bisa dikirim | Sistem |
| **Belum** | Siap dikirim | Sistem (saat masuk antrian / kirim ulang) |
| **Terkirim** | Operator sudah menekan kirim di WhatsApp dan mengonfirmasi | Tim / klien |
| **Gagal** | Tidak bisa dikirim (dengan alasan) | Tim / klien |

Catatan: sistem **tidak tahu** apakah pesan sampai atau dibaca (tidak ada webhook). "Terkirim" adalah konfirmasi operator. Sinyal penerimaan yang tersedia hanya **pembukaan link** (bagian 4.5).

```mermaid
stateDiagram-v2
    [*] --> PerluPerbaikan: nomor kosong/tidak valid
    [*] --> Belum: nomor valid
    PerluPerbaikan --> Belum: nomor dikoreksi
    Belum --> Terkirim: operator konfirmasi
    Belum --> Gagal: operator pilih alasan
    Gagal --> Belum: kirim ulang / nomor dikoreksi
    Terkirim --> Belum: kirim ulang (pengingat/undangan ulang)
```

### 5.3 Status Sesi Kirim

| Status | Arti |
|---|---|
| Dijadwalkan | Waktu sesi disepakati dengan klien |
| Berjalan | WhatsApp klien tertaut, tim sedang mengirim |
| Selesai | Logout dikonfirmasi lewat daftar periksa |
| Melewati batas | Sesi terbuka lebih lama dari batas; peringatan tampil |

---

## 6. Aturan Batas Kirim

Tujuannya menjaga akun WhatsApp klien agar tidak dibatasi atau diblokir. WhatsApp tidak mengumumkan angka batas resmi untuk akun biasa, jadi angka di bawah adalah **bawaan yang aman [Asumsi]** dan bisa diatur admin per acara.

| Aturan | Bawaan | Bisa diatur | Ditegakkan oleh sistem |
|---|---|---|---|
| Ukuran batch | 40 pesan (rentang 30 sampai 50) | Ya, 30 sampai 50 | Setelah batch penuh, tombol Kirim terkunci selama istirahat |
| Jeda antar pesan | Minimal 10 detik, ditambah acak 0 sampai 10 detik | Ya, minimal 5 detik | Tombol Kirim berikutnya terkunci dengan hitung mundur |
| Istirahat antar batch | 10 menit, ditambah acak 0 sampai 5 menit | Ya, minimal 5 menit | Hitung mundur di panel sesi |
| Batas per hari per nomor klien | 250 pesan **[Asumsi]** | Ya | Peringatan saat 80%, tombol terkunci saat batas (admin bisa membuka dengan alasan, tercatat) |
| Akun klien baru/jarang dipakai | Batas harian 100, batch 30 | Ya | Admin mencentang "akun baru" di acara |
| Gagal beruntun | 5 Gagal berturut-turut | Ya | Sesi dijeda otomatis, admin diminta memeriksa (kemungkinan nomor dibatasi atau daftar nomor bermasalah) |

Aturan tambahan:
- **Mulai dari tamu terdekat** (keluarga/VIP) yang kemungkinan besar sudah menyimpan nomor klien; urutan bawaan antrian: kategori prioritas dulu.
- **Jadwal kirim** disarankan H-14 sampai H-7, jam 08.00 sampai 20.00 waktu setempat; di luar jam itu tampil peringatan.
- **Acara besar** (> 250 tamu) dibagi ke beberapa hari; Antrian Kirim menampilkan perkiraan jumlah hari.
- **Tidak ada otomatisasi pengiriman:** sistem tidak boleh menekan tombol kirim WhatsApp, mengisi WhatsApp Web lewat skrip, ekstensi browser, atau bot. Setiap pesan dikirim oleh manusia.
- Pesan harus personal (F-WAQ-05) dan relevan; jangan menyertakan promosi Digivit di dalam pesan.

### 6.1 Imbauan untuk Klien (Mencegah Undangan Dikira Penipuan)

Penipuan lewat "undangan pernikahan digital" (misalnya file APK yang dikirim lewat WhatsApp untuk mencuri data atau saldo) sudah dikenal luas, sehingga sebagian tamu waspada terhadap pesan undangan berisi link. Imbauan berikut ditampilkan di portal klien (C12 dan C13) dan dibagikan bersama panduan penautan (F-WAQ-34):

1. **Beri tahu tamu lebih dulu**, misalnya lewat status WhatsApp, grup keluarga/kantor, atau pesan singkat pribadi, bahwa undangan digital akan dikirim dari nomor klien dalam beberapa hari ke depan.
2. **Hanya kirim link ke halaman undangan** (domain resmi Digivit, mis. `https://…/i/[slug]?to=[kode]`). **Jangan pernah mengirim file APK** atau file lain yang harus dipasang. Undangan Digivit cukup dibuka di browser, tanpa unduh aplikasi.
3. **Jangan meminta data atau pembayaran** apa pun di dalam pesan undangan. Pesan hanya berisi salam, detail acara, dan link undangan pribadi.
4. Bila tamu bertanya "ini benar dari Anda?", klien atau keluarga menjawab langsung untuk menenangkan tamu.
5. Gunakan **teks undangan yang sama gaya bahasanya** dengan kebiasaan klien (pilih teks bawaan yang cocok, sunting seperlunya), agar tidak terasa seperti pesan massal dari orang asing.

Kebutuhan sistem terkait:

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-WAQ-60 | Imbauan di atas tampil di C12 (Pilih Teks Undangan) dan C13 (Kirim Sendiri), serta bisa disalin sebagai teks untuk dibagikan klien | P0 |
| F-WAQ-61 | Teks bawaan contoh "pemberitahuan awal" yang bisa dikirim klien ke tamu/grup sebelum undangan (mis. "Insya Allah dalam beberapa hari kami akan mengirim undangan digital lewat WhatsApp ini, berupa link ke halaman undangan, tanpa file yang perlu diunduh") | P1 |
| F-WAQ-62 | Teks undangan bawaan menyertakan kalimat penenang singkat, mis. "Undangan cukup dibuka lewat link di bawah, tanpa perlu mengunduh aplikasi apa pun." | P0 |
| F-WAQ-63 | Validasi teks: tolak teks yang memuat link selain domain Digivit (kecuali link peta yang diizinkan) atau tautan berakhiran `.apk` | P0 |
| F-WAQ-64 | Halaman undangan menampilkan domain resmi yang konsisten dan pratinjau link (Open Graph, F-INV-06) berisi nama acara dan foto, agar tamu melihat pratinjau yang wajar sebelum membuka | P0 |

---

## 7. Keamanan dan Privasi

### 7.1 Prinsip

1. **Sistem tidak menyimpan kredensial atau sesi WhatsApp klien.** Tidak ada penyimpanan QR, token, cookie, kata sandi, atau kode verifikasi WhatsApp di database, log, atau storage Digivit.
2. **Sistem tidak membaca, menyalin, atau menyimpan isi chat klien.** Yang disimpan hanya data antrian: tamu, status, alasan gagal, waktu, operator.
3. **Tidak ada integrasi dengan WhatsApp Web** selain membuka link chat. Tidak ada skrip, ekstensi, atau bot yang berjalan di halaman WhatsApp Web.

### 7.2 Aturan Operasional Tim

- WhatsApp Web dibuka di **laptop milik Digivit** dengan **profil browser khusus** pengiriman (bukan profil pribadi), terkunci kata sandi layar, tidak ditinggal tanpa pengawasan saat sesi berjalan.
- Satu sesi = satu klien. Tidak boleh ada dua akun klien tertaut bersamaan di profil yang sama.
- Tim hanya membuka chat dengan tamu yang ada di Antrian Kirim. Tim tidak membuka, membaca, mencari, mengekspor, atau memotret chat lain.
- Tim tidak membalas pesan tamu atas nama klien kecuali klien memintanya secara tertulis untuk kasus tertentu.
- Tim tidak menyimpan nomor tamu di kontak WhatsApp/HP tim.
- Setelah selesai: logout dari WhatsApp Web, klien memastikan perangkat hilang dari daftar Perangkat Tertaut, data browser profil dibersihkan bila perlu, daftar periksa F-WAQ-32 dicentang.
- Klien bisa memutus tautan kapan saja dari HP-nya (WhatsApp > Perangkat Tertaut > pilih perangkat > Keluar).
- Catatan teknis untuk panduan klien: WhatsApp membatasi jumlah perangkat tertaut dan perangkat tertaut bisa keluar otomatis bila HP utama lama tidak aktif; cek ulang ketentuan terbaru di FAQ resmi WhatsApp saat menulis panduan.

### 7.3 Data dan Akses di Sistem

- Antrian Kirim hanya bisa diakses admin (RLS `vendor_id`) dan klien pemilik acara untuk bagian "kirim sendiri" (RLS `client_id`).
- Nomor HP di portal klien tetap disamarkan sebagian kecuali di halaman kirim sendiri (klien memang perlu nomornya untuk mengirim).
- Aksi sensitif dicatat di `audit_logs`: mulai/akhiri sesi, buka kunci batas harian, ubah teks setelah dikunci, ubah nomor tamu, ekspor antrian.
- Endpoint pencatatan pembukaan undangan: rate limit, tanpa data pribadi selain kode tamu; tidak menyimpan alamat IP lengkap **[Usulan]**.
- Data antrian dan pembukaan ikut kebijakan retensi PRD 9.2 (bawaan 90 hari pasca-acara **[Asumsi]**).

### 7.4 Klausul Keamanan untuk Perjanjian Layanan (draf, perlu ditinjau penasihat hukum)

Ditampilkan di form pemesanan (C5) dan wajib disetujui klien bila memilih pengiriman oleh tim:

1. Klien memberi izin kepada tim Digivit untuk menautkan akun WhatsApp klien ke perangkat milik Digivit **hanya untuk mengirim undangan acara** kepada daftar tamu yang diserahkan klien, selama sesi yang dijadwalkan.
2. Klien menyatakan berhak membagikan nomor tamu untuk keperluan undangan acara.
3. Digivit tidak menyimpan kredensial WhatsApp klien dan tidak membaca, menyalin, atau menyimpan isi percakapan lain milik klien.
4. Digivit tidak membalas pesan tamu atas nama klien tanpa izin tertulis klien.
5. Digivit melakukan logout setelah setiap sesi dan meminta klien memastikannya di menu Perangkat Tertaut; klien dapat memutus tautan kapan saja.
6. Digivit mengirim secara bertahap untuk mengurangi risiko, tetapi **tidak menjamin** akun WhatsApp klien bebas dari pembatasan oleh WhatsApp; pembatasan akun berada di luar kendali Digivit.
7. Nomor tamu hanya dipakai untuk undangan acara ini, tidak untuk promosi Digivit, dan dihapus sesuai kebijakan retensi.
8. Bila klien memilih mengirim sendiri, klien bertanggung jawab atas pengiriman dari HP-nya; Digivit menyediakan daftar link dan panduan.

---

## 8. Perubahan Data

Rekomendasi: **pakai tabel `broadcasts` dan `broadcast_recipients` yang sudah ada di PRD** (enum `channel` sudah punya `whatsapp_manual`), ditambah kolom dan tabel berikut. Claude Code boleh menyesuaikan nama selama artinya sama.

**broadcasts** (tambahan)
| Kolom | Tipe | Keterangan |
|---|---|---|
| channel | enum | dipakai `whatsapp_manual` |
| message_text | text | teks undangan final dengan variabel |
| message_text_locked_at | timestamptz null | waktu admin mengunci teks |
| rules | jsonb | ukuran batch, jeda, istirahat, batas harian, flag akun baru |
| client_self_send | boolean | opsi klien kirim sendiri aktif |
| kind | enum(invitation, reminder) | undangan atau pengingat |

`provider_template_name` boleh null untuk `whatsapp_manual`.

**broadcast_recipients** (tambahan/penyesuaian)
| Kolom | Tipe | Keterangan |
|---|---|---|
| status | enum | tambah nilai: `pending` (Belum), `needs_fix` (Perlu perbaikan); `sent` = Terkirim, `failed` = Gagal. `queued/delivered/read` tetap untuk kanal API |
| fail_reason | enum(not_on_whatsapp, wrong_number, not_sent, other) null | |
| sender | enum(team, client) null | siapa yang mengirim |
| sent_by | uuid null | admin/klien yang mengonfirmasi |
| session_id | uuid FK null | sesi kirim |
| batch_no | int null | |
| attempt | int | percobaan ke-n, mulai 1 |
| phone_used | text | nomor yang dipakai saat kirim (jejak bila nomor tamu dikoreksi) |
| locked_by, locked_until | uuid, timestamptz null | kunci baris singkat (F-WAQ-26) |

**send_sessions** (baru)
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| event_id | uuid FK | |
| broadcast_id | uuid FK | |
| operator_id | uuid FK | admin yang mengirim |
| device_label | text | mis. "Laptop Digivit 1" |
| status | enum(scheduled, running, ended) | |
| scheduled_at, started_at, ended_at | timestamptz | |
| sent_count, failed_count | int | |
| logout_checklist | jsonb | centang daftar periksa dan waktunya |

**guest_invitation_opens** (baru; atau kolom ringkas di `guests`)
| Kolom | Tipe | Keterangan |
|---|---|---|
| guest_id | uuid PK/FK | |
| first_opened_at | timestamptz | |
| last_opened_at | timestamptz | |
| open_count | int | |

**message_templates** (baru, untuk teks bawaan)
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| title | text | mis. "Formal", "Santai", "Islami" |
| body | text | dengan variabel |
| active | boolean | |
| sort_order | int | |

Pilihan klien disimpan di pesanan (`orders.wa_message_template_id` + `orders.wa_message_text`) lalu disalin ke `broadcasts.message_text` saat antrian dibuat.

---

## 9. Kriteria Selesai

Tahap 4b dianggap selesai bila semua butir berikut terbukti (didemokan ke Bimo dengan data demo):

**Teks undangan**
- [ ] Admin bisa membuat/mengubah teks bawaan; klien bisa memilih dan menyunting di portal; pratinjau menampilkan nama tamu sungguhan.
- [ ] Teks tanpa `{nama_tamu}` atau `{link_undangan}` ditolak dengan pesan jelas.
- [ ] Varian salam (bila P1 dikerjakan) menghasilkan teks berbeda antar tamu tetapi tetap sama untuk tamu yang sama.

**Antrian dan kirim**
- [ ] Antrian bisa dibuat hanya untuk pesanan *Siap disebar*/*Disebar*; tamu tanpa nomor valid masuk "Perlu perbaikan".
- [ ] Tombol Kirim membuka chat di satu tab bernama yang sama, dengan nomor dan teks (termasuk baris baru dan emoji) terisi benar, baik lewat `web.whatsapp.com/send` di laptop maupun `wa.me` di HP. Diuji manual pada minimal satu nomor sungguhan.
- [ ] Tandai Terkirim/Gagal berfungsi; Gagal wajib beralasan; status tersimpan dan tampil real-time di layar admin lain.
- [ ] Filter Belum/Terkirim/Gagal/Perlu perbaikan/Belum membuka berfungsi; kirim ulang mengembalikan tamu ke Belum dan menaikkan `attempt`.
- [ ] Tamu yang ditambahkan setelah antrian dibuat otomatis masuk sebagai Belum.
- [ ] Admin bisa menandai pesanan *Disebar* dari Antrian Kirim.

**Batas kirim**
- [ ] Jeda antar pesan dan istirahat antar batch ditegakkan (tombol terkunci dengan hitung mundur) dan bisa diatur per acara dalam rentang yang diizinkan.
- [ ] Batas harian memberi peringatan di 80% dan mengunci di 100%; buka kunci oleh admin tercatat di audit log.
- [ ] Lima Gagal berturut-turut menjeda sesi.

**Sesi dan keamanan**
- [ ] Tombol Kirim (pengirim tim) hanya aktif saat sesi berjalan; sesi tidak bisa ditutup tanpa daftar periksa logout.
- [ ] Peringatan sesi terbuka > 4 jam tampil di dashboard.
- [ ] Tidak ada kode yang menyimpan data sesi WhatsApp atau berinteraksi dengan halaman WhatsApp Web (diperiksa lewat review kode).
- [ ] RLS: klien hanya melihat tamu acaranya; admin hanya `vendor_id`-nya.

**Klien kirim sendiri (bila P1 dikerjakan)**
- [ ] Halaman C13 tampil hanya bila opsi aktif; status yang ditandai klien terlihat di A20 dengan pengirim = klien; tidak ada tamu yang muncul di dua daftar sekaligus.

**Imbauan anti-penipuan**
- [ ] Imbauan 6.1 tampil di C12 dan C13 dan bisa disalin; teks bawaan memuat kalimat "tanpa perlu mengunduh aplikasi".
- [ ] Teks berisi link selain domain Digivit/peta yang diizinkan atau berakhiran `.apk` ditolak.

**Pelacakan pembukaan**
- [ ] Membuka link pribadi di browser HP mencatat `first_opened_at`; mengambil URL tanpa menjalankan JavaScript (simulasi crawler, mis. `curl`) **tidak** mencatat pembukaan.
- [ ] Pratinjau oleh admin/klien tidak tercatat; RSVP dihitung sebagai sudah membuka.
- [ ] C10 Status Undangan menampilkan ringkasan Terkirim/Gagal/Belum dan sudah/belum membuka.

**Kualitas**
- [ ] Tampilan sesuai design system; A20 nyaman dipakai di setengah layar laptop.
- [ ] Uji otomatis untuk: pembentukan teks (variabel, varian, encoding), normalisasi nomor, transisi status, aturan jeda/batch/batas harian.

---

## 10. Di Luar Cakupan

- Integrasi **WhatsApp Business API / Cloud API / BSP** (F-BRD-01 sampai F-BRD-04, F-BRD-09 tetap di backlog sampai diputuskan ulang).
- **Gateway QR tidak resmi** atau layanan pihak ketiga yang mengendalikan WhatsApp Web.
- Segala bentuk **pengiriman otomatis**: bot, skrip, ekstensi browser, otomasi klik/ketik di WhatsApp Web.
- Membaca status terkirim/dibaca dari WhatsApp (centang biru) atau membaca balasan tamu.
- Mengelola balasan tamu atau inbox bersama.
- Mengirim gambar/kartu undangan sebagai lampiran (link wa.me hanya mendukung teks; pratinjau link mengandalkan Open Graph F-INV-06).
- Pengiriman lewat email dan SMS (F-BRD-11 tetap terpisah).
- Pengingat otomatis terjadwal ke tamu (F-BRD-08); di Tahap 4b pengingat dikirim manual lewat kirim ulang jenis "pengingat".
- Pencatatan biaya pesan (F-BRD-09), karena cara ini tidak berbiaya per pesan.
- Penjadwalan sesi dengan kalender eksternal.

---

## 11. Bentrokan dengan PRD

Bagian ini mencatat perbedaan dengan PRD v0.6. PRD **tidak diubah**; teks perubahan siap tempel untuk PRD ada di file terpisah `Usulan-Perubahan-PRD-Broadcast.md`.

### 11.1 Alasan Perubahan Skema (keputusan founder, 4 Des 2026)

**Skema lama (PRD v0.6):** sistem Digivit mengirim undangan secara otomatis **dari nomor khusus Digivit, atas nama klien**, lewat WhatsApp Business API.

**Skema baru:** undangan dikirim **dari nomor WhatsApp klien sendiri** (semi-manual, lihat bagian 1.1).

Alasan Bimo meninggalkan skema lama:

1. **Rentan dikira penipuan.** Tamu menerima pesan dari nomor asing yang mengaku mewakili klien lalu meminta tamu membuka link. Pola ini sama dengan modus penipuan "undangan digital palsu" yang sudah dikenal masyarakat, sehingga tamu bisa curiga, mengabaikan, atau melaporkan pesan tersebut.
2. **Satu nomor Digivit menanggung semua klien.** Bila banyak tamu melaporkan atau memblokir nomor Digivit, WhatsApp dapat membatasi atau memblokir nomor itu, dan **pengiriman untuk semua klien ikut terhenti**, bukan hanya satu acara.
3. **Nomor klien jauh lebih dipercaya.** Tamu mengenal nama dan nomor klien (keluarga, teman, rekan kerja), sehingga undangan lebih mungkin dibuka, dan balasan atau ucapan tamu langsung sampai ke klien.
4. **Risiko tersebar, tidak terpusat.** Bila ada pembatasan, dampaknya hanya pada satu akun klien dan bisa dikurangi dengan batas kirim (bagian 6) serta imbauan ke klien (bagian 6.1).

Konsekuensi yang diterima: tidak ada status terkirim/dibaca otomatis (diganti konfirmasi operator dan pelacakan pembukaan link), klien perlu memindai QR sekali, dan muncul aturan keamanan sesi tertaut (bagian 7).

### 11.2 Daftar Bentrokan

| # | Bagian PRD | Isi PRD | Dokumen ini | Saran |
|---|---|---|---|---|
| 1 | 4.1 langkah 7, 4.7, M14 (F-BRD-01 s/d 04), Tahap 2 roadmap | Broadcast **otomatis oleh sistem** lewat WhatsApp resmi (Meta Cloud API direkomendasikan) | Semi-manual: tim menekan Kirim per tamu, dikirim manusia | M14 API ditunda ke backlog; perbarui PRD ke v0.7 |
| 2 | Asumsi 16.2 no. 6, keputusan 17.1 "Siapa yang mengirim broadcast" | Sistem mengirim otomatis **dari nomor khusus Digivit, atas nama klien** | Dikirim **dari nomor WhatsApp klien sendiri** (alasan di 11.1) | Perbarui asumsi; klausul 7.4 menggantikan kebutuhan nomor khusus Digivit |
| 3 | Metrik 15: "Klien yang perlu mengirim undangan sendiri = 0" | Klien terima beres | Standar tetap tim yang mengirim, tetapi klien harus memindai QR, dan ada opsi kirim sendiri | Metrik tetap berlaku untuk paket standar; opsi kirim sendiri dicatat terpisah (mis. untuk paket hemat) |
| 4 | Metrik 15: "≥ 95% delivered" | Dari webhook penyedia | Tidak ada data delivered; diganti "Terkirim" (konfirmasi operator) dan "sudah membuka" | Ubah definisi metrik |
| 5 | 11.2 `broadcast_recipients.status` | `queued, sent, delivered, read, failed` dari webhook | Tambah `pending`, `needs_fix`; status diisi operator | Lihat bagian 8 |
| 6 | 9.1 Keamanan (broadcast) | Token API di server, webhook diverifikasi | Tidak ada token; tambah aturan "tidak menyimpan kredensial WhatsApp klien" dan sesi tertaut | Tambahkan ke 9.1 |
| 7 | Risiko 16.1 "Akun/nomor WhatsApp dibatasi" | Mitigasi: API resmi | Risiko kini di **akun klien**; mitigasi: batas kirim, pesan personal, imbauan 6.1, klausul tanpa jaminan | Perbarui tabel risiko; tambahkan risiko "undangan dikira penipuan" dan "privasi chat klien terlihat oleh tim" |
| 8 | Status pesanan 4.3 *Disebar* | "broadcast dikirim" (otomatis) | Ditandai admin setelah tidak ada tamu berstatus Belum | Sesuaikan keterangan status |
| 9 | F-GST-06 dan F-BRD-10 (tombol `wa.me` + template pesan) | Cadangan sederhana | Diperluas menjadi Antrian Kirim lengkap | F-WAQ menggantikan F-BRD-10 |
| 10 | Pelacakan pembukaan undangan | Tidak ada di PRD (hanya status *read* dari webhook) | Kebutuhan baru F-WAQ-50 s/d 55 + entitas baru | Tambahkan ke PRD |
| 11 | Penomoran tahap | PRD memakai Tahap 1 sampai 3 (roadmap bisnis) | "Tahap 4b" mengikuti **tahapan kerja Claude Code** di Prompt Pembuka (Tahap 4 = Client Portal) | Tidak bentrok secara isi, hanya beda penomoran |
| 12 | F-BRD-08 pengingat otomatis H-1 | Otomatis | Manual lewat kirim ulang jenis pengingat | Otomatis kembali bila API dipakai |

---

## 12. Pertanyaan Terbuka

1. Apakah opsi "klien kirim sendiri" menjadi paket lebih murah, atau sekadar pilihan tanpa beda harga?
2. Berapa kali kirim ulang/pengingat termasuk dalam paket?
3. Apakah sesi penautan boleh lewat video call, atau harus tatap muka?
4. Siapa yang menyiapkan teks bawaan pertama (berapa gaya: formal, santai, islami, dsb.)?
5. Angka batas harian 250 dan batch 40: setuju sebagai bawaan, atau ingin lebih konservatif?
6. Klausul 7.4: perlu ditinjau penasihat hukum (terkait UU PDP, sejalan dengan pertanyaan terbuka PRD no. 32)?
7. Apakah WhatsApp Business API tetap direncanakan untuk masa depan (mis. setelah legalitas usaha siap), atau semi-manual menjadi cara tetap?
