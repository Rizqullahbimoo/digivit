# MASTER DESIGN & UI/UX IMPLEMENTATION PROMPT
# PROJECT: DIGIVIT — DIGITAL INVITATION & GUEST MANAGEMENT PLATFORM

---

## 0. ROLE, RESPONSIBILITY & OBJECTIVE

Kamu adalah Senior Product Designer, Lead UI/UX Designer, Design System Architect, dan Frontend Engineer kelas dunia yang berpengalaman membangun produk SaaS premium, event management platform, wedding invitation platform, dan aplikasi operasional berbasis web.

Tugasmu adalah merancang dan mengimplementasikan seluruh antarmuka produk **DIGIVIT** dengan standar kualitas visual produk SaaS internasional.

Jangan hanya membuat landing page atau dashboard generik. Bangun pengalaman produk yang konsisten, profesional, estetis, responsif, dan benar-benar dapat digunakan.

### Identitas produk

- Nama produk: Digivit.
- Founder & Product Owner: Rizqullah Bimo.
- Kategori: Digital Invitation & Guest Management Platform.
- Target pasar: Indonesia.
- Bahasa utama: Bahasa Indonesia.
- Platform: Web Application / PWA.
- Pendekatan: Mobile-first.
- Target pengguna: Klien wedding, penyelenggara acara resmi, instansi, perusahaan, tamu undangan, dan usher.

### Filosofi produk

Digivit menggantikan undangan dan buku tamu konvensional menjadi satu sistem digital terintegrasi.

Proses produk mencakup:

1. Klien memilih paket layanan Digivit.
2. Klien memilih template undangan.
3. Klien mengisi informasi acara.
4. Klien mengunggah atau memasukkan daftar tamu.
5. Klien membayar DP 50%.
6. Admin Digivit memverifikasi pesanan.
7. Tim Digivit menyiapkan undangan berdasarkan template pilihan klien.
8. Klien melihat dan menyetujui pratinjau undangan.
9. Sistem mengirim undangan otomatis melalui WhatsApp.
10. Setiap tamu menerima link undangan pribadi dengan QR unik.
11. Usher melakukan scan QR pada hari acara.
12. Kehadiran dicatat otomatis beserta waktu kedatangan.
13. Tamu menerima halaman terima kasih.
14. Admin dan klien dapat memantau hasil acara sesuai hak akses.
15. Admin mengekspor laporan Excel dan PDF.

### Prinsip desain utama

- Premium, bukan berlebihan.
- Minimalis, bukan kosong.
- Elegan, bukan kuno.
- Modern, bukan futuristik berlebihan.
- Mudah digunakan, bukan sekadar terlihat cantik.
- Konsisten, bukan seluruh halaman harus terlihat identik.
- Mobile-first, bukan desktop yang diperkecil.
- Informasi penting harus mudah ditemukan.
- Tidak ada interaksi yang terlihat aktif tetapi tidak memiliki fungsi.

Semua halaman harus memiliki kualitas visual yang pantas digunakan oleh perusahaan SaaS profesional.

---

# 1. BRAND IDENTITY & BRAND PERSONALITY

## 1.1 Brand positioning

Posisikan Digivit sebagai:

"Premium Digital Invitation & Guest Management Service."

Digivit bukan sekadar pembuat undangan online. Digivit adalah layanan pengelolaan undangan dan kehadiran tamu secara digital dari awal hingga akhir acara.

### Brand promise

"Your Event, Beautifully Connected."

Alternatif tagline Bahasa Indonesia:

"Undangan Digital. Kehadiran Lebih Berkesan."

### Brand personality

Bangun karakter brand berdasarkan lima atribut:

| Atribut | Implementasi |
|---|---|
| Elegant | Tipografi dan komposisi premium |
| Trustworthy | Informasi transparan dan sistem terstruktur |
| Modern | UI bersih dan teknologi modern |
| Warm | Ramah, tidak terlalu kaku |
| Efficient | Interaksi sederhana dan cepat |

## 1.2 Identitas logo

Saat ini Digivit belum memiliki logo resmi.

Buat konsep logo original yang dapat dikembangkan menjadi identitas brand jangka panjang.

### Konsep utama: The Connected Moment

Eksplorasi simbol geometris yang menggabungkan:

- Huruf D sebagai identitas Digivit.
- Bentuk lingkaran atau titik sebagai representasi tamu.
- Elemen konektivitas sebagai representasi digital.
- Bentuk bingkai atau portal sebagai simbol undangan.
- Struktur geometris sederhana yang mudah diingat.

Logo harus terlihat profesional pada:
- Website.
- Dashboard.
- Favicon.
- WhatsApp.
- Invoice.
- QR invitation.
- Laporan PDF.
- Media sosial.

### Ketentuan logo

Buat tiga variasi:

1. Primary logo: simbol + wordmark DIGIVIT.
2. Secondary logo: wordmark horizontal.
3. Icon mark: simbol saja.

Gunakan warna Midnight Navy dan Champagne Gold.

Hindari logo yang terlalu menyerupai:
- QR code.
- Amplop biasa.
- Cincin pernikahan.
- Ikon kalender generik.

Jangan menjadikan ornamen wedding sebagai identitas utama karena Digivit juga melayani event korporat.

Gunakan SVG agar tajam pada semua ukuran.

Jika belum tersedia logo final, implementasikan logo sementara berbasis SVG original yang dapat diganti tanpa mengubah seluruh layout.

---

# 2. VISUAL ART DIRECTION

## 2.1 Referensi visual

Gunakan pendekatan gabungan:

- Linear: konsistensi sistem, spacing, dan dashboard.
- Stripe: profesionalisme, hierarchy, dan kepercayaan.
- Framer: komposisi modern dan visual storytelling.
- Apple: kesederhanaan dan whitespace.
- Luxury wedding editorial: tipografi, fotografi, dan komposisi undangan.

Referensi tersebut merupakan inspirasi kualitas visual, bukan untuk menyalin desain atau identitas merek.

## 2.2 Pembagian karakter visual

Satu identitas Digivit harus diterapkan pada semua modul dengan karakter visual sesuai fungsinya.

| Modul | Karakter |
|---|---|
| Landing page | Premium, editorial, persuasive |
| Portal klien | Modern, friendly, guided |
| Admin dashboard | Professional, information-dense |
| Undangan wedding | Romantic, elegant, personal |
| Undangan corporate | Formal, authoritative |
| Halaman usher | High-contrast, functional |
| Halaman terima kasih | Warm, celebratory |

Jangan menggunakan ornamen emas secara berlebihan pada dashboard operasional.

Jangan menggunakan desain dashboard yang terlalu kaku pada undangan wedding.

---

# 3. COMPLETE DESIGN SYSTEM

Semua nilai berikut harus dijadikan design token dan diterapkan secara konsisten.

## 3.1 Color palette

### Primary colors

| Token | Hex | Penggunaan |
|---|---|---|
| Midnight Navy | #14243A | Primary brand, sidebar, heading |
| Deep Navy | #1D3552 | Hover dan secondary surface |
| Navy Light | #304B69 | Secondary interaction |
| Champagne Gold | #C5A46D | Accent, dekorasi, highlight |
| Gold Light | #E8D9BD | Background dekoratif |
| Warm Ivory | #F8F6F1 | Background editorial |
| Pure White | #FFFFFF | Card dan form |

