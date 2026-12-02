---
name: supabase-db-rls
description: Gunakan saat membuat atau mengubah tabel, migrasi, kebijakan RLS, fungsi SQL, atau query Supabase di Digivit.
---

# Supabase: skema, migrasi, dan RLS

Sumber kebenaran skema: `docs/PRD.md` bagian 11 (Model Data). Baca bagian itu sebelum mengubah tabel.

## Entitas utama (ringkas dari PRD 11)
- `vendors` → `admin_users`, `events`, `packages`, `clients`, `invitation_templates` (bawaan sistem)
- `events` → `guest_categories`, `guests`, `invitations` (0..1), `usher_access`, `client_access`, `checkins`, `broadcasts`
- `guests` → `rsvps` (0..1), `checkins` (hanya satu `valid`), `broadcast_recipients`
- `clients` → `orders` → `payments`, `invoices`, `order_status_logs`, `event` (0..1 setelah disetujui)
- `broadcasts` → `broadcast_recipients`; `audit_logs` untuk aksi sensitif
- Enum penting: `orders.status` (PRD 4.3), `orders.payment_status` (`unpaid|dp|paid`), `payments.status` (`pending|awaiting_verification|paid|rejected|expired|refunded`), `checkins.status` (`valid|duplicate|cancelled`), `broadcast_recipients.status` (`queued|sent|delivered|read|failed`).

## Aturan
- Setiap perubahan skema lewat file migrasi **baru** (`npx supabase migration new <nama>`). Jangan mengedit migrasi lama yang sudah diterapkan.
- RLS **aktif di semua tabel**. Tabel tanpa kebijakan = tidak bisa diakses (itu yang benar untuk tabel internal).
- Service role key hanya di server (route handler/server action/job). Tidak pernah di bundle browser.
- Simpan waktu sebagai `timestamptz` (UTC). Zona waktu acara di `events.timezone`.

## Pola RLS per peran
- **Admin**: baris dengan `vendor_id` = vendor milik `auth.uid()` (lewat `admin_users`). Untuk tabel anak (guests, checkins) gabungkan ke `events.vendor_id`.
- **Klien**: hanya pesanan/acara miliknya (`client_id = auth.uid()`), read-only untuk data acara; hasil buku tamu tidak terbaca bila `orders.results_locked`.
- **Usher**: **tidak** mengakses tabel langsung. Semua lewat fungsi server/RPC yang memeriksa token + PIN `usher_access` (belum dicabut, dalam masa berlaku), dan hanya untuk `event_id` itu.
- **Publik/tamu**: hanya lewat RPC/route server (mis. ambil undangan berdasarkan `guests.code`), mengembalikan kolom minimum.

## Contoh
Benar:
```sql
create policy "admin baca tamu vendor sendiri" on guests for select
using (exists (
  select 1 from events e join admin_users a on a.vendor_id = e.vendor_id
  where e.id = guests.event_id and a.id = auth.uid()
));
```
Salah (membuka semua baris ke semua user login):
```sql
create policy "baca tamu" on guests for select using (auth.role() = 'authenticated');
```

## Index penting
- `guests (event_id, code)` dan `unique (code)`
- Satu check-in sah per tamu: `create unique index on checkins (guest_id) where status = 'valid';`
- `orders (order_number)` unik; sequence untuk nomor invoice.

## Menguji RLS
- Jalankan query sebagai peran berbeda (admin vendor A, admin vendor B, klien, anon) dan pastikan data acara lain **tidak** terlihat.
- Tambahkan tes untuk setiap kebijakan baru; jangan hanya mengandalkan UI.
