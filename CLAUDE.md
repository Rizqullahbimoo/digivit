# Digivit

Platform buku tamu digital + undangan online (pengganti buku tamu dan undangan kertas).
Dijalankan hanya oleh tim Digivit. Spesifikasi lengkap: docs/PRD.md (baca bagian terkait sebelum membuat fitur).
Acuan semua pekerjaan tampilan (brand, warna, tipografi, komponen, layout, microcopy): docs/Prompt-Desain-Digivit.md.
Panduan skill & konvensi: docs/Claude-Code-Skills-Digivit.md. Perbaikan yang disetujui untuk nanti: docs/Perbaikan-Tertunda.md. Keputusan founder di luar PRD: docs/Keputusan-Founder.md (tambahkan keputusan baru di sana). Aturan Next.js versi ini: @AGENTS.md

Prioritas bila dokumen bertentangan: logika bisnis/data/status → PRD; tampilan → prompt desain;
urutan kerja → instruksi founder per tahap. Konflik lain: catat dan tanyakan ke founder, jangan memutuskan sendiri.

## Stack
- Next.js 16 (App Router) + TypeScript (strict), Tailwind CSS v4 (token di `app/globals.css`), komponen gaya shadcn/ui di atas `radix-ui`
- lucide-react (ikon), class-variance-authority + tailwind-merge (`cn`), sonner (toast)
- Rencana (belum dipasang): Supabase (Postgres, Auth, Storage privat, Realtime, region Sydney ap-southeast-2 — diterima founder), Vercel, Midtrans, WhatsApp Cloud API, Resend
- Terpasang (Tahap 2): Zod 4 (validasi), ExcelJS (impor/ekspor), @react-pdf/renderer (PDF laporan), qrcode (PNG QR), Vitest
- Terpasang (Tahap 3): nanoid (kode tamu), jsqr (cadangan pemindai QR bila `BarcodeDetector` tidak ada)
- Terpasang (Tahap 6): @supabase/supabase-js, @supabase/ssr, postgres 4.2.0 (postgres.js, versi dikunci)
- Rencana: Playwright

## Perintah
- `npm run dev` | `npm run build` | `npm run lint` | `npm run typecheck`
- `npm test` (Vitest, tes logika di `lib/domain/*.test.ts` dan alur data DEMO di `lib/data/*.test.ts`)
- Belum dipasang: `npm run e2e` (Playwright), `npx supabase ...`
- Build pertama tanpa cache bisa kehabisan memori di langkah TypeScript; ulangi atau pakai `NODE_OPTIONS=--max-old-space-size=6144`