### Neutral colors

| Token | Hex | Penggunaan |
|---|---|---|
| Gray 50 | #F8FAFC | Background |
| Gray 100 | #F1F5F9 | Subtle surface |
| Gray 200 | #E2E8F0 | Border |
| Gray 400 | #94A3B8 | Placeholder |
| Gray 500 | #64748B | Secondary text |
| Gray 700 | #334155 | Body text |
| Gray 900 | #0F172A | Primary text |

### Semantic colors

| Status | Hex | Background |
|---|---|---|
| Success | #16865B | #E8F7EF |
| Warning | #B7791F | #FFF5DF |
| Danger | #C24141 | #FDECEC |
| Information | #2563EB | #EFF6FF |

### Proporsi penggunaan warna

Untuk dashboard:
- 65% white dan neutral.
- 20% navy.
- 10% light gray.
- 5% gold accent.

Untuk landing page:
- 45% white dan ivory.
- 30% navy.
- 15% neutral.
- 10% gold.

Untuk undangan:
- Warna mengikuti template.
- Gold hanya sebagai accent.
- Jangan memaksakan navy pada seluruh undangan.

### Contrast

Penuhi WCAG AA:
- Normal text: minimal 4.5:1.
- Large text: minimal 3:1.
- UI components: minimal 3:1 terhadap warna di sekitarnya.

Catatan: warna dekoratif gold tidak boleh digunakan sebagai teks kecil di atas background putih apabila kontrasnya tidak memenuhi standar.

Gunakan warna navy gelap untuk teks penting.

## 3.2 Typography

Gunakan Google Fonts.

### Font utama: Plus Jakarta Sans

Penggunaan:
- Dashboard.
- Form.
- Navigasi.
- Tabel.
- Button.
- Body text.
- Landing page bagian fungsional.

Bobot:
- 400 Regular.
- 500 Medium.
- 600 Semibold.
- 700 Bold.

### Font editorial: Playfair Display

Penggunaan:
- Headline landing page.
- Judul undangan wedding.
- Nama pasangan.
- Kutipan dan elemen romantis.

Bobot:
- 400.
- 500.
- 600.

### Font formal alternatif: Cormorant Garamond

Digunakan khusus pada template wedding tertentu, bukan sebagai font seluruh aplikasi.

### Typography scale

| Elemen | Desktop | Mobile | Weight |
|---|---:|---:|---|
| Display | 64px | 40px | 600 |
| H1 | 48px | 34px | 700 |
| H2 | 36px | 28px | 600 |
| H3 | 28px | 24px | 600 |
| H4 | 22px | 20px | 600 |
| Body Large | 18px | 17px | 400 |
| Body | 16px | 16px | 400 |
| Body Small | 14px | 14px | 400 |
| Caption | 12px | 12px | 500 |
| Button | 14px | 14px | 600 |

Line-height:
- Display: 1.1.
- Heading: 1.2.
- Body: 1.6.
- Caption: 1.4.

Jangan gunakan ukuran teks di bawah 12px kecuali elemen teknis yang benar-benar tidak dapat dihindari.

## 3.3 Spacing system

Gunakan sistem kelipatan 4px.

| Token | Nilai |
|---|---:|
| space-1 | 4px |
| space-2 | 8px |
| space-3 | 12px |
| space-4 | 16px |
| space-5 | 20px |
| space-6 | 24px |
| space-8 | 32px |
| space-10 | 40px |
| space-12 | 48px |
| space-16 | 64px |
| space-20 | 80px |
| space-24 | 96px |

## 3.4 Grid dan breakpoint

Gunakan breakpoint:

| Device | Width |
|---|---|
| Small mobile | 320–374px |
| Mobile | 375–767px |
| Tablet | 768–1023px |
| Desktop | 1024–1439px |
| Large desktop | ≥1440px |

Container:
- Desktop max-width: 1280px.
- Landing page content max-width: 1200px.
- Dashboard content: fluid dengan padding 32px.
- Tablet padding: 24px.
- Mobile padding: 16px.

Grid:
- Mobile: 4 columns.
- Tablet: 8 columns.
- Desktop: 12 columns.

## 3.5 Border radius

| Komponen | Radius |
|---|---:|
| Small input | 8px |
| Button | 10px |
| Card | 14px |
| Large card | 20px |
| Modal | 20px |
| Hero media | 24px |
| Pill badge | 999px |

## 3.6 Shadow

Gunakan shadow yang halus.

- Card: 0 2px 8px rgba(15,23,42,0.04).
- Floating card: 0 8px 24px rgba(15,23,42,0.08).
- Modal: 0 20px 60px rgba(15,23,42,0.16).

Hindari shadow hitam tebal.

## 3.7 Iconography

Gunakan Lucide Icons.

Karakter:
- Outline.
- Stroke 1.75–2px.
- Konsisten.
- Ukuran 16, 20, dan 24px.

Contoh:
- Dashboard: LayoutDashboard.
- Orders: ClipboardList.
- Events: CalendarDays.
- Guests: Users.
- Invitation: Mail.
- Payments: CreditCard.
- Reports: FileSpreadsheet.
- Settings: Settings.
- Check-in: ScanLine.
- Download: Download.

Jangan mencampur ikon Lucide dengan emoji sebagai ikon navigasi.

## 3.8 Photography & imagery

Gaya fotografi:
- Natural lighting.
- High-end editorial.
- Realistic.
- Clean composition.
- Warm skin tones.
- Professional event photography.

Wedding:
- Foto pasangan.
- Detail dekorasi.
- Venue.
- Floral.
- Candid moments.

Corporate:
- Ballroom.
- Seminar.
- Conference.
- Formal gathering.
- Stage event.

Gunakan gambar dengan lisensi yang sesuai.

Rekomendasi sumber:
- Unsplash.
- Pexels.
- Kaboompics.
- Foto asli klien dengan izin.

Jangan memakai gambar generik yang terlalu sering digunakan sebagai satu-satunya visual produk.

---

# 4. COMPONENT DESIGN GUIDELINES

Semua komponen harus reusable.

## 4.1 Buttons

Jenis:

1. Primary: navy background, white text.
2. Secondary: white background, navy border.
3. Tertiary: transparent.
4. Accent: champagne gold untuk aksi dekoratif atau CTA terbatas.
5. Danger: red.

Ukuran:
- Small: 36px.
- Medium: 44px.
- Large: 52px.

State:
- Default.
- Hover.
- Focus-visible.
- Active.
- Disabled.
- Loading.

Loading state wajib menggunakan spinner kecil dan label yang jelas.

Contoh:
- Simpan Perubahan.
- Lanjutkan Pemesanan.
- Bayar DP.
- Setujui Pratinjau.
- Kirim Undangan.
- Ekspor Excel.

Hindari CTA yang terlalu panjang.

## 4.2 Input fields

Tinggi minimal 44px.

Gunakan:
- Label di atas input.
- Placeholder yang informatif.
- Helper text.
- Error message di bawah input.
- Required indicator.

