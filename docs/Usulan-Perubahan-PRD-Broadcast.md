# Usulan Perubahan PRD Digivit: Bagian Broadcast (v0.6 → v0.7)

| Item | Keterangan |
|---|---|
| Untuk dokumen | `PRD-Buku-Tamu-Digital.md` (v0.6) |
| Tanggal | 4 Desember 2026 |
| Dasar | Keputusan founder 4 Des 2026: pengiriman undangan semi-manual dari nomor WhatsApp klien. Rincian di `Kebutuhan-Antrian-Kirim-WhatsApp.md` (M15, F-WAQ-xx) |
| Status | **Belum diterapkan.** File PRD tidak diubah. Teks di bawah siap tempel bila Bimo setuju |

Cara pakai: setiap butir berisi **lokasi**, teks **lama** (kutipan persis dari PRD v0.6), dan teks **baru**. Ganti teks lama dengan teks baru. Butir bertanda *Tambah* disisipkan di lokasi yang disebut.

---

## 1. Kepala dokumen

**Lama:** `| Versi dokumen | 0.6 (draf, keputusan founder putaran 2) |`

**Baru:** `| Versi dokumen | 0.7 (draf, pengiriman undangan semi-manual dari nomor klien) |`

---

## 2. Bagian 1 Ringkasan (paragraf kedua)

**Lama:**
> …lalu admin memverifikasi pesanan, menyiapkan undangan dari template, dan **sistem mengirim undangan otomatis** (broadcast) ke setiap tamu berisi link pribadi dengan QR tamu tersebut. Pelunasan dilakukan jatuh tempo H-1 acara (batas akhir H+1). Prinsipnya: klien **terima beres**, tidak perlu mengirim undangan satu per satu.

**Baru:**
> …lalu admin memverifikasi pesanan, menyiapkan undangan dari template, dan **tim Digivit mengirim undangan dari nomor WhatsApp klien** (ditautkan sementara lewat WhatsApp Web) ke setiap tamu, berisi pesan personal dan link pribadi dengan QR tamu tersebut. Sistem menyiapkan teks dan link kirim per tamu serta mencatat status kirimnya di halaman Antrian Kirim. Pelunasan dilakukan jatuh tempo H-1 acara (batas akhir H+1). Prinsipnya: klien **hampir terima beres**; klien cukup memilih teks undangan dan memindai QR sekali, tim yang mengirim.

---

## 3. Bagian 2.1 Tujuan Produk (butir 2)

**Lama:** `2. Menggantikan undangan cetak dengan undangan digital yang dikirim otomatis ke setiap tamu, lengkap dengan QR pribadi untuk masuk.`

**Baru:** `2. Menggantikan undangan cetak dengan undangan digital yang dikirim dari nomor WhatsApp klien ke setiap tamu, lengkap dengan QR pribadi untuk masuk.`

---

## 4. Bagian 3 Proposisi Nilai (baris Undangan)

**Lama:** `| Undangan | Dicetak, diantar/dikirim satu per satu; biaya cetak dan kurir | Undangan digital dengan link pribadi per tamu, dikirim otomatis lewat WhatsApp |`

**Baru:** `| Undangan | Dicetak, diantar/dikirim satu per satu; biaya cetak dan kurir | Undangan digital dengan link pribadi per tamu, dikirim tim Digivit dari nomor WhatsApp klien dengan pesan personal |`

---

## 5. Bagian 4.1 Langkah-langkah (baris 7)

**Lama:**
> `| 7 | Sistem mengirim undangan otomatis (broadcast) | Admin memicu, sistem mengirim | Ya | Admin menyiapkan pesan dan menekan kirim (atau menjadwalkan); **sistem mengirim otomatis** ke setiap tamu lewat WhatsApp (layanan pesan resmi), berisi undangan dan **link pribadi per tamu** yang memuat QR tamu tersebut. Klien tidak perlu mengirim satu per satu. |`