## Struktur
- `app/design-system` halaman pratinjau design system (Tahap 1)
- `components/brand` logo (SVG, path terpusat di `logo-paths.ts`), `components/ui` komponen dasar, `components/design-system` seksi halaman pratinjau
- `lib/design-tokens.ts` daftar token (cermin `app/globals.css`), `lib/status.ts` SUMBER TUNGGAL semua status (kode enum, label, transisi pesanan PRD 4.3), `lib/demo/` data DEMO
- `config/demo.ts` data demo yang mudah diganti (harga/paket belum diputuskan founder)
- `public/brand/` file SVG logo statis; `app/icon.svg` favicon
- `app/(admin)/admin/(panel)/...` panel admin (Tahap 2, data DEMO); `app/(admin)/admin/masuk` login DEMO (tanpa shell)
- `app/api/admin/...` route handler QR PNG, template impor, ekspor xlsx/pdf/csv
- `components/admin/` shell, tabel, form, dialog panel admin
- `lib/domain/` logika murni + tes (transisi aksi admin, filter tamu, template, label); `lib/data/` lapisan data DEMO di memori (`mock-db`, `seed`, `repo` baca, `mutations` tulis, `excel`, `report-pdf`) — diganti Supabase di Tahap 6
- `lib/actions/admin.ts` server action (validasi Zod, `requireAdmin()` stub DEMO di `lib/auth.ts`)
- `lib/messaging/` `MessagingService` + `MockMessagingService` (env `MESSAGING_PROVIDER`); `lib/links.ts` pembuat link /g /u /c /w (env `NEXT_PUBLIC_APP_URL`)
- `app/u/[token]` usher (PIN → `/scan`, API `api/{manifest,sync,cari}`), `app/w/[token]` form walk-in mandiri (`?kiosk=1`) (Tahap 3)
- `components/usher/` pemindai, layar hasil, cari tamu, form walk-in, aplikasi usher; `components/walkin/` form mandiri + terima kasih
- `lib/usher/` sisi browser: IndexedDB (`local-store`), hook `use-usher` (antrean + sinkron), protokol; `public/usher-sw.js` service worker (scope `/u/`, aktif di build produksi)
- `lib/usher-session.ts` cookie sesi usher (HMAC); `lib/data/checkins.ts` scan/sinkron/walk-in sisi server; `lib/domain/checkin.ts` aturan scan & konflik (dites)
- Portal klien (Tahap 4): `app/klien/(auth)/{masuk,daftar,lupa-sandi,atur-sandi/[token]}`, `app/klien/(portal)/...` (beranda, pesanan, pesanan/baru, pesanan/[id]/{bayar,pratinjau,tamu,kehadiran,ubah}, bayar/simulasi/[gid], profil); route `app/klien/{invoice,foto,ekspor,template-tamu}`
- `app/c/[token]` link pantau kehadiran (read-only), `app/paket` katalog paket publik, `app/api/webhooks/midtrans` webhook gateway
- `components/client/` shell, form pemesanan (`order-form/`), pembayaran, pratinjau, daftar tamu, papan kehadiran
- `lib/client-session.ts` sesi klien (cookie HMAC path /klien, `requireClient()`); `lib/actions/client.ts` server action klien; `lib/data/client-portal.ts` tulis (kepemilikan dicek per `clientId`), `lib/data/client-repo.ts` baca; `lib/data/invoice-pdf.tsx`
- `lib/payments/gateway.ts` abstraksi gateway (`PAYMENT_PROVIDER=mock` = SIMULASI DEMO); `lib/domain/{client-portal,order-form,gateway,password,password-rules,images}.ts` logika murni + tes
- Antrian Kirim WhatsApp semi-manual (Tahap 4b, `docs/Kebutuhan-Antrian-Kirim-WhatsApp.md`): admin `app/(admin)/admin/(panel)/{antrian,teks-undangan,acara/[id]/antrian}` (`/broadcast` dialihkan), klien `app/klien/(portal)/pesanan/[id]/{teks-undangan,kirim}`, ekspor `app/api/admin/acara/[id]/antrian`
- `lib/domain/send-queue.ts` logika murni (variabel teks, validasi, ritme jeda/batch/batas harian, transisi status) + tes; `lib/data/send-queue.ts` tulis, `lib/data/send-queue-repo.ts` baca; `lib/actions/send-queue.ts`; `config/whatsapp.ts` teks bawaan DEMO, imbauan, panduan tautan, klausul 7.4 (DRAF); `components/admin/send-queue/`, `components/client/send/`, `components/send/`
- Semi-manual BUKAN pengiriman sistem: sistem hanya membentuk link chat (web.whatsapp.com / wa.me) dan mencatat konfirmasi manusia. Jangan menambah otomasi klik, gateway QR tidak resmi, atau penyimpanan sesi/isi chat WhatsApp. Broadcast API (`sendBroadcast`) tetap di backlog lewat `MessagingService`
- Template undangan (Tahap 5): `templates/undangan/<id>/{template.tsx,schema.ts,palettes.ts}` (5 template, 3 palet masing-masing, id palet pertama `bawaan`), `_shared/` (view model `build.ts` murni, shell, RSVP, QR, hitung mundur, musik, beacon), `registry.tsx`, `schemas.ts` (validasi server), `fields.ts` (editor)
- `app/g/[kode]` link pribadi tamu = undangan lengkap (nama, RSVP + pesan privat ≤300, QR); halaman QR sederhana bila belum terbit; `/qr` PNG, `/buka` beacon POST "sudah membuka". `app/i/[slug]` link umum (tanpa nama/RSVP/QR), `/foto/[id]` hanya foto yang dipakai undangan terbit, `/og` gambar Open Graph tanpa nama tamu. `app/contoh/[template]?palet=&budaya=` contoh DEMO
- `lib/domain/invitation.ts` logika RSVP/hitung mundur/label zona (dites); `lib/data/invitation{,-repo}.ts`; `lib/actions/guest.ts` (RSVP, rate limit); `config/music.ts` lagu DEMO bawaan + `lib/data/invitation-music.ts` musik unggahan admin per acara (sesuai permintaan klien di form pesanan; diputar otomatis saat undangan dibuka, mulai pada sentuhan pertama bila browser memblokir); `components/invitation/template-frame.tsx` pratinjau template asli (admin & klien); `public/demo/foto/` foto DEMO (`scripts/generate-demo-photos.mjs`)
- Adat/Nusantara punya varian budaya (`adat-nusantara/cultures.ts`: Jawa, Sunda, Minang, Aceh, Lampung, Batak), motif per budaya di `motifs.tsx`, palet per budaya (`palettesFor`/`resolvePalette`); klien memilih budaya di form pesanan. Satu undangan = satu budaya; jangan mencampur motif antarbudaya
- Musik: klien memilih pakai/tanpa musik (+ catatan lagu) di form pesanan (`Order.musicRequest`); admin mengunggah file per acara (`api/admin/acara/[id]/musik`, validasi `lib/domain/audio.ts`, maks. 8 MB, satu file per acara, unggahan baru mengganti yang lama, diputar berulang); diputar publik lewat `/i/[slug]/musik/[id]` hanya bila undangan terbit dan memakainya
- Supabase (Tahap 6): `supabase/migrations/` skema + RLS + bucket privat (file baru untuk setiap perubahan, jangan edit yang sudah diterapkan); `supabase/tests/rls.test.ts` uji RLS di PGlite (Postgres WASM, ikut `npm test`); `lib/data/supabase-schema.test.ts` cek status SQL = `lib/status.ts`; `supabase/admin-pertama.sql` vendor + admin pertama; fungsi bantu RLS & penomoran di skema `private` (tidak terbuka ke API, `search_path` kosong); `.mcp.json` MCP Supabase (tanpa rahasia); langkah setup di `docs/Panduan-Supabase.md`
- Login admin (Tahap 6b): `proxy.ts` (Next 16, pengganti middleware) menyegarkan sesi Supabase & menolak tamu tanpa sesi di `/admin` + `/api/admin`; `lib/auth.ts` `requireAdmin()` = sesi `getClaims()` + baris `admin_users` (dipanggil di layout panel, setiap fungsi `lib/data/repo.ts`, server action, route handler); `lib/actions/admin-auth.ts` masuk/keluar; `lib/supabase/{env,server}.ts`. Tanpa env Supabase = mode DEMO
- Data ke Supabase per bagian (Tahap 6c+): modul `lib/data/*-store.ts` memilih Supabase (bila env ada) atau DEMO. Bagian 1: `lib/data/vendor-store.ts` paket & pengaturan vendor (admin pakai sesi → RLS; katalog/form pakai RLS publik paket aktif; identitas usaha untuk portal klien/link tamu/invoice lewat `lib/supabase/service.ts` service role di server), konversi baris di `lib/data/vendor-rows.ts`. Data lain masih DEMO di `mock-db`
- Akses Postgres langsung (Tahap 6, keputusan founder 2026-12-07): `lib/db/` antarmuka `Q`/`Database`, `postgres.ts` (postgres.js ke pooler `DATABASE_URL`, `prepare:false`), `scope.ts` `withIdentity` (transaksi + `set local role` + klaim JWT → RLS berlaku), `index.ts` `asAdmin`/`asClientUser`/`asService` + saklar `supabaseStoreEnabled()` (`DATA_STORE=supabase`, dinyalakan sekaligus setelah bagian 2–7 siap). Tes lapisan data ke PGlite lewat `supabase/tests/harness.ts` (`createTestPostgres`, `pgliteDatabase`, `setDatabaseForTests`). Cek koneksi: `scripts/cek-database.mjs`
- Unit kerja Supabase (Tahap 6 bagian 2b): `lib/data/unit.ts` `runUnit({kind:"admin",admin}|{kind:"service"}, fn)` = satu transaksi repeatable read (RLS sesuai identitas), data dimuat ke bentuk `MockDb`, logika bisnis yang SAMA dengan DEMO dijalankan, hanya baris berubah ditulis balik, konflik diulang (maks. 3). `db()` di dalam unit = data unit; di luar unit saat `DATA_STORE=supabase` = galat. Peta tabel `lib/data/tables.ts`; id baru = UUID (`newId`). Tes `lib/data/unit.test.ts` (PGlite: simpan-muat seluruh data DEMO, alur pesanan, RLS, rollback). Migrasi 0006: FK deferrable + kolom urutan `ord`. Bagian 2c: SEMUA pemanggil sudah dibungkus — tulis `adminUnit(admin, fn)` / `serviceUnit(fn)`, baca `readAs(admin | SERVICE_READER, fn)` (salinan beku per permintaan; mengubah data saat baca = galat). Akses klien/tamu/usher/link dibaca sebagai service SETELAH token/kepemilikan dicek; `getEventBundleForVerifiedAccess` hanya untuk ekspor yang aksesnya sudah dicek. Tes `lib/data/wiring.test.ts` (semua fungsi baca: hasil DEMO = Supabase) + `supabase/tests/seeded.ts` (PGlite berisi data DEMO). Belum: pembatasan muatan per acara/klien, uji konflik di Postgres asli
- File (Tahap 6 Storage): `lib/storage/files.ts` `FileStore` (Supabase Storage bucket privat saat `DATA_STORE=supabase`, memori saat DEMO; path `demo/...` = gambar `public/demo/foto`), `fileResponse` = cek akses dulu di route, lalu 302 ke signed URL berumur pendek (DEMO: isi langsung). Logika bisnis memanggil `stageFile(bucket, prefix, bytes, mime)` (`lib/data/unit-files.ts`) dan menyimpan path di baris; `runUnit` mengunggah sebelum commit, menghapus lagi bila gagal, dan menghapus file yang barisnya hilang/terganti setelah commit (kolom file di `TableSpec.file`, `lib/data/tables.ts`). Jangan menyimpan isi file di baris data
- Login klien Supabase (Tahap 6, keputusan founder 2026-12-08): saat `DATA_STORE=supabase` `getClientSession()` = sesi Supabase Auth (cookie terpisah `sb-dgv-klien` path `/klien`, `lib/supabase/client-cookie.ts`, disegarkan `proxy.ts`), baris `clients.auth_user_id`. Alur di `lib/client-auth.ts` (daftar, masuk, Google `CLIENT_GOOGLE_LOGIN=on` + balik di `app/klien/auth/google`, atur ulang lewat link email, ganti sandi; akun admin tak pernah ditaut ke klien) memakai port `lib/supabase/client-auth.ts` (dites dengan port palsu di `lib/client-auth.test.ts`). Email lewat `lib/email` (Resend bila `RESEND_API_KEY`+`EMAIL_FROM`, selain itu log server). Link atur ulang TIDAK PERNAH ditampilkan di layar di luar mode DEMO. Mode DEMO tetap cookie HMAC
- Katalog paket: `components/client/package-catalog.tsx` dipakai `/paket` (publik) dan tab Katalog portal `/klien/katalog` (tanpa login); memesan (`/klien/pesanan/baru?paket=`) wajib login lalu kembali ke paket terpilih
- Rencana: `app/api/webhooks/whatsapp`

