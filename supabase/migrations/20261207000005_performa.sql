-- Digivit — performa (Tahap 6, saran Supabase Performance Advisor 2026-12-07).
--
-- 1. Indeks untuk setiap foreign key yang belum punya indeks penutup: mempercepat join dan
--    pemeriksaan relasi saat baris induk dihapus/diubah.
-- 2. Tiga kebijakan RLS klien memanggil auth.uid() sekali per query (dibungkus select),
--    bukan per baris. Isi aturan TIDAK berubah.
--
-- Jangan mengedit file ini setelah diterapkan; buat migrasi baru.

create index if not exists audit_logs_vendor_idx on public.audit_logs (vendor_id);
create index if not exists broadcast_recipients_guest_idx on public.broadcast_recipients (guest_id);
create index if not exists broadcast_recipients_session_idx on public.broadcast_recipients (session_id);
create index if not exists checkins_usher_access_idx on public.checkins (usher_access_id);
create index if not exists gateway_transactions_payment_idx on public.gateway_transactions (payment_id);
create index if not exists guests_category_idx on public.guests (category_id);
create index if not exists invoices_payment_idx on public.invoices (payment_id);
create index if not exists message_templates_vendor_idx on public.message_templates (vendor_id);
create index if not exists order_photos_client_idx on public.order_photos (client_id);
create index if not exists order_photos_draft_idx on public.order_photos (draft_id);
create index if not exists orders_event_idx on public.orders (event_id);
create index if not exists orders_package_idx on public.orders (package_id);
create index if not exists payment_proofs_payment_idx on public.payment_proofs (payment_id);
create index if not exists send_logs_broadcast_idx on public.send_logs (broadcast_id);
create index if not exists send_logs_recipient_idx on public.send_logs (recipient_id);
create index if not exists send_logs_session_idx on public.send_logs (session_id);
create index if not exists send_sessions_broadcast_idx on public.send_sessions (broadcast_id);

drop policy "klien baca pengaturan vendor" on public.vendor_settings;
create policy "klien baca pengaturan vendor" on public.vendor_settings for select to authenticated
  using (exists (select 1 from public.clients c where c.auth_user_id = (select auth.uid()) and c.vendor_id = vendor_settings.vendor_id));

drop policy "klien baca diri sendiri" on public.clients;
create policy "klien baca diri sendiri" on public.clients for select to authenticated
  using (auth_user_id = (select auth.uid()));

drop policy "klien baca teks bawaan aktif" on public.message_templates;
create policy "klien baca teks bawaan aktif" on public.message_templates for select to authenticated
  using (active and exists (select 1 from public.clients c where c.auth_user_id = (select auth.uid()) and c.vendor_id = message_templates.vendor_id));
