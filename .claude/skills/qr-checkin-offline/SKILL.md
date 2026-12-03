---
name: qr-checkin-offline
description: Gunakan saat mengerjakan kode unik tamu, pembuatan QR, halaman scan usher, form walk-in, mode offline (PWA/IndexedDB), atau sinkronisasi check-in.
---

# QR, check-in, dan mode offline

Acuan: `docs/PRD.md` M4, M5, 9.4, 10.3; tampilan: `docs/Prompt-Desain-Digivit.md` bagian 10–11.

## Kode tamu
- `guests.code`: nanoid ≥10 karakter dengan alfabet tanpa karakter ambigu (tanpa 0/O, 1/l/I). Unik global.
- QR hanya berisi URL/kode acak. **Jangan** memasukkan nama, nomor HP, atau ID berurutan.
- Regenerate kode: hanya admin, dicatat di `audit_logs` (`regenerate_code`), kode lama langsung tidak berlaku.

## Validasi scan (di server)
- **Hijau – Berhasil check-in**: kode dikenal, acara ini, belum ada check-in `valid` → buat check-in `valid`, waktu dari server.
- **Kuning – QR sudah digunakan**: sudah ada check-in `valid` → tampilkan nama + waktu check-in sebelumnya; catat sebagai `duplicate`, bukan kehadiran baru.
- **Merah – QR tidak dikenali**: kode tidak ada atau milik acara lain → tawarkan "Cari Nama" dan "Input Walk-in". Jangan bocorkan data acara lain.
- Batalkan check-in: status `cancelled`, `cancelled_by/at`, dicatat di audit log.

## Mode offline
- Cache minimal di IndexedDB: kode, nama, instansi, kategori, status check-in. Tidak menyimpan nomor HP/email bila tidak perlu.
- Antrean lokal; ID check-in (uuid) dibuat di perangkat → sinkronisasi idempoten.
- `was_offline = true`, `checked_in_at` = waktu perangkat, `recorded_at` = waktu server.
- Konflik (dua perangkat offline memindai tamu sama): check-in dengan jam **paling awal** yang sah, sisanya `duplicate`.
- UI: indikator Online/Offline/Menunggu sinkronisasi/Selesai/Gagal, jumlah tertunda, waktu sinkron terakhir. Jangan mengklaim tersinkron sebelum server mengonfirmasi. Sarankan satu perangkat per pintu saat offline.

## Scanner
- Kamera belakang, elemen terbesar di layar, mode gelap kontras tinggi.
- Bila izin kamera ditolak/tidak ada kamera: tampilkan penjelasan + cara mengaktifkan, dan fallback cari tamu manual.
- Pustaka scanner (Tahap 3): `BarcodeDetector` bawaan browser bila ada, cadangan `jsqr` (iOS Safari). Komponen: `components/usher/qr-scanner.tsx`.
- Izin kamera ditolak / bukan HTTPS / tanpa kamera: kotak penjelasan + tombol Coba Lagi, arahkan ke Cari Nama.

## Skenario uji wajib
- Scan ganda di perangkat sama; dua perangkat offline memindai tamu yang sama lalu sinkron.
- Sinkron ulang antrean yang sama (harus idempoten).
- QR milik acara lain; kode acak tidak dikenal; usher dengan akses dicabut.