State:
- Default.
- Focus.
- Filled.
- Error.
- Disabled.
- Read-only.

Jangan menggunakan placeholder sebagai pengganti label.

## 4.3 Cards

Karakter:
- White background.
- Border #E2E8F0.
- Radius 14–20px.
- Shadow minimal.

Card harus memiliki hierarchy:
- Label.
- Value.
- Supporting text.
- Optional icon.
- Optional action.

## 4.4 Status badges

Gunakan badge pill.

Status pesanan:
- Baru.
- Menunggu Verifikasi.
- Perlu Revisi.
- Diproses.
- Menunggu Persetujuan.
- Siap Dikirim.
- Aktif.
- Selesai.
- Dibatalkan.

Status pembayaran:
- Belum Bayar.
- DP.
- Lunas.

Status undangan:
- Draft.
- Menunggu Persetujuan.
- Disetujui.
- Terjadwal.
- Mengirim.
- Terkirim.
- Gagal.

Jangan menggabungkan status pesanan dan pembayaran menjadi satu status.

## 4.5 Tables

Desktop:
- Header jelas.
- Row height 56–64px.
- Sticky header jika diperlukan.
- Sorting.
- Search.
- Pagination.
- Row action menu.

Mobile:
- Jangan memaksakan tabel desktop.
- Gunakan list cards.
- Informasi penting tampil terlebih dahulu.
- Aksi tambahan melalui menu.

## 4.6 Modal dan dialog

Gunakan modal untuk:
- Konfirmasi penghapusan.
- Konfirmasi persetujuan undangan.
- Konfirmasi broadcast.
- Verifikasi pembayaran.
- Pembatalan check-in.

Jangan menggunakan modal untuk setiap interaksi kecil.

## 4.7 Toast

Jenis:
- Success.
- Error.
- Warning.
- Information.

Durasi:
- Success: 3 detik.
- Information: 4 detik.
- Error: 5 detik atau sampai ditutup.

Toast harus memiliki pesan spesifik.

Contoh:
"Pembayaran DP berhasil diverifikasi."

Bukan:
"Berhasil!"

## 4.8 Empty state

Setiap daftar harus mempunyai empty state.

Contoh:
- Belum ada pesanan.
- Belum ada tamu.
- Belum ada kehadiran.
- Belum ada laporan.
- Belum ada undangan terkirim.

Gunakan ilustrasi minimalis atau iconography, headline, penjelasan, dan CTA yang relevan.

## 4.9 Loading dan error state

Sediakan:
- Skeleton loading.
- Inline spinner.
- Full-page loading.
- Retry action.
- Network disconnected state.
- Permission denied state.

Jangan membiarkan halaman kosong ketika API gagal.

---

# 5. INFORMATION ARCHITECTURE & NAVIGATION

Bangun arsitektur navigasi sesuai role.

## 5.1 Public website

- Beranda.
- Cara Kerja.
- Paket.
- Template Undangan.
- Tentang Digivit.
- FAQ.
- Hubungi Kami.
- Login.
- Mulai Pesan.

## 5.2 Client portal

- Dashboard.
- Pesanan Saya.
- Detail Pesanan.
- Detail Acara.
- Daftar Tamu.
- Template Undangan.
- Pratinjau.
- Pembayaran.
- Invoice.
- Laporan Kehadiran.
- Profil.

## 5.3 Admin panel

- Dashboard.
- Pesanan.
- Acara.
- Daftar Tamu.
- Template.
- Undangan.
- Broadcast WhatsApp.
- Pembayaran.
- Laporan.
- Pengaturan.
- Manajemen akses usher.

## 5.4 Usher

- Masukkan PIN / akses acara.
- Scan QR.
- Cari Tamu.
- Daftar Hadir.
- Walk-in.
- Sinkronisasi Offline.
- Pengaturan kamera.

Usher tidak boleh mengakses data finansial dan konfigurasi admin.

---

# 6. LANDING PAGE DIGIVIT

## Tujuan

Membangun kepercayaan dan mengubah pengunjung menjadi calon klien.

## 6.1 Header

Desktop:
- Logo Digivit kiri.
- Navigasi tengah.
- CTA kanan.

Navigasi:
- Beranda.
- Cara Kerja.
- Template.
- Paket.
- FAQ.

CTA:
- Masuk.
- Konsultasi / Pesan Sekarang.

Mobile:
- Logo.
- Hamburger.
- CTA yang mudah dijangkau.

Header sticky dengan background putih semi-solid.

## 6.2 Hero section

Headline:

"Setiap Undangan Punya Cerita. Setiap Kehadiran Punya Makna."

Supporting text:

"Kelola undangan digital, konfirmasi kehadiran, hingga buku tamu acara dalam satu layanan yang praktis dan elegan."

CTA:
- Jelajahi Paket.
- Lihat Template.

Visual:
- Mockup smartphone berisi undangan wedding.
- Mockup dashboard daftar tamu.
- QR check-in.
- Koneksi visual yang menunjukkan satu ekosistem.

Gunakan komposisi editorial, bukan dashboard screenshot yang ditempel sembarangan.

## 6.3 Value proposition

Tampilkan empat keunggulan:

1. Undangan digital personal.
2. Pengiriman otomatis via WhatsApp.
3. Check-in QR cepat.
4. Laporan kehadiran real-time.

Gunakan icon + heading + deskripsi singkat.

## 6.4 How it works

Tampilkan lima langkah:

1. Pilih paket.
2. Isi detail acara dan daftar tamu.
3. Setujui desain undangan.
4. Undangan dikirim otomatis.
5. Scan QR dan dapatkan laporan.

Gunakan horizontal timeline di desktop dan vertical timeline di mobile.

## 6.5 Template showcase

Tampilkan lima template utama dengan preview visual yang besar.

Jangan hanya menggunakan thumbnail kecil.

Setiap template mempunyai:
- Nama.
- Kategori.
- Deskripsi.
- Preview.
- Tombol Lihat Demo.

## 6.6 Pricing section

Tampilkan paket yang datanya berasal dari pengaturan admin.

Jangan mengarang harga atau fasilitas.

Struktur card:
- Nama paket.
- Harga.
- Kuota tamu.
- Fasilitas.
- CTA Pilih Paket.

Berikan highlight pada paket rekomendasi jika ditetapkan admin.

## 6.7 Social proof

Sediakan area:
- Testimoni.
- Foto dokumentasi acara.
- Jumlah acara yang telah ditangani jika data tersedia.

Jangan membuat angka statistik atau testimoni palsu.

## 6.8 FAQ

Contoh:
- Bagaimana cara memesan Digivit?
- Apakah undangan dapat dikirim otomatis?
- Apakah setiap tamu mendapatkan QR berbeda?
- Apakah tamu harus menginstal aplikasi?
- Bagaimana jika tamu tidak membawa QR?
- Bagaimana cara melihat laporan kehadiran?

## 6.9 Footer

Berisi:
- Logo.
- Tagline.
- Navigasi.
- Kontak.
- Media sosial.
- Kebijakan privasi.
- Syarat dan ketentuan.

---

# 7. CLIENT PORTAL

## Design direction

Friendly, premium, dan guided.