**Baru:**
> `| 7 | Tim mengirim undangan dari nomor WhatsApp klien | Klien memilih teks + memindai QR; tim mengirim | Ya (semi-manual) | Klien memilih teks undangan di portal. Sistem membuat **pesan personal dan link kirim per tamu** (nama tamu, detail acara, **link pribadi** yang memuat QR). Klien menautkan WhatsApp-nya ke laptop tim lewat WhatsApp Web (scan QR sekali); tim menekan Kirim per tamu di halaman **Antrian Kirim**, mengirim bertahap, menandai Terkirim/Gagal, lalu logout. Opsi: klien mengirim sendiri dari HP lewat daftar link. Lihat 4.7. |`

---

## 6. Bagian 4.2 Diagram Proses Bisnis

**Lama:** `R -- Setuju --> S7[7. Sistem kirim undangan otomatis<br/>link pribadi + QR per tamu]`

**Baru:** `R -- Setuju --> S7[7. Tim kirim undangan dari nomor klien<br/>Antrian Kirim, link pribadi + QR per tamu]`

---

## 7. Bagian 4.3 Status Pesanan

**Lama (diagram):** `SiapDisebar --> Disebar: broadcast dikirim`

**Baru:** `SiapDisebar --> Disebar: semua tamu di Antrian Kirim diproses`

**Lama (tabel):** `| Disebar | Broadcast terkirim | Admin |`

**Baru:** `| Disebar | Tidak ada lagi tamu berstatus "Belum" di Antrian Kirim (semua Terkirim atau Gagal final); ditandai admin | Admin |`

---

## 8. Bagian 4.7 (ganti seluruh isi bagian)

**Judul lama:** `### 4.7 Pengiriman Undangan via WhatsApp: Opsi Penyedia`

**Baru (judul + isi):**

```markdown
### 4.7 Pengiriman Undangan via WhatsApp (diputuskan: semi-manual dari nomor klien)

**Keputusan founder (4 Des 2026):** undangan dikirim **dari nomor WhatsApp klien sendiri** secara semi-manual. Bukan WhatsApp Business API, dan bukan gateway QR tidak resmi.

**Alasan meninggalkan skema lama** (sistem mengirim otomatis dari nomor khusus Digivit atas nama klien):
1. **Rentan dikira penipuan.** Pesan dari nomor asing yang mengaku mewakili klien lalu meminta tamu membuka link mirip modus penipuan "undangan digital palsu", sehingga tamu bisa curiga, mengabaikan, atau melaporkannya.
2. **Satu nomor menanggung semua klien.** Bila nomor Digivit dilaporkan dan diblokir WhatsApp, pengiriman untuk semua klien ikut terhenti.
3. **Nomor klien jauh lebih dipercaya.** Tamu mengenal nama dan nomor klien, sehingga undangan lebih mungkin dibuka dan balasan tamu langsung sampai ke klien.

**Cara kerja:**
1. Klien menyerahkan daftar tamu (nama + nomor HP) dan memilih teks undangan.
2. Sistem membuat link kirim per tamu (`web.whatsapp.com/send` di laptop, `wa.me` di HP) berisi teks personal: nama tamu, detail acara, link undangan/QR pribadi.
3. Klien menautkan WhatsApp-nya ke laptop tim lewat WhatsApp Web (Perangkat Tertaut, scan QR sekali). Tim mengirim per tamu dari halaman admin **Antrian Kirim** (status Belum/Terkirim/Gagal, filter kirim ulang, pelacakan tamu yang belum membuka undangan), lalu logout setelah selesai.
4. Opsi: klien mengirim sendiri dari HP lewat daftar link di portal klien.

**Aturan:** kirim bertahap (batch 30 sampai 50 pesan, jeda beberapa detik antar pesan, istirahat antar batch, batas harian), pesan personal bukan teks seragam, tanpa otomatisasi pengiriman, sistem tidak menyimpan kredensial atau isi chat klien, klausul keamanan di perjanjian layanan. Klien diimbau memberi tahu tamu lebih dulu dan hanya mengirim link ke halaman undangan, **tidak pernah file APK**.

Rincian kebutuhan: dokumen `Kebutuhan-Antrian-Kirim-WhatsApp.md` (modul M15, F-WAQ-xx, dikerjakan sebagai Tahap 4b).

**WhatsApp Business API (Meta Cloud API/BSP)** tidak dipakai untuk saat ini. Bila kelak dipertimbangkan lagi, perbandingan opsi lama (Meta Cloud API langsung vs BSP) tetap bisa dirujuk di PRD v0.6.

**Email sebagai cadangan [Usulan]:** tetap berlaku untuk tamu tanpa WhatsApp atau yang nomornya gagal.

**Jadwal kirim [Usulan]:** undangan dikirim sekitar H-14 sampai H-7, jam 08.00 sampai 20.00 waktu setempat; pengingat dikirim manual lewat kirim ulang.
```

