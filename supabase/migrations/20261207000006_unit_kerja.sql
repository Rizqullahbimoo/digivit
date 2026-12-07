-- Digivit — dukungan "unit kerja" lapisan data (Tahap 6 bagian 2b).
--
-- Server memuat data ke memori dalam satu transaksi, menjalankan logika bisnis yang sama dengan
-- mode DEMO, lalu menulis balik baris yang berubah. Untuk itu:
-- 1. Semua foreign key menjadi DEFERRABLE INITIALLY IMMEDIATE. Bagi semua klien lain perilakunya
--    TIDAK berubah (tetap dicek per pernyataan). Hanya transaksi unit kerja yang menjalankan
--    `set constraints all deferred`, sehingga relasi dicek saat commit (urutan tulis bebas,
--    mis. pesanan ↔ acara yang saling merujuk). Relasi tetap wajib valid.
-- 2. Kolom `ord` (identity) mencatat urutan baris ditambahkan, agar urutan daftar (riwayat status,
--    audit, log kirim) sama persis dengan mode DEMO. Tidak pernah diisi aplikasi.
--
-- Jangan mengedit file ini setelah diterapkan; buat migrasi baru.

do $$
declare r record;
begin
  for r in
    select c.conrelid::regclass as tbl, c.conname
    from pg_constraint c
    where c.contype = 'f' and c.connamespace = 'public'::regnamespace
  loop
    execute format('alter table %s alter constraint %I deferrable initially immediate', r.tbl, r.conname);
  end loop;
end $$;

alter table public.clients add column ord bigint generated always as identity;
alter table public.orders add column ord bigint generated always as identity;
alter table public.order_status_logs add column ord bigint generated always as identity;
alter table public.order_drafts add column ord bigint generated always as identity;
alter table public.order_photos add column ord bigint generated always as identity;
alter table public.payments add column ord bigint generated always as identity;
alter table public.payment_proofs add column ord bigint generated always as identity;
alter table public.gateway_transactions add column ord bigint generated always as identity;
alter table public.processed_notifications add column ord bigint generated always as identity;
alter table public.invoices add column ord bigint generated always as identity;
alter table public.events add column ord bigint generated always as identity;
alter table public.guest_categories add column ord bigint generated always as identity;
alter table public.guests add column ord bigint generated always as identity;
alter table public.rsvps add column ord bigint generated always as identity;
alter table public.usher_access add column ord bigint generated always as identity;
alter table public.client_access add column ord bigint generated always as identity;
alter table public.checkins add column ord bigint generated always as identity;
alter table public.invitations add column ord bigint generated always as identity;
alter table public.invitation_music add column ord bigint generated always as identity;
alter table public.invitation_opens add column ord bigint generated always as identity;
alter table public.message_templates add column ord bigint generated always as identity;
alter table public.broadcasts add column ord bigint generated always as identity;
alter table public.broadcast_recipients add column ord bigint generated always as identity;
alter table public.send_sessions add column ord bigint generated always as identity;
alter table public.send_logs add column ord bigint generated always as identity;
alter table public.daily_limit_unlocks add column ord bigint generated always as identity;
alter table public.audit_logs add column ord bigint generated always as identity;