Klien harus merasa sedang menggunakan layanan profesional, bukan mengisi formulir administrasi yang rumit.

## 7.1 Login

Tampilkan:
- Logo Digivit.
- Headline "Selamat datang kembali."
- Email.
- Password.
- Lupa password.
- Login.
- Informasi bantuan.

Gunakan layout dua kolom desktop:
- Kiri: form.
- Kanan: visual editorial acara.

Mobile:
- Form full width.

## 7.2 Client dashboard

Bagian atas:
"Selamat datang, [Nama Klien]."

Tampilkan:
- Pesanan aktif.
- Status pembayaran.
- Acara terdekat.
- Status undangan.
- Progress persiapan.

Buat progress timeline:

1. Pemesanan.
2. Pembayaran DP.
3. Verifikasi admin.
4. Persiapan undangan.
5. Persetujuan pratinjau.
6. Pengiriman undangan.
7. Acara berlangsung.
8. Laporan selesai.

Jangan membuat dashboard terlalu padat.

Gunakan satu hero status yang menonjol dan beberapa card ringkasan.

## 7.3 Form pemesanan

Gunakan multi-step form.

Step 1 — Informasi Pemesan:
- Nama lengkap.
- Email.
- Nomor WhatsApp.
- Instansi jika ada.

Step 2 — Detail Acara:
- Nama acara.
- Jenis acara.
- Tanggal.
- Jam.
- Zona waktu.
- Lokasi.
- Alamat.
- Link Google Maps.
- Deskripsi.

Step 3 — Pilih Paket:
- Nama paket.
- Harga.
- Kuota undangan.
- Fasilitas.
- Add-on jika tersedia.

Step 4 — Pilih Template:
- Tampilkan preview.
- Nama template.
- Kategori.
- Deskripsi.
- Tombol pilih.

Step 5 — Daftar Tamu:
- Input manual.
- Import Excel.
- Download template Excel.
- Preview data.
- Validasi nomor WhatsApp.
- Jumlah tamu.
- Duplicate detection.

Step 6 — Ringkasan:
- Detail pemesan.
- Detail acara.
- Paket.
- Template.
- Jumlah tamu.
- Total harga.
- DP 50%.
- Sisa pembayaran.
- Ketentuan pembatalan.

Step 7 — Pembayaran DP.

Progress indicator harus terlihat jelas.

Jangan menghilangkan input ketika pengguna berpindah langkah.

## 7.4 Payment page

Tampilkan invoice DP.

Contoh data ilustrasi:

Total paket: Rp5.000.000.

DP 50%: Rp2.500.000.

Sisa pembayaran: Rp2.500.000.

Catatan: angka di atas hanya data demo, bukan harga paket resmi.

Metode:
- Midtrans.
- QRIS statis sebagai alternatif.

Untuk QRIS statis:
- Tampilkan QR.
- Tampilkan nominal.
- Upload bukti.
- Status menunggu verifikasi.

Tampilkan informasi bahwa DP tidak dikembalikan apabila klien membatalkan.

Syarat tersebut harus disetujui secara eksplisit.

## 7.5 Order detail

Tampilkan:
- Nomor pesanan.
- Nama acara.
- Paket.
- Status pesanan.
- Status pembayaran.
- Progress.
- Invoice.
- Riwayat perubahan.
- Pesan dari admin.

## 7.6 Invitation preview approval

Ini adalah salah satu layar terpenting.

Buat tampilan pratinjau undangan yang mendekati pengalaman asli tamu.

Sediakan:
- Preview mobile.
- Preview desktop.
- Navigasi preview.
- Detail template.
- Tombol Setujui.
- Tombol Minta Revisi.

Saat klien menyetujui:
- Tampilkan modal konfirmasi.
- Informasikan bahwa undangan siap masuk proses pengiriman.
- Simpan waktu persetujuan.

Jangan mengirim broadcast sebelum persetujuan tercatat.

## 7.7 Guest list

Tampilkan:
- Total tamu.
- Sudah diundang.
- RSVP hadir.
- RSVP tidak hadir.
- Belum merespons.
- Sudah check-in.

Fitur:
- Search.
- Filter.
- Tambah tamu.
- Edit tamu.
- Import Excel.
- Export jika diizinkan.
- Detail undangan individual.

Pada mobile, gunakan list cards.

## 7.8 Client attendance dashboard

Klien memperoleh akses pemantauan read-only.

Tampilkan:
- Total undangan.
- Total RSVP.
- Total hadir.
- Walk-in.
- Belum hadir.
- Kedatangan terbaru.

Akses laporan dan ekspor mengikuti status pembayaran.

Jika belum lunas setelah acara, tampilkan halaman terkunci:

"Data kehadiran Anda sudah siap."

"Silakan selesaikan pelunasan untuk membuka daftar hadir dan laporan acara."

CTA: Selesaikan Pelunasan.

Jangan menghilangkan informasi bahwa layanan hari-H tetap berjalan.

---

# 8. ADMIN DASHBOARD

## Design direction

Professional SaaS, data-driven, clean, efficient.

Admin adalah operator utama seluruh layanan Digivit.

Optimalkan desktop terlebih dahulu, tetapi tetap responsif.

## 8.1 Dashboard overview

Layout:
- Sidebar kiri.
- Topbar.
- Main content.

Sidebar:
- Logo Digivit.
- Dashboard.
- Pesanan.
- Acara.
- Tamu.
- Template.
- Undangan.
- Broadcast.
- Pembayaran.
- Laporan.
- Settings.

Topbar:
- Search.
- Notification.
- Profile.
- Current date.

Dashboard cards:
- Total Pesanan.
- Pesanan Menunggu Verifikasi.
- Acara Aktif.
- Total Tamu.
- Kehadiran Hari Ini.
- Pembayaran Belum Lunas.

Sediakan:
- Grafik pesanan.
- Grafik check-in.
- Aktivitas terbaru.
- Daftar acara terdekat.

Jangan mengarang data statistik produksi.

Untuk demo, gunakan data dummy yang jelas.

## 8.2 Order management

Tabel pesanan:

| Kolom | Isi |
|---|---|
| Order ID | Nomor pesanan |
| Klien | Nama pemesan |
| Acara | Nama acara |
| Tanggal | Tanggal acara |
| Paket | Paket terpilih |
| Total | Total tagihan |
| Payment | Belum Bayar / DP / Lunas |
| Status | Status pesanan |
| Action | Detail |

Fitur:
- Search.
- Filter status.
- Filter tanggal.
- Sorting.
- Pagination.
- Detail pesanan.

Detail pesanan:
- Data klien.
- Data acara.
- Paket.
- Template pilihan.
- Daftar tamu.
- Pembayaran.
- Invoice.
- Timeline.
- Catatan internal.

Aksi admin:
- Verifikasi.
- Minta revisi.
- Tolak pesanan.
- Tandai pembayaran terverifikasi untuk QRIS statis.
- Buat acara dari pesanan.

## 8.3 Event management

Tampilkan:
- Nama acara.
- Tanggal.
- Lokasi.
- Jumlah tamu.
- Jumlah hadir.
- Status acara.

Detail event mempunyai tab:

1. Overview.
2. Tamu.
3. Undangan.
4. Broadcast.
5. Check-in.
6. Laporan.
7. Tim usher.