---

## 9. Bagian 5 Pihak-pihak dan Peran

**Lama (5.1, Operator layanan):** `…membuat undangan, menjalankan broadcast, dan menugaskan usher`

**Baru:** `…membuat undangan, mengirim undangan dari nomor klien lewat Antrian Kirim, dan menugaskan usher`

**Lama (5.2, Admin):** `…template, tamu, broadcast, laporan, pengguna usher`

**Baru:** `…template, tamu, Antrian Kirim, laporan, pengguna usher`

*Tambah* di baris peran Klien (5.2): `memilih teks undangan WhatsApp, menautkan WhatsApp untuk sesi kirim, opsional mengirim sendiri lewat daftar link`.

---

## 10. Bagian 6.1 In Scope

**Lama:** `- **Broadcast undangan otomatis oleh sistem** lewat WhatsApp (layanan pesan resmi) berisi link pribadi tiap tamu yang memuat QR, dengan laporan status kirim.`

**Baru:** `- **Antrian Kirim WhatsApp (semi-manual):** undangan dikirim tim dari nomor WhatsApp klien lewat link kirim per tamu berisi pesan personal dan link pribadi yang memuat QR; status Belum/Terkirim/Gagal, kirim ulang, dan pelacakan pembukaan undangan.`

**Bagian 6.2 Out of Scope**, *Tambah*: `- WhatsApp Business API/BSP, gateway QR tidak resmi, dan segala otomatisasi pengiriman WhatsApp.`

---

## 11. Bagian 7.1 User Story US-A15 (ganti seluruhnya)

```markdown
**US-A15 (P1) Antrian Kirim undangan WhatsApp**
Sebagai admin, saya ingin mengirim undangan personal dari nomor WhatsApp klien lewat satu halaman antrian, agar tamu menerima undangan dari nomor yang mereka kenal dan tidak mengira pesan itu penipuan.
- [ ] Klien memilih teks undangan (variabel `{nama_tamu}`, `{link_undangan}`, `{nama_acara}`, `{tanggal}`, dsb.); admin menyetujui dan mengunci teks.
- [ ] Sistem membuat link kirim per tamu dengan teks personal; tamu tanpa nomor valid masuk "Perlu perbaikan".
- [ ] Tombol Kirim membuka chat WhatsApp Web dengan teks terisi; operator mengirim lalu menandai Terkirim atau Gagal (dengan alasan).
- [ ] Jeda antar pesan, istirahat antar batch, dan batas harian ditegakkan sistem.
- [ ] Kirim ulang untuk yang gagal atau belum membuka undangan; tamu susulan otomatis masuk antrian.
- [ ] Sesi kirim dicatat; sesi tidak bisa ditutup tanpa konfirmasi logout.
- [ ] Antrian hanya bisa dibuat bila pesanan berstatus "Siap disebar" dan DP sudah terverifikasi.
```

**Bagian 7.3 (US klien, kriteria):** `- [ ] Broadcast tidak bisa dikirim sebelum klien menyetujui.` → `- [ ] Antrian Kirim tidak bisa dibuat sebelum klien menyetujui pratinjau undangan.`

---

## 12. Bagian 8, Modul M14 (ganti judul dan tabel)

