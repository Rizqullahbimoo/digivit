# Keputusan Founder

Catatan keputusan founder yang **belum** tertulis di `docs/PRD.md` atau yang mengubah/memperjelas PRD.
Bila PRD dan dokumen ini berbeda, ikuti keputusan terbaru di sini, lalu tanyakan founder bila ragu.
Keputusan baru ditambahkan di bagian bawah tahap terkait, dengan tanggal.

Dokumen terkait:
- `docs/Perbaikan-Tertunda.md`: perbaikan yang disetujui untuk dikerjakan nanti.
- `docs/Usulan-Perubahan-PRD-Broadcast.md`: usulan perubahan PRD (belum diterapkan ke PRD).
- `docs/Kebutuhan-Antrian-Kirim-WhatsApp.md`: kebutuhan Tahap 4b.

## Cara kerja

- Digivit dibangun per tahap: 1 Brand & Design System, 2 Dashboard Admin, 3 Usher, 4 Portal Klien,
  4b Antrian Kirim WhatsApp, 5 Template Undangan, 6 Integrasi (Supabase, Midtrans, WhatsApp, deploy) & QA.
- Setiap tahap selesai, dilaporkan ke founder (ringkasan, cara membuka, screenshot 375 & 1440 px,
  hasil lint/typecheck/tes/build, pertanyaan terbuka), lalu **berhenti** sampai founder menyetujui tahap berikutnya.
- Commit/push hanya atas permintaan founder.
- Jangan membuat keputusan bisnis baru (harga, refund, kuota, hak akses, alur): tanyakan founder.

## Umum & tampilan

- **2026-12-02** Status pesanan mengikuti PRD 4.3. Ke-14 kode status (snake_case) disetujui; `lib/status.ts` adalah sumber tunggal.
- **2026-12-02** Status isi undangan, status broadcast, dan status kirim per penerima tetap tiga set terpisah.
- **2026-12-02** Logo saat ini sementara. Logo final dari founder, diganti lewat `components/brand/logo-paths.ts`.
- **2026-12-02** Paket, harga, dan penyedia WhatsApp tetap berlabel DEMO sampai diputuskan.
- **2026-12-04** Semua tombol harus terlihat "timbul" agar jelas bisa ditekan.
- **2026-12-06** Efek timbul yang tebal ditolak ("terlalu button"). Pakai versi halus: garis dalam 1 px di bawah + bayangan ringan,
  tekan turun 1 px. Gunakan komponen `Button` atau utilitas `btn-raised`. Tombol nonaktif tetap datar.
  Tab, header urut tabel, chip filter, dan menu navigasi dibiarkan datar (belum dikonfirmasi founder).

## Tahap 2: Dashboard admin

- **2026-12-03** Grafik dashboard menunggu Tahap 3 (PRD F-RPT-06); catatan di dashboard cukup.
- **2026-12-03** F-ORD-09 (admin membuat pesanan untuk klien) adalah P0, sudah dibangun.
- **2026-12-03** Kuota paket hanya **peringatan**. Pemblokiran atau upsell menunggu paket & harga final.
- **2026-12-03** Klien membatalkan → DP hangus. Admin menolak/membatalkan → status DP "perlu ditinjau", tidak pernah hangus otomatis;
  dikembalikan penuh bila bukan kesalahan klien.
- **2026-12-03** Pelunasan jatuh tempo H-1, batas akhir akhir hari H+1 (waktu lokal acara). Hasil buku tamu dikunci sampai lunas.
- **2026-12-03** Akses usher berlaku H-1 sampai H+1.

## Tahap 3: Usher & walk-in