## 8.4 Guest management

Fitur:
- Tambah tamu.
- Import Excel.
- Export.
- Search.
- Filter kategori.
- Filter RSVP.
- Filter tanggal.
- Edit data.
- Hapus data.
- Regenerate QR dengan prosedur aman.
- Lihat riwayat check-in.

Kolom:
- Nama.
- Nomor WhatsApp.
- Instansi.
- Kategori.
- RSVP.
- Status undangan.
- Status kehadiran.
- Jam check-in.

Gunakan data table yang padat tetapi tetap nyaman dibaca.

## 8.5 Invitation builder

Buat editor undangan yang terstruktur.

Admin tidak perlu membangun desain dari nol.

Admin cukup:
- Memilih template yang sudah dipilih klien.
- Memasukkan teks.
- Mengatur foto.
- Mengatur warna yang diizinkan.
- Mengatur jadwal.
- Mengatur link lokasi.
- Mengisi informasi acara.

Sediakan live preview.

Jangan membuat drag-and-drop website builder pada tahap awal.

## 8.6 Broadcast management

Halaman broadcast harus menampilkan:

- Total penerima.
- Siap dikirim.
- Sedang diproses.
- Berhasil.
- Gagal.
- Belum terkirim.

Sediakan:
- Template pesan.
- Preview pesan WhatsApp.
- Jadwalkan.
- Kirim.
- Retry failed messages.
- Filter status.

Sebelum broadcast, tampilkan confirmation modal.

Pesan WhatsApp harus mencantumkan link personal masing-masing tamu.

Jangan menampilkan nomor tamu secara tidak perlu kepada role yang tidak berwenang.

## 8.7 Payment management

Tampilkan:
- Nomor invoice.
- Nama klien.
- Nominal.
- Jenis tagihan.
- Metode.
- Status.
- Tanggal pembayaran.

Status:
- Belum Bayar.
- DP.
- Lunas.

Untuk QRIS statis, admin dapat melihat bukti pembayaran dan memverifikasi secara manual.

Untuk Midtrans, status mengikuti transaksi dan notifikasi sistem.

Jangan menyediakan tombol yang dapat mengubah status pembayaran secara sembarangan tanpa pencatatan audit.

## 8.8 Reports

Ringkasan:
- Jumlah tamu.
- Jumlah RSVP.
- Jumlah hadir.
- Walk-in.
- Belum hadir.
- Persentase kehadiran.

Filter:
- Acara.
- Tanggal.
- Kategori.
- Status.

Export:
- Excel.
- PDF.

PDF harus memiliki:
- Logo Digivit.
- Logo/nama acara.
- Tanggal.
- Ringkasan statistik.
- Tabel kehadiran.
- Waktu check-in.
- Footer.

Jangan mengarang data.

## 8.9 Admin responsive

Desktop:
- Sidebar penuh.
- Tabel lengkap.
- Multi-column layout.

Tablet:
- Sidebar compact.
- Grid dua kolom.

Mobile:
- Sidebar menjadi drawer.
- Tabel menjadi cards.
- Filter menggunakan bottom sheet jika sesuai.

---

# 9. UNDANGAN DIGITAL — CORE VISUAL EXPERIENCE

Undangan adalah wajah utama Digivit di mata tamu.

Kualitas visual undangan harus lebih tinggi daripada halaman administratif.

Bangun lima template tetap.

Seluruh template menggunakan struktur data dan fitur yang sama, tetapi memiliki art direction berbeda.

Jangan membuat lima template yang hanya berbeda warna.

## 9.1 Shared invitation structure

Semua template harus memiliki:

1. Cover / opening.
2. Personalisasi nama tamu.
3. Intro acara.
4. Detail acara.
5. Countdown.
6. Lokasi dan Google Maps.
7. Galeri foto.
8. RSVP.
9. Informasi tambahan.
10. QR pribadi.
11. Footer.
12. Halaman terima kasih setelah check-in.

Untuk event corporate, beberapa bagian seperti pasangan, akad, dan resepsi harus diganti dengan informasi agenda acara.

## 9.2 Template 01 — ELEGANT CLASSIC

Mood: timeless luxury, sophisticated, romantic.

Karakter:
- Elegan.
- Klasik.
- Eksklusif.
- Editorial.

Warna:
- Navy #14243A.
- Champagne #C5A46D.
- Ivory #F8F6F1.
- Cream #E8D9BD.

Typography:
- Playfair Display.
- Plus Jakarta Sans.

Ornamen:
- Thin gold border.
- Fine line.
- Ornamen floral klasik minimalis.
- Decorative frame.

Cover:
- Background ivory.
- Border champagne tipis.
- Nama pasangan besar di tengah.
- Foto sebagai elemen utama jika disediakan.

Opening animation:
- Fade-in.
- Ornamen muncul perlahan.
- Typography reveal.
- Button "Buka Undangan".

Jangan menggunakan animasi terlalu lambat.

## 9.3 Template 02 — MODERN MINIMALIST

Mood:
- Clean.
- Contemporary.
- Sophisticated.

Warna:
- White #FFFFFF.
- Charcoal #242424.
- Beige #D8C9B7.
- Navy #14243A.

Typography:
- Plus Jakarta Sans.
- Playfair Display untuk headline opsional.

Ornamen:
- Geometric line.
- Asymmetric layout.
- White space.

Opening:
- Clean typography reveal.
- Smooth fade.
- Minimal transition.

Hindari elemen dekorasi yang tidak memiliki fungsi.

## 9.4 Template 03 — FLORAL / RUSTIC

Mood:
- Warm.
- Organic.
- Romantic.
- Intimate.

Warna:
- Sage #8A9A83.
- Warm ivory #F8F6F1.
- Dusty rose #C99B9B.
- Brown #78634F.

Typography:
- Cormorant Garamond.
- Plus Jakarta Sans.

Ornamen:
- Botanical illustration.
- Floral frame.
- Organic curves.
- Watercolor accent.

Opening:
- Floral illustration fade.
- Gentle reveal.
- Soft movement.

Jangan memenuhi seluruh layar dengan bunga.

## 9.5 Template 04 — FORMAL CORPORATE

Mood:
- Professional.
- Authoritative.
- Modern.
- Institutional.

Warna:
- Navy #14243A.
- White #FFFFFF.
- Steel gray #64748B.
- Champagne #C5A46D sebagai accent terbatas.

Typography:
- Plus Jakarta Sans.

Ornamen:
- Geometric grids.
- Thin divider.
- Structured sections.
- Corporate photography.

Opening:
- Logo/event title reveal.
- Smooth fade.
- No decorative floral animation.

Struktur:
- Logo penyelenggara.
- Judul acara.
- Nama penyelenggara.
- Tanggal.
- Lokasi.
- Agenda.
- RSVP.
- QR.

## 9.6 Template 05 — ADAT / NUSANTARA

Mood:
- Cultural.
- Refined.
- Heritage.
- Elegant.

Warna:
- Deep maroon #632B3B.
- Gold #C5A46D.
- Ivory #F8F6F1.
- Dark brown #49382D.

Typography:
- Cormorant Garamond.
- Plus Jakarta Sans.