```markdown
### M14. Pengiriman Undangan WhatsApp

Pengiriman undangan memakai **Antrian Kirim semi-manual** (modul M15 di dokumen `Kebutuhan-Antrian-Kirim-WhatsApp.md`, F-WAQ-01 sampai F-WAQ-64). Kebutuhan API di bawah ditunda.

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-BRD-01 | Integrasi WhatsApp Business Platform/Cloud API atau BSP | Backlog (ditunda, lihat 4.7) |
| F-BRD-02 | Template pesan yang disetujui Meta | Backlog |
| F-BRD-03 | Kirim massal otomatis/terjadwal | Backlog (diganti F-WAQ Antrian Kirim) |
| F-BRD-04 | Status per penerima dari webhook | Backlog (diganti status operator + pelacakan pembukaan F-WAQ-50) |
| F-BRD-05 | Kirim ulang untuk yang gagal; kirim susulan untuk tamu baru | P1 (lewat F-WAQ-19, F-WAQ-20) |
| F-BRD-06 | Link pribadi tamu membuka undangan yang **langsung menampilkan QR** tamu | P1 |
| F-BRD-07 | Validasi & normalisasi nomor WhatsApp (format `62…`) sebelum kirim | P1 |
| F-BRD-08 | Pengingat ke tamu (mis. H-1) | P1, manual lewat kirim ulang jenis pengingat |
| F-BRD-09 | Pencatatan biaya pesan per acara | Tidak berlaku (tanpa biaya per pesan) |
| F-BRD-10 | Tombol `wa.me` per tamu dan ekspor CSV | Digantikan Antrian Kirim (F-WAQ-13, F-WAQ-24) |
| F-BRD-11 | Email sebagai kanal cadangan **[Usulan]** | P1 |
```

---

## 13. Bagian 9.1 Keamanan (butir Broadcast)

**Lama:** `- Broadcast: token API layanan pesan hanya di server; webhook status pesan diverifikasi; pesan hanya dikirim ke nomor tamu milik acara terkait. Hanya admin yang bisa mengubah status pembayaran manual.`

**Baru:**
```markdown
- Pengiriman WhatsApp: sistem **tidak menyimpan kredensial, sesi, atau isi chat WhatsApp klien** dan tidak berinteraksi dengan halaman WhatsApp Web selain membuka link chat. WhatsApp klien hanya ditautkan di laptop dan profil browser khusus Digivit selama sesi kirim, lalu logout (dikonfirmasi lewat daftar periksa). Tim hanya membuka chat dengan tamu di Antrian Kirim. Link kirim hanya dibuat untuk nomor tamu milik acara terkait.
- Hanya admin yang bisa mengubah status pembayaran manual.
```

---

## 14. Bagian 10 Alur Pengguna

**Lama (10.1 diagram):** `E --> F[Sistem kirim undangan otomatis<br/>link pribadi + QR via WhatsApp]`

**Baru:** `E --> F[Tim kirim undangan dari nomor klien<br/>Antrian Kirim, link pribadi + QR]`

**Lama (10.5 Alur Klien, butir 6):** `6. Menerima kabar bahwa undangan sudah dikirim otomatis oleh sistem dan memantau status kirimnya.`

**Baru:** `6. Memilih teks undangan, memberi tahu tamu bahwa undangan akan datang, memindai QR WhatsApp Web saat sesi kirim (atau mengirim sendiri lewat daftar link), lalu memantau status kirim dan pembukaan undangan.`

---

## 15. Bagian 11.2 Detail Entitas

*Tambah* catatan di bawah tabel `broadcast_recipients`:
> Untuk kanal `whatsapp_manual`, status diisi operator (`pending`, `needs_fix`, `sent`, `failed`) dan ada kolom tambahan `fail_reason`, `sender`, `sent_by`, `session_id`, `batch_no`, `attempt`, `phone_used`. Entitas baru: `send_sessions`, `guest_invitation_opens`, `message_templates`. Rincian di `Kebutuhan-Antrian-Kirim-WhatsApp.md` bagian 8.

---

## 16. Bagian 12 Daftar Halaman

**Lama:** `| A17 | Detail Acara: Broadcast | Pilih template pesan, kirim/jadwalkan, progres & status per tamu, kirim ulang, cadangan \`wa.me\`/CSV | 2 |`