- **2026-12-04** Walk-in mandiri (`/w/[token]`, mode kios) dibangun (PRD P0).
- **2026-12-04** Scan berbunyi + bergetar, bisa dimatikan.
- **2026-12-04** Jumlah pendamping bawaan = pendamping dari RSVP, selain itu 0.
- **2026-12-04** Walk-in wajib mengisi nomor HP **atau** email.
- **2026-12-04** Mode kios kembali ke awal setelah 10 detik.
- **2026-12-04** Walk-in yang belum dicocokkan dengan tamu undangan boleh untuk sekarang, tapi wajib diperbaiki nanti
  (lihat `Perbaikan-Tertunda.md` #1).
- **2026-12-04** Uji kamera di HP asli hanya setelah deploy atau lewat tunnel HTTPS, jangan lewat IP laptop.

## Tahap 4: Portal klien & pembayaran

- **2026-12-04** Login klien: email + kata sandi (F-ORD-10 / PRD Q10). DEMO sampai Supabase Auth.
- **2026-12-04** Batas bayar DP: 2 × 24 jam setelah klien mengirim form pesanan; lewat itu pesanan kedaluwarsa otomatis (PRD Q5).
- **2026-12-04** Revisi pratinjau undangan: maksimal 3 permintaan oleh klien; setelah itu tombol "Minta Revisi"
  diganti ajakan menghubungi admin (PRD Q11).
- **2026-12-04** Klien boleh menambah/mengubah tamu di portal sampai pratinjau disetujui (sebelum "Siap disebar");
  setelah itu lewat admin (PRD Q12).
- **2026-12-05** Format nomor invoice `INV/DGV/YYYY/MM/NNNN` (unik dan berurutan; ganti "DGV" bila nama brand berubah).
  NPWP opsional selama belum PKP; invoice memuat nama usaha, alamat, kontak.
- **2026-12-05** Pelunasan lebih awal (sebelum H-1) boleh; H-1 adalah batas, bukan tanggal paling awal.
  Catat tanggal bayar sebenarnya; invoice langsung lunas.
- **2026-12-05** Bila nanti paket/jumlah tamu bisa berubah setelah bayar, tagih selisihnya (invoice baru), jangan menolak
  (lihat `Perbaikan-Tertunda.md` #3).

## Tahap 4b: Antrian Kirim WhatsApp semi-manual

- **2026-12-05** Halaman link pribadi tamu (`/g`, `/i`) dan penanda "sudah membuka" ditunda ke Tahap 5 (sudah dibangun di Tahap 5).
- **2026-12-05** Halaman broadcast API lama (Tahap 2): menu dialihkan ke Antrian Kirim. Komponen halamannya dihapus pada 2026-12-06;
  fungsi `sendBroadcast` lewat `MessagingService` tetap ada untuk backlog.
- **2026-12-05** Klausul 7.4 tampil di form pesanan sebagai **DRAF** (menunggu tinjauan hukum), centang wajib,
  teks di satu file konfigurasi (`config/whatsapp.ts`). Tetap DRAF sampai ditinjau hukum, sebelum dipakai klien sungguhan.
- **2026-12-05** Cakupan: semua P0 + semua P1 (termasuk klien mengirim sendiri, C13).
- **2026-12-05** Jangan mengubah `docs/PRD.md` untuk broadcast; usulan perubahan ada di `docs/Usulan-Perubahan-PRD-Broadcast.md`.
- **2026-12-05** Batas harian dihitung per nomor klien (tim + klien mengirim sendiri digabung). Sisa kuota selalu tampil di halaman Antrian Kirim.
- **2026-12-05** Persetujuan klausul 7.4 yang diberikan di luar portal dicatat admin (lewat WhatsApp/tatap muka/lainnya + tanggal + catatan +
  nama admin). Pesanan lama tampil "Belum ada catatan persetujuan" dan tidak diisi mundur.
- **2026-12-05** Status "Disebar" tetap tombol manual (admin bisa menunda untuk tamu tambahan); tampilkan ajakan
  "semua tamu sudah terkirim, tandai Disebar?".
- **2026-12-05** Pemberitahuan awal tidak boleh memaksa "Insya Allah": admin memilih pembuka per acara: Netral (bawaan) / Islami / Formal.

## Tahap 5: Template undangan

- **2026-12-06** `/g/[kode]` = undangan pribadi lengkap (template + nama tamu + RSVP + QR). `/i/[slug]` = versi umum tanpa nama/RSVP/QR
  untuk dibagikan ke grup. Link di pesan WhatsApp tetap `/g`.
- **2026-12-06** RSVP punya pesan opsional untuk tuan rumah (maks. 300 karakter), hanya terlihat klien & admin, tidak pernah publik.
- **2026-12-06** Foto asli menyusul; sementara memakai foto DEMO berlabel.
- **2026-12-06** Adat/Nusantara punya varian budaya: Jawa, Sunda, Minang, Aceh, Lampung, Batak. Klien memilih budaya di form pesanan
  saat memilih Adat. Satu undangan = satu budaya; motif tidak dicampur.
- **2026-12-06** Motif budaya saat ini **sementara**. Founder akan memberikan referensi motif per budaya; ganti di
  `templates/undangan/adat-nusantara/motifs.tsx`.
- **2026-12-06** Judul pembuka umum untuk semua budaya: "Undangan Pernikahan" (bukan istilah daerah).
- **2026-12-06** Musik mengikuti permintaan klien di form pesanan (pakai / tanpa musik, catatan lagu opsional).
  Admin yang mengunggah file lagu per acara; tidak ada pustaka lagu bawaan (lagu sintetis di `config/music.ts` hanya DEMO).
- **2026-12-06** Satu file musik per acara (maks. 8 MB, MP3/M4A/AAC/OGG), diputar berulang. Unggahan baru menggantikan yang lama.
- **2026-12-06** Musik **wajib autoplay** saat tamu membuka undangan. Karena browser memblokir suara sebelum ada interaksi,
  musik mulai pada sentuhan pertama (biasanya "Buka Undangan"). Tombol jeda selalu ada; pratinjau admin/klien tidak memutar sendiri.
  Keputusan ini menggantikan keputusan awal Tahap 5 ("tidak autoplay").
- **2026-12-06** Lagu biasanya lagu pop umum, lagu bernuansa pernikahan, atau mars korporat. Founder tidak menjadikan lisensi
  sebagai penghalang; tidak ada peringatan lisensi di UI.
- **2026-12-06** File yang tidak terpakai boleh dihapus.
- **2026-12-06** Branch `main` dibuat dari Tahap 5 dan di-push ke GitHub bersama semua branch tahap.

## Tahap 6: Integrasi

- **2026-12-06** Urutan: Supabase dulu (database, login admin/klien, storage privat, RLS), lalu deploy, lalu Midtrans.
- **2026-12-06** Project Supabase belum ada; founder membuatnya (region Singapura) dan mengisi kunci sendiri ke `.env.local`.
- **2026-12-06** Midtrans memakai **sandbox** dulu; produksi setelah akun disetujui Midtrans.
- **2026-12-06** Belum ada domain, jadi email (Resend) ditunda. Sementara reset kata sandi lewat admin.
- **2026-12-07** Paket & pengaturan vendor sudah di Supabase (bagian 1); login admin lewat Supabase Auth.
- **2026-12-07** Pesanan, klien + login klien, acara, tamu, check-in, undangan, dan antrian kirim saling terkait di database (relasi wajib), jadi **dibangun bertahap tetapi dinyalakan sekaligus**: tiap bagian di-commit dan dites ke Postgres lokal, aplikasi tetap memakai DEMO untuk data ini sampai semua siap, lalu satu saklar (`DATA_STORE=supabase`) memindahkan semuanya. Relasi (foreign key) tidak dilonggarkan.
- **2026-12-07** Project Supabase ternyata dibuat di region **Sydney (ap-southeast-2)**, bukan Singapura. Founder **menerima Sydney** (tidak membuat ulang project); latensi sedikit lebih tinggi dari Indonesia.
- **2026-12-07** Founder menyetujui perbaikan saran Supabase Advisors: fungsi bantu RLS dipindah ke skema `private` dan `search_path` dikunci (migrasi 0004), indeks foreign key + kebijakan RLS lebih hemat (migrasi 0005). Diterapkan ke project lewat MCP Supabase.
- **2026-12-07** Konfigurasi MCP Supabase (`.mcp.json`, tanpa kunci rahasia) di-commit ke repo. Akses MCP penuh (baca + tulis); setiap perubahan database tetap lewat file migrasi yang dites dulu.
- **2026-12-07** Akses data pakai **koneksi Postgres langsung** lewat pooler Supabase (`DATABASE_URL`), dengan transaksi penuh dan RLS tetap berlaku (peran `authenticated` + klaim JWT per transaksi). Bukan logika bisnis di fungsi SQL.
- **2026-12-08** Login klien pindah ke **Supabase Auth** bersama saklar `DATA_STORE=supabase`. Link atur ulang kata sandi **tidak pernah ditampilkan di layar** di luar mode DEMO; dikirim lewat email **Resend** (bermerek Digivit, perlu `RESEND_API_KEY` + `EMAIL_FROM` dengan domain terverifikasi). Selama kunci Resend belum diisi, link hanya tercatat di log server dan tim meneruskannya manual.
- **2026-12-08** Klien bisa **masuk dengan Google** (tombol "Masuk dengan Google"), selain email + kata sandi. Lupa kata sandi → **link verifikasi dikirim ke email** (bukan kode).
- **2026-12-08** Katalog paket bisa dilihat **tanpa login** (`/paket` dan tab **Katalog** di portal klien); memesan paket wajib login.

## Masih menunggu founder

- Logo final.
- Paket & harga final (sekarang DEMO di `config/demo.ts`).
- Penyedia WhatsApp API (sekarang `MESSAGING_PROVIDER=mock`).
- Tinjauan hukum klausul 7.4.
- Domain (untuk email Resend dan alamat publik undangan).
- Referensi motif per budaya Adat.
- Foto asli untuk contoh template.
- Apakah tab, header tabel, chip filter, dan menu juga perlu tampil timbul.