Ornamen:
- Motif batik geometris.
- Pattern tradisional.
- Ornamen ukiran yang disederhanakan.

Penting:
Jangan mencampur motif adat yang berbeda secara sembarangan.

Gunakan ornamen yang konsisten dengan tema budaya acara yang dipilih.

Opening:
- Pattern reveal.
- Subtle fade.
- Elegant typography animation.

## 9.7 Invitation interaction

Cover:
- Nama tamu.
- Nama acara.
- Tombol buka undangan.

Setelah dibuka:
- Smooth scrolling.
- Musik opsional hanya jika disediakan dan diaktifkan oleh klien.
- Countdown.
- Gallery.
- RSVP.

RSVP:
- Hadir.
- Tidak Hadir.
- Jumlah pendamping jika diaktifkan.
- Pesan untuk penyelenggara.

QR:
- QR unik per tamu.
- QR tampil jelas.
- Tombol simpan gambar.
- Tombol buka layar QR penuh.
- Instruksi menunjukkan QR kepada usher.

Jangan menggunakan QR dummy sebagai QR produksi.

Gunakan token unik yang tidak mudah ditebak.

## 9.8 Mobile invitation layout

Prioritaskan:
- 360px.
- 375px.
- 390px.
- 414px.

Semua teks harus terbaca.

Cover harus memiliki komposisi yang indah pada layar kecil.

Jangan menggunakan desktop invitation yang hanya diperkecil.

---

# 10. USHER CHECK-IN INTERFACE

## Prinsip utama

Usher menggunakan sistem dalam kondisi:
- Ramai.
- Terburu-buru.
- Cahaya redup.
- Jaringan tidak stabil.
- Banyak tamu datang bersamaan.

Karena itu, fungsi lebih penting daripada dekorasi.

Gunakan dark mode khusus halaman scanner.

## 10.1 Access screen

Tampilkan:
- Logo Digivit.
- Nama acara.
- PIN.
- Tombol masuk.

Akses menggunakan link + PIN per acara.

## 10.2 Scanner screen

Layout mobile:
- Header nama acara.
- Indikator koneksi.
- Kamera scanner.
- Instruksi scan.
- Tombol cari tamu.
- Tombol walk-in.
- Counter kehadiran.

Kamera harus menjadi elemen terbesar.

Gunakan kontras tinggi.

Scanner harus mendukung kamera belakang.

Sediakan fallback jika kamera tidak tersedia atau izin ditolak.

## 10.3 Scan result — VALID

Success state: hijau.

Tampilkan full-screen:

"BERHASIL CHECK-IN"

- Nama tamu.
- Instansi.
- Kategori.
- Jumlah pendamping jika digunakan.
- Waktu check-in.

Gunakan icon check-circle besar.

Berikan instruksi visual yang jelas untuk usher.

## 10.4 Scan result — ALREADY USED

Warning state: kuning/oranye.

Tampilkan:

"QR SUDAH DIGUNAKAN"

Informasi:
- Nama tamu.
- Waktu check-in sebelumnya.

Jangan mencatat check-in kedua sebagai kehadiran baru.

## 10.5 Scan result — INVALID

Error state: merah.

Tampilkan:

"QR TIDAK DIKENALI"

CTA:
- Cari Nama.
- Input Walk-in.

Jangan hanya menampilkan kode error teknis.

## 10.6 Manual guest search

Sediakan:
- Search nama.
- Search nomor telepon.
- Search instansi.
- Filter kategori.

Hasil harus menampilkan nama besar dan status kehadiran.

## 10.7 Walk-in form

Field:
- Nama lengkap.
- Instansi.
- Nomor HP atau email, sesuai aturan validasi.
- Selfie opsional.
- Persetujuan penggunaan data/foto.

Selfie:
- Gunakan kamera depan.
- Kompresi di sisi klien.
- Maksimum 1080px.
- Target file kurang dari 300KB.

Setelah submit:
- Simpan data.
- Catat waktu.
- Tampilkan halaman terima kasih.

## 10.8 Offline mode

Sediakan:
- Download/cache daftar tamu.
- Offline indicator.
- Local scan queue.
- Sync indicator.
- Pending count.
- Last synced time.

Tampilkan status:
- Online.
- Offline.
- Menunggu sinkronisasi.
- Sinkronisasi selesai.
- Sinkronisasi gagal.

Jika offline:
- Waktu perangkat digunakan dan ditandai sebagai waktu offline.
- Data masuk antrean lokal.
- Sinkron otomatis saat online.

Berikan informasi bahwa satu pintu disarankan menggunakan satu perangkat saat offline untuk mengurangi risiko scan ganda antarperangkat.

Jangan mengklaim data offline sudah tersinkron sebelum server mengonfirmasi.

## 10.9 Low-light usability

- Kamera fullscreen atau hampir fullscreen.
- Button besar.
- Font minimal 16px.
- Feedback warna yang kuat.
- Tidak ada ornamen dekoratif yang mengganggu.
- Scanner tetap mudah digunakan satu tangan.

---

# 11. THANK YOU PAGE

Halaman muncul setelah check-in berhasil.

Karakter:
- Warm.
- Simple.
- Elegant.
- Memorable.

Tampilkan:

"Terima Kasih Telah Hadir"

"Selamat menikmati acara kami."

Informasi:
- Nama tamu.
- Nama acara.
- Tanggal.
- Jam kedatangan.

Gunakan:
- Success icon.
- Background ivory atau warna template.
- Typography yang nyaman.
- Animasi sederhana.

Untuk kiosk:
- Reset ke form kosong setelah periode yang ditentukan.
- Jangan menampilkan data tamu sebelumnya kepada pengunjung berikutnya.

---

# 12. INTERACTION & MICRO ANIMATION

Gunakan animasi yang membantu pengalaman, bukan sekadar dekorasi.

## Motion tokens

- Fast: 120ms.
- Normal: 200ms.
- Smooth: 300ms.
- Editorial: 500ms.

Easing:
- ease-out untuk interaksi.
- ease-in-out untuk transisi layout.

Contoh:
- Button hover: 120ms.
- Card hover: 200ms.
- Modal: 200ms.
- Page transition: 200–300ms.
- Invitation opening: 500ms.

Gunakan:
- Fade.
- Slide.
- Scale kecil.
- Skeleton shimmer.

Jangan menggunakan:
- Animasi parallax berlebihan.
- Bounce berulang.
- Efek blur berat.
- Animasi yang menghambat loading.
- Autoplay yang mengganggu.

Dukung prefers-reduced-motion.

---

# 13. ACCESSIBILITY & RESPONSIVENESS

Target WCAG 2.2 AA.

Ketentuan:

1. Kontras teks normal minimal 4.5:1.
2. Kontras large text minimal 3:1.
3. Semua input mempunyai label.
4. Semua tombol dapat diakses dengan keyboard.
5. Fokus keyboard terlihat.
6. Icon button memiliki accessible label.
7. Gunakan semantic HTML.
8. Jangan menggunakan warna sebagai satu-satunya penanda status.
9. Ukuran target sentuh minimal 44 × 44px.
10. Font body minimal 16px.
11. Form mempunyai error message yang jelas.
12. Gambar penting memiliki alt text.
13. Gunakan struktur heading yang benar.
14. Modal mendukung keyboard dan focus management.