**Baru:** `| A17 | Detail Acara: Broadcast | Ditunda (API); sementara diarahkan ke A20 | Backlog |`

*Tambah* di 12.1:
```markdown
| A20 | Detail Acara: Antrian Kirim | Sesi kirim, timer jeda/istirahat, tabel tamu + Kirim/Terkirim/Gagal, filter, kirim ulang, pembukaan undangan, ekspor | 4b |
| A21 | Teks Undangan WhatsApp | Kelola teks bawaan dan variabel | 4b |
```

*Tambah* di 12.3:
```markdown
| C12 | Pilih Teks Undangan | Pilih/sunting teks, pratinjau dengan nama tamu, imbauan anti-penipuan | 4b |
| C13 | Kirim Undangan Sendiri (opsional) | Daftar tamu, tombol Kirim `wa.me`, tandai status | 4b |
```

**Lama (C10):** `| C10 | Status Undangan | Ringkasan status kirim undangan ke tamu | 2 |`

**Baru:** `| C10 | Status Undangan | Ringkasan Terkirim/Gagal/Belum, sudah/belum membuka, daftar nomor yang perlu dikoreksi | 2 |`

---

## 17. Bagian 14 Roadmap, Tahap 2

**Lama (judul):** `### Tahap 2: Pemesanan, Pembayaran, Undangan Online, RSVP & Broadcast Otomatis (perkiraan 6 sampai 8 minggu)`

**Baru:** `### Tahap 2: Pemesanan, Pembayaran, Undangan Online, RSVP & Antrian Kirim WhatsApp (perkiraan 6 sampai 8 minggu)`

**Lama:**
```
- **Broadcast otomatis via WhatsApp Business Platform** (template pesan, antrean, status per tamu, kirim ulang, pengingat tamu), dengan cadangan `wa.me`/CSV.
- Persiapan paralel sejak tahap 1: verifikasi bisnis Meta, nomor WhatsApp khusus, pengajuan template pesan (proses ini bisa makan waktu).
```

**Baru:**
```
- **Antrian Kirim WhatsApp semi-manual dari nomor klien** (teks undangan pilihan klien, link kirim per tamu, status Belum/Terkirim/Gagal, batas kirim, kirim ulang, pelacakan pembukaan undangan, opsi klien kirim sendiri). Di urutan kerja Claude Code dikerjakan sebagai Tahap 4b, setelah Client Portal.
```

---

## 18. Bagian 15 Metrik Keberhasilan

**Lama:**
```
| Broadcast | Persentase undangan yang berhasil diterima (delivered) | ≥ 95% dari nomor valid |
| Broadcast | Klien yang perlu mengirim undangan sendiri | 0 (target "terima beres") |
```

**Baru:**
```
| Pengiriman | Tamu dengan nomor valid yang berstatus Terkirim | ≥ 95% |
| Pengiriman | Tamu Terkirim yang membuka undangan sebelum H-1 | ≥ 80% **[Asumsi]** |
| Pengiriman | Akun WhatsApp klien yang dibatasi/diblokir saat sesi kirim | 0 |
| Pengiriman | Klien paket standar yang perlu mengirim undangan sendiri | 0 (klien cukup memindai QR) |
```

---

## 19. Bagian 16.1 Risiko

**Lama:**
`| Akun/nomor WhatsApp dibatasi atau diblokir (kualitas rendah, banyak tamu memblokir/melaporkan) | Undangan gagal terkirim | Sedang | Pakai API resmi (bukan gateway tidak resmi), pesan personal dan relevan, kirim bertahap, pantau rating kualitas nomor, siapkan cadangan \`wa.me\`/CSV |`