## Aturan yang tidak boleh dilanggar
- Semua tabel punya RLS aktif. Jangan pernah memakai service role key di kode klien/browser.
- Kode QR tamu = string acak (nanoid, ≥10 karakter, alfabet tanpa karakter ambigu). Jangan menaruh nama/HP di QR.
- Check-in: satu check-in `valid` per tamu (unique partial index). Waktu check-in dari server, kecuali mode offline.
- Pembayaran: status hanya berubah dari webhook Midtrans yang tanda tangannya valid, atau dari verifikasi admin (QRIS statis). Jangan percaya status dari browser.
- DP = 50% harga paket. Pelunasan jatuh tempo H-1, batas akhir H+1. Hasil buku tamu dikunci untuk klien sampai lunas.
- Broadcast hanya untuk pesanan berstatus "Siap disebar" (pratinjau sudah disetujui klien, DP terverifikasi).
- Foto tamu & bukti bayar di bucket privat, diakses lewat signed URL berumur pendek.
- Simpan waktu dalam UTC, tampilkan sesuai zona waktu acara (WIB/WITA/WIT).
- Teks UI dalam Bahasa Indonesia.
- Template undangan bersifat tetap: klien hanya mengganti isi dan pilihan warna yang disediakan template. Tidak ada editor bebas.
- Pengiriman WhatsApp selalu lewat satu service abstraction (`MessagingService`), penyedia dipilih belakangan.
- Jangan membuat keputusan bisnis baru (harga, refund, kuota, hak akses, alur di luar PRD): tanyakan founder.
- Data demo/mock selalu diberi label `DEMO` dan disimpan terpisah dari logika.

## Cara kerja
- Kerjakan per fitur kecil, sertakan tes untuk logika bisnis (pembayaran, check-in, kuota).
- Jalankan lint, typecheck, dan tes terkait sebelum menyatakan selesai.
- Pakai token & komponen di `components/ui` sebelum membuat yang baru; jangan menulis warna hex langsung di komponen.
- Kontras WCAG AA dan target sentuh minimal 44px.
- Jangan menyimpan rahasia di repo; semua kunci lewat environment variable (lihat .env.example).