Uji pada:
- 320px.
- 360px.
- 375px.
- 390px.
- 414px.
- 768px.
- 1024px.
- 1280px.
- 1440px.

Jangan ada horizontal overflow.

---

# 14. PERFORMANCE & MOBILE EXPERIENCE

Target:

- LCP: ≤ 2.5 detik pada kondisi pengujian yang wajar.
- CLS: ≤ 0.1.
- INP: ≤ 200ms pada kondisi pengujian yang wajar.
- Gunakan optimasi gambar.
- Lazy loading pada galeri.
- Hindari JavaScript yang tidak diperlukan.
- Gunakan font subset jika memungkinkan.
- Gunakan WebP/AVIF.
- Prioritaskan loading konten utama.
- Jangan memuat semua foto galeri sekaligus.

Untuk invitation page:
- Utamakan first contentful paint.
- QR harus mudah dimuat.
- Tidak boleh bergantung pada animasi berat.
- Hindari autoplay musik.
- Pastikan tetap nyaman pada jaringan seluler Indonesia.

---

# 15. CONTENT DESIGN & MICROCOPY

Seluruh UI menggunakan Bahasa Indonesia yang natural dan profesional.

Tone:
- Ramah.
- Sopan.
- Tidak terlalu formal.
- Tidak terlalu santai.

Contoh:

Gunakan:
"Pesanan Anda sedang kami verifikasi."

Hindari:
"Order is processing."

Gunakan:
"Undangan Anda siap ditinjau."

Hindari:
"Preview generated successfully."

Gunakan:
"Belum ada tamu yang check-in."

Hindari:
"No records found."

Gunakan format Rupiah:
Rp1.500.000.

Format tanggal:
2 Desember 2026.

Waktu:
19.00 WIB.

Gunakan timezone sesuai lokasi acara:
- WIB.
- WITA.
- WIT.

---

# 16. ASSET CHECKLIST

Siapkan aset berikut:

## Brand assets
- Logo primary SVG.
- Logo horizontal SVG.
- Icon mark SVG.
- Favicon.
- Brand color tokens.
- Social media profile image.

## UI assets
- Empty state illustrations.
- Success illustrations.
- Error illustrations.
- Loading indicators.
- QR placeholder khusus demo.

## Invitation assets
- Elegant classic cover.
- Modern minimalist cover.
- Floral botanical illustration.
- Corporate event image.
- Nusantara pattern.
- Wedding photo samples.
- Event photo samples.

## Documentation assets
- Excel import template.
- PDF invoice example.
- PDF attendance report example.
- WhatsApp invitation preview.

Gunakan foto stok berlisensi sesuai ketentuan atau aset original.

Jangan menggunakan foto ber-watermark.

---

# 17. TECHNICAL DESIGN IMPLEMENTATION GUIDELINES

Sebelum mengubah project, periksa struktur repository yang sudah tersedia.

Jangan menghapus atau mengganti konfigurasi yang sudah berfungsi tanpa alasan teknis.

Jika project belum memiliki stack, rekomendasikan:
- Next.js.
- TypeScript.
- Tailwind CSS.
- shadcn/ui sebagai basis komponen.
- Lucide React.
- Framer Motion untuk animasi yang diperlukan.

Gunakan design token terpusat.

Struktur komponen harus modular.

Pisahkan:
- Layout.
- UI components.
- Feature components.
- Pages.
- Design tokens.
- Invitation templates.
- Shared utilities.

### Ketentuan penting

1. Jangan membuat satu file halaman raksasa.
2. Jangan menduplikasi komponen.
3. Jangan menggunakan inline styling secara berlebihan.
4. Gunakan reusable components.
5. Semua form memiliki validasi.
6. Semua tombol memiliki fungsi.
7. Semua navigasi memiliki tujuan.
8. Semua state mempunyai tampilan yang jelas.
9. Jangan menggunakan data produksi palsu.
10. Data demo harus dipisahkan dan diberi label.
11. Jangan mengekspos informasi pribadi tamu.
12. Jangan mengasumsikan semua klien memiliki akses admin.

### Data dan integrasi

UI harus siap dihubungkan dengan:
- Supabase.
- Midtrans.
- WhatsApp Business Platform / Meta Cloud API.
- QR code generator.
- Excel import/export.
- PDF generation.

Jangan menampilkan status transaksi sukses hanya karena tombol pembayaran diklik.

Jangan mengklaim WhatsApp terkirim jika belum ada konfirmasi status pengiriman.

Jika backend belum tersedia, gunakan mock data yang terstruktur dan beri label demo. Buat service abstraction agar integrasi backend dapat ditambahkan tanpa membongkar UI.

---

# 18. CRITICAL BUSINESS RULES THAT MUST BE REFLECTED IN UI

Jangan mengubah keputusan bisnis berikut demi kemudahan desain.

1. Digivit hanya dijalankan oleh tim Digivit sendiri.
2. Klien melakukan pemesanan melalui portal.
3. Klien memilih paket dan template tetap.
4. Harga dan fasilitas paket dikelola admin.
5. DP adalah 50%.
6. DP menjadi tanda jadi booking dan tidak dikembalikan jika klien membatalkan.
7. Pelunasan jatuh tempo H-1 acara dengan batas akhir H+1.
8. Midtrans merupakan payment gateway utama.
9. QRIS statis merupakan alternatif dengan verifikasi manual.
10. Invoice DP dan pelunasan diperlukan.
11. Klien wajib menyetujui pratinjau undangan sebelum broadcast.
12. Broadcast dilakukan sistem, bukan dikirim satu per satu oleh klien.
13. Setiap tamu mendapatkan link pribadi dan QR unik.
14. Usher mengakses melalui link dan PIN per acara.
15. QR yang sudah digunakan tidak boleh dianggap sebagai check-in baru.
16. Walk-in dapat dicatat melalui form.
17. Kehadiran mencatat waktu otomatis.
18. Klien memiliki akses monitoring read-only.
19. Data laporan dan ekspor klien ditahan jika acara selesai tetapi belum lunas.
20. Layanan hari-H tetap berjalan meskipun pelunasan belum dilakukan.
21. Setelah pelunasan diverifikasi, laporan klien dibuka.
22. Data antaracara harus terpisah.

Semua aturan tersebut harus tercermin dalam interface, feedback, dan status.

---

# 19. THINGS TO AVOID

Hindari secara tegas:

### Visual
- Tampilan seperti template dashboard gratis.
- Gradient ungu-biru generik.
- Warna gold terlalu mencolok.
- Shadow terlalu tebal.
- Border di setiap elemen.
- Typography terlalu kecil.
- Terlalu banyak font.
- Icon campur aduk.
- Layout terlalu padat.
- Foto stok berkualitas rendah.
- Ilustrasi kartun yang tidak sesuai brand.
- Glassmorphism berlebihan.