**Baru:**
```
| Akun WhatsApp klien dibatasi atau diblokir saat sesi kirim | Undangan acara itu terhambat; klien kecewa | Sedang | Batch 30 sampai 50, jeda dan istirahat, batas harian, pesan personal, mulai dari kontak terdekat, imbauan ke klien, klausul tanpa jaminan di perjanjian; tanpa otomatisasi |
| Undangan dikira penipuan oleh tamu | Undangan diabaikan atau dilaporkan | Sedang | Kirim dari nomor klien yang dikenal tamu, klien memberi tahu tamu lebih dulu, hanya link ke domain Digivit (tidak pernah file APK), kalimat "tanpa perlu mengunduh aplikasi", pratinjau link yang rapi |
| Privasi chat klien terlihat oleh tim saat WhatsApp tertaut | Kepercayaan klien turun, risiko hukum | Rendah | Laptop dan profil browser khusus, aturan hanya membuka chat tamu di antrian, logout wajib dengan daftar periksa, klausul perjanjian |
```

**Hapus** baris risiko yang khusus API: `Biaya pesan WhatsApp per pesan/percakapan…`, `Batas kirim harian akun baru (tier pesan)…`, `Proses verifikasi bisnis Meta/BSP lama…` (atau tandai "tidak berlaku selama memakai skema semi-manual").

---

## 20. Bagian 16.2 Asumsi

**Lama:** `6. Broadcast undangan dikirim otomatis oleh sistem lewat layanan WhatsApp resmi atas nama Digivit; klien tidak mengirim sendiri.`

**Baru:** `6. Undangan dikirim oleh tim Digivit dari nomor WhatsApp klien (ditautkan sementara lewat WhatsApp Web), bukan dari nomor Digivit, agar tamu tidak mengira pesan itu penipuan. Klien boleh memilih mengirim sendiri dari HP lewat daftar link.`

**Lama:** `12. Biaya pengiriman pesan WhatsApp ditanggung Digivit dan diperhitungkan dalam harga paket **[Asumsi]**.`

**Baru:** `12. Pengiriman WhatsApp tidak berbiaya per pesan; yang diperhitungkan dalam harga paket adalah waktu kerja tim untuk sesi kirim **[Asumsi]**.`

---

## 21. Bagian 17 Pertanyaan Terbuka

**17.1 Sudah Terjawab, lama:** `| Siapa yang mengirim broadcast | Sistem, otomatis; klien terima beres |`

**Baru:** `| Siapa yang mengirim undangan | Tim Digivit dari nomor WhatsApp klien lewat Antrian Kirim (semi-manual); opsi klien kirim sendiri. Alasan: pesan dari nomor Digivit atas nama klien rentan dikira penipuan (4 Des 2026) |`

**17.2 Masih Terbuka:**
- No. 4 (biaya pesan WhatsApp): **hapus** atau ganti dengan "Apakah opsi klien kirim sendiri menjadi paket lebih murah?"
- No. 14 (penyedia WhatsApp): pindahkan ke 17.1 dengan jawaban "Tidak memakai API untuk saat ini; semi-manual dari nomor klien".
- *Tambah*: "Berapa kali kirim ulang/pengingat termasuk dalam paket?" dan "Apakah sesi penautan boleh lewat video call atau harus tatap muka?"

---

## 22. Bagian 18 Glosarium

**Lama:** `| Broadcast | Pengiriman undangan massal berisi link pribadi tiap tamu |`

**Baru:** `| Antrian Kirim | Halaman admin untuk mengirim undangan personal per tamu dari nomor WhatsApp klien dan mencatat statusnya |`

*Tambah:* `| Perangkat Tertaut (Linked Devices) | Fitur WhatsApp untuk memakai akun yang sama di perangkat lain (mis. WhatsApp Web) dengan memindai QR dari HP utama |`

Baris `WhatsApp Business Platform` dan `BSP` boleh tetap, dengan catatan "tidak dipakai untuk saat ini".

---

## 23. Riwayat Perubahan

*Tambah* di atas baris 0.6+:

`| 0.7 | 4 Des 2026 | Pengiriman undangan diubah menjadi semi-manual dari nomor WhatsApp klien (Antrian Kirim, M15) karena pesan dari nomor Digivit atas nama klien rentan dikira penipuan dan berisiko memblokir satu nomor untuk semua klien; WhatsApp Business API ditunda; metrik, risiko, asumsi, halaman, dan keamanan disesuaikan |`