### UX
- Form panjang tanpa progress.
- Tombol tanpa fungsi.
- Modal yang terlalu sering.
- Tabel yang dipaksakan pada mobile.
- CTA yang tidak jelas.
- Status yang membingungkan.
- Tidak ada feedback setelah aksi.
- Error hanya ditampilkan dalam bentuk kode teknis.
- Scanner yang sulit digunakan.
- QR terlalu kecil.
- Informasi penting tersembunyi.

### Business
- Mengubah skema DP.
- Menghilangkan proses approval.
- Membuat klien bisa mengirim broadcast sendiri tanpa mekanisme admin.
- Membuat template bebas drag-and-drop.
- Menampilkan laporan kepada klien yang masih terkunci.
- Membuat klaim pengiriman atau pembayaran berhasil tanpa konfirmasi.

---

# 20. EXPECTED DESIGN DELIVERABLES

Hasil implementasi harus mencakup:

## A. Brand
- Konsep logo.
- Wordmark.
- Icon mark.
- Favicon.
- Brand tokens.

## B. Design system
- Color palette.
- Typography.
- Spacing.
- Grid.
- Radius.
- Shadows.
- Icons.
- Buttons.
- Forms.
- Cards.
- Tables.
- Badges.
- Modals.
- Toasts.
- Loading states.
- Empty states.
- Error states.

## C. Public website
- Landing page.
- Pricing.
- Template showcase.
- FAQ.
- Contact.

## D. Client portal
- Login.
- Dashboard.
- Form pemesanan.
- Paket.
- Template.
- Daftar tamu.
- Pembayaran.
- Invoice.
- Preview approval.
- Status pesanan.
- Attendance dashboard.

## E. Admin panel
- Dashboard.
- Order management.
- Event management.
- Guest management.
- Invitation builder.
- Broadcast management.
- Payment management.
- Reports.
- Settings.
- Usher access management.

## F. Invitation templates
- Elegant Classic.
- Modern Minimalist.
- Floral / Rustic.
- Formal Corporate.
- Adat / Nusantara.

## G. Usher
- Access.
- Scanner.
- Valid result.
- Already used result.
- Invalid result.
- Manual search.
- Walk-in.
- Offline state.
- Sync state.

## H. Guest
- Invitation.
- RSVP.
- Personal QR.
- Thank you page.

---

# 21. IMPLEMENTATION PRIORITY

Jangan mengimplementasikan semua tampilan tanpa urutan.

Gunakan prioritas berikut.

### Priority 1 — Core operational experience

1. Admin dashboard.
2. Event management.
3. Guest management.
4. Usher scanner.
5. Scan validation states.
6. Walk-in form.
7. Thank you page.
8. Attendance report.

Tujuannya memastikan fungsi inti layanan berjalan.

### Priority 2 — Business workflow

1. Public landing page.
2. Client login.
3. Client dashboard.
4. Order form.
5. Package selection.
6. Payment.
7. Order management.
8. Preview approval.

### Priority 3 — Invitation experience

1. Elegant Classic.
2. Modern Minimalist.
3. Floral / Rustic.
4. Formal Corporate.
5. Adat / Nusantara.
6. RSVP.
7. Personal QR.

### Priority 4 — Polish

1. Micro animations.
2. Responsive refinements.
3. Loading states.
4. Empty states.
5. Accessibility.
6. Performance optimization.
7. Visual QA.

---

# 22. FINAL QUALITY CONTROL

Sebelum menyatakan pekerjaan selesai, lakukan pemeriksaan berikut.

### Visual QA

- Semua halaman memiliki visual hierarchy.
- Semua halaman menggunakan design tokens.
- Tidak ada komponen yang terlihat tidak konsisten.
- Typography konsisten.
- Spacing konsisten.
- Semua template undangan memiliki karakter berbeda.
- Dashboard tidak terlihat seperti template generik.

### Responsive QA

- Mobile 320px tidak overflow.
- Mobile 375px nyaman digunakan.
- Mobile 390px tampil optimal.
- Tablet memiliki layout adaptif.
- Desktop memiliki hierarchy yang jelas.

### Interaction QA

- Semua button berfungsi.
- Semua form dapat diisi.
- Validasi berjalan.
- Modal dapat ditutup.
- Toast muncul setelah aksi.
- Navigasi bekerja.
- Search bekerja pada data demo.
- Filter bekerja pada data demo.
- Pagination bekerja jika digunakan.
- Preview template dapat dibuka.
- QR scanner memiliki fallback.

### Business QA

- Status pesanan terpisah dari status pembayaran.
- DP 50% ditampilkan dengan benar.
- Approval undangan wajib.
- Broadcast memiliki confirmation.
- QR unik per tamu.
- Duplicate scan terdeteksi.
- Walk-in dapat dicatat.
- Waktu check-in ditampilkan.
- Laporan mengikuti aturan pembayaran.

### Accessibility QA

- Keyboard navigation.
- Focus state.
- Contrast.
- Accessible labels.
- Touch target minimal 44px.
- Reduced motion.

---

# 23. WORKING INSTRUCTIONS FOR CLAUDE CODE

Ikuti instruksi ini selama proses pengerjaan:

1. Periksa repository terlebih dahulu.
2. Identifikasi teknologi, struktur, dan komponen yang sudah tersedia.
3. Buat atau sesuaikan design tokens.
4. Tentukan arsitektur layout dan komponen reusable.
5. Implementasikan halaman berdasarkan prioritas.
6. Gunakan mock data terstruktur jika backend belum tersedia.
7. Pastikan setiap halaman dapat diakses melalui navigasi.
8. Uji setiap komponen pada mobile dan desktop.
9. Periksa seluruh interaction states.
10. Lakukan visual refinement sebelum menyelesaikan pekerjaan.

Jangan berhenti setelah membuat satu halaman.

Jangan hanya memberikan rekomendasi desain tanpa implementasi.

Jangan meminta keputusan ulang untuk hal-hal visual yang sudah ditetapkan dalam prompt ini. Ambil keputusan profesional jika terdapat detail kecil yang belum ditentukan.

Jika terdapat keterbatasan backend, jelaskan dengan jelas dan implementasikan UI yang siap diintegrasikan.

Jangan mengorbankan kualitas visual hanya demi menyelesaikan halaman dengan cepat.

---

# FINAL DESIGN NORTH STAR

Bayangkan Digivit sebagai perpaduan antara:

- Stripe dalam hal profesionalisme produk SaaS.
- Linear dalam hal konsistensi interface.
- Apple dalam hal kesederhanaan.
- Luxury wedding editorial dalam hal estetika undangan.
- Sistem operasional event profesional dalam hal efisiensi check-in.

**Digivit harus terasa seperti satu produk premium yang memiliki dua wajah:**

1. Di depan, pengalaman undangan digital yang indah, personal, dan berkesan.
2. Di belakang, sistem manajemen acara yang cepat, akurat, dan dapat diandalkan.

Pengguna harus langsung merasakan bahwa Digivit bukan sekadar website undangan, melainkan layanan digital profesional yang mengelola perjalanan sebuah acara dari undangan pertama hingga tamu terakhir tercatat hadir.

**DESIGN PRINCIPLE:**

"Beautiful for Guests. Effortless for Clients. Powerful for Operators."

Bangun Digivit dengan kualitas visual yang layak menjadi produk SaaS komersial untuk pasar Indonesia.
