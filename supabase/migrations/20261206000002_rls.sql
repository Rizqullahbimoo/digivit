-- Digivit — Row Level Security (Tahap 6). RLS aktif di SEMUA tabel.
--
-- Model akses:
-- - Admin (Supabase Auth + baris admin_users): semua data milik vendor-nya.
-- - Klien (Supabase Auth + clients.auth_user_id): BACA pesanan & acara miliknya sendiri.
--   Tulis klien lewat server action yang memeriksa kepemilikan per clientId.
--   Hasil buku tamu (check-in) tidak terbaca selama orders.results_locked.
-- - Usher, tamu, link klien (token), webhook: TIDAK mengakses tabel langsung. Semuanya lewat
--   route/server action yang memeriksa token/PIN lalu memakai service role (hanya di server).
-- - Publik (anon): hanya katalog paket aktif.
-- Tabel tanpa kebijakan untuk sebuah peran = tertutup bagi peran itu (disengaja).

------------------------------------------------------------------------------
-- Fungsi bantu (security definer agar tidak memicu RLS berulang)
------------------------------------------------------------------------------
create or replace function public.my_vendor_id() returns uuid
language sql stable security definer set search_path = public as $$
  select vendor_id from public.admin_users where id = auth.uid()
$$;

create or replace function public.my_client_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.clients where auth_user_id = auth.uid()
$$;

create or replace function public.is_event_admin(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.events e
    join public.admin_users a on a.vendor_id = e.vendor_id
    where e.id = p_event and a.id = auth.uid())
$$;

create or replace function public.is_order_admin(p_order uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.orders o
    join public.admin_users a on a.vendor_id = o.vendor_id
    where o.id = p_order and a.id = auth.uid())
$$;

create or replace function public.is_order_client(p_order uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.orders o
    join public.clients c on c.id = o.client_id
    where o.id = p_order and c.auth_user_id = auth.uid())
$$;

-- Acara milik klien (lewat pesanannya).
create or replace function public.is_event_client(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.events e
    join public.orders o on o.id = e.order_id
    join public.clients c on c.id = o.client_id
    where e.id = p_event and c.auth_user_id = auth.uid())
$$;

-- Hasil buku tamu terbuka untuk klien hanya bila tidak dikunci (lunas).
create or replace function public.is_event_client_unlocked(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.events e
    join public.orders o on o.id = e.order_id
    join public.clients c on c.id = o.client_id
    where e.id = p_event and c.auth_user_id = auth.uid() and not o.results_locked)
$$;

revoke all on function public.my_vendor_id(), public.my_client_id(), public.is_event_admin(uuid),
  public.is_order_admin(uuid), public.is_order_client(uuid), public.is_event_client(uuid),
  public.is_event_client_unlocked(uuid) from public, anon;
grant execute on function public.my_vendor_id(), public.my_client_id(), public.is_event_admin(uuid),
  public.is_order_admin(uuid), public.is_order_client(uuid), public.is_event_client(uuid),
  public.is_event_client_unlocked(uuid) to authenticated;

------------------------------------------------------------------------------
-- Aktifkan RLS di semua tabel
------------------------------------------------------------------------------
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

------------------------------------------------------------------------------
-- Vendor & admin
------------------------------------------------------------------------------
create policy "admin baca vendor sendiri" on public.vendors for select to authenticated
  using (id = public.my_vendor_id());

create policy "admin kelola pengaturan vendor" on public.vendor_settings for all to authenticated
  using (vendor_id = public.my_vendor_id()) with check (vendor_id = public.my_vendor_id());
-- Klien perlu identitas usaha untuk invoice.
create policy "klien baca pengaturan vendor" on public.vendor_settings for select to authenticated
  using (exists (select 1 from public.clients c where c.auth_user_id = auth.uid() and c.vendor_id = vendor_settings.vendor_id));

create policy "admin baca rekan vendor" on public.admin_users for select to authenticated
  using (vendor_id = public.my_vendor_id());

------------------------------------------------------------------------------
-- Paket, klien, pesanan
------------------------------------------------------------------------------
create policy "publik baca paket aktif" on public.packages for select to anon, authenticated
  using (is_active);
create policy "admin kelola paket" on public.packages for all to authenticated
  using (vendor_id = public.my_vendor_id()) with check (vendor_id = public.my_vendor_id());

create policy "admin kelola klien" on public.clients for all to authenticated
  using (vendor_id = public.my_vendor_id()) with check (vendor_id = public.my_vendor_id());
create policy "klien baca diri sendiri" on public.clients for select to authenticated
  using (auth_user_id = auth.uid());

create policy "admin kelola pesanan" on public.orders for all to authenticated
  using (vendor_id = public.my_vendor_id()) with check (vendor_id = public.my_vendor_id());
create policy "klien baca pesanan sendiri" on public.orders for select to authenticated
  using (client_id = public.my_client_id());

create policy "admin kelola riwayat status" on public.order_status_logs for all to authenticated
  using (public.is_order_admin(order_id)) with check (public.is_order_admin(order_id));
create policy "klien baca riwayat status" on public.order_status_logs for select to authenticated
  using (public.is_order_client(order_id));

create policy "admin baca draf" on public.order_drafts for select to authenticated
  using (exists (select 1 from public.clients c where c.id = order_drafts.client_id and c.vendor_id = public.my_vendor_id()));
create policy "klien kelola draf sendiri" on public.order_drafts for all to authenticated
  using (client_id = public.my_client_id()) with check (client_id = public.my_client_id());

create policy "admin kelola foto pesanan" on public.order_photos for all to authenticated
  using (exists (select 1 from public.clients c where c.id = order_photos.client_id and c.vendor_id = public.my_vendor_id()))
  with check (exists (select 1 from public.clients c where c.id = order_photos.client_id and c.vendor_id = public.my_vendor_id()));
create policy "klien baca foto sendiri" on public.order_photos for select to authenticated
  using (client_id = public.my_client_id());

------------------------------------------------------------------------------
-- Pembayaran (status hanya diubah server: webhook bertanda tangan valid / verifikasi admin)
------------------------------------------------------------------------------
create policy "admin kelola pembayaran" on public.payments for all to authenticated
  using (public.is_order_admin(order_id)) with check (public.is_order_admin(order_id));
create policy "klien baca pembayaran sendiri" on public.payments for select to authenticated
  using (public.is_order_client(order_id));

create policy "admin baca bukti bayar" on public.payment_proofs for select to authenticated
  using (exists (select 1 from public.payments p where p.id = payment_proofs.payment_id and public.is_order_admin(p.order_id)));
create policy "klien baca bukti bayar sendiri" on public.payment_proofs for select to authenticated
  using (exists (select 1 from public.payments p where p.id = payment_proofs.payment_id and public.is_order_client(p.order_id)));

create policy "admin baca transaksi gateway" on public.gateway_transactions for select to authenticated
  using (exists (select 1 from public.payments p where p.id = gateway_transactions.payment_id and public.is_order_admin(p.order_id)));
create policy "klien baca transaksi gateway sendiri" on public.gateway_transactions for select to authenticated
  using (exists (select 1 from public.payments p where p.id = gateway_transactions.payment_id and public.is_order_client(p.order_id)));
-- processed_notifications: tanpa kebijakan (hanya service role, dari webhook).

create policy "admin kelola invoice" on public.invoices for all to authenticated
  using (public.is_order_admin(order_id)) with check (public.is_order_admin(order_id));
create policy "klien baca invoice sendiri" on public.invoices for select to authenticated
  using (public.is_order_client(order_id));

------------------------------------------------------------------------------
-- Acara & tamu
------------------------------------------------------------------------------
create policy "admin kelola acara" on public.events for all to authenticated
  using (vendor_id = public.my_vendor_id()) with check (vendor_id = public.my_vendor_id());
create policy "klien baca acara sendiri" on public.events for select to authenticated
  using (public.is_event_client(id));

create policy "admin kelola kategori" on public.guest_categories for all to authenticated
  using (public.is_event_admin(event_id)) with check (public.is_event_admin(event_id));
create policy "klien baca kategori" on public.guest_categories for select to authenticated
  using (public.is_event_client(event_id));

create policy "admin kelola tamu" on public.guests for all to authenticated
  using (public.is_event_admin(event_id)) with check (public.is_event_admin(event_id));
create policy "klien baca tamu acara sendiri" on public.guests for select to authenticated
  using (public.is_event_client(event_id));

create policy "admin kelola rsvp" on public.rsvps for all to authenticated
  using (exists (select 1 from public.guests g where g.id = rsvps.guest_id and public.is_event_admin(g.event_id)))
  with check (exists (select 1 from public.guests g where g.id = rsvps.guest_id and public.is_event_admin(g.event_id)));
create policy "klien baca rsvp" on public.rsvps for select to authenticated
  using (exists (select 1 from public.guests g where g.id = rsvps.guest_id and public.is_event_client(g.event_id)));

create policy "admin kelola check-in" on public.checkins for all to authenticated
  using (public.is_event_admin(event_id)) with check (public.is_event_admin(event_id));
-- Hasil buku tamu dikunci untuk klien sampai lunas.
create policy "klien baca check-in bila tidak dikunci" on public.checkins for select to authenticated
  using (public.is_event_client_unlocked(event_id));

create policy "admin kelola akses usher" on public.usher_access for all to authenticated
  using (public.is_event_admin(event_id)) with check (public.is_event_admin(event_id));
create policy "admin kelola link klien" on public.client_access for all to authenticated
  using (public.is_event_admin(event_id)) with check (public.is_event_admin(event_id));

------------------------------------------------------------------------------
-- Undangan
------------------------------------------------------------------------------
create policy "admin kelola undangan" on public.invitations for all to authenticated
  using (public.is_event_admin(event_id)) with check (public.is_event_admin(event_id));
create policy "klien baca undangan sendiri" on public.invitations for select to authenticated
  using (public.is_event_client(event_id));

create policy "admin kelola musik" on public.invitation_music for all to authenticated
  using (public.is_event_admin(event_id)) with check (public.is_event_admin(event_id));
create policy "klien baca musik sendiri" on public.invitation_music for select to authenticated
  using (public.is_event_client(event_id));

create policy "admin baca pembukaan undangan" on public.invitation_opens for select to authenticated
  using (exists (select 1 from public.guests g where g.id = invitation_opens.guest_id and public.is_event_admin(g.event_id)));
create policy "klien baca pembukaan undangan" on public.invitation_opens for select to authenticated
  using (exists (select 1 from public.guests g where g.id = invitation_opens.guest_id and public.is_event_client(g.event_id)));

------------------------------------------------------------------------------
-- Antrian Kirim & broadcast
------------------------------------------------------------------------------
create policy "admin kelola teks bawaan" on public.message_templates for all to authenticated
  using (vendor_id = public.my_vendor_id()) with check (vendor_id = public.my_vendor_id());
create policy "klien baca teks bawaan aktif" on public.message_templates for select to authenticated
  using (active and exists (select 1 from public.clients c where c.auth_user_id = auth.uid() and c.vendor_id = message_templates.vendor_id));

create policy "admin kelola broadcast" on public.broadcasts for all to authenticated
  using (public.is_event_admin(event_id)) with check (public.is_event_admin(event_id));
create policy "klien baca broadcast" on public.broadcasts for select to authenticated
  using (public.is_event_client(event_id));

create policy "admin kelola penerima" on public.broadcast_recipients for all to authenticated
  using (exists (select 1 from public.broadcasts b where b.id = broadcast_recipients.broadcast_id and public.is_event_admin(b.event_id)))
  with check (exists (select 1 from public.broadcasts b where b.id = broadcast_recipients.broadcast_id and public.is_event_admin(b.event_id)));
create policy "klien baca penerima" on public.broadcast_recipients for select to authenticated
  using (exists (select 1 from public.broadcasts b where b.id = broadcast_recipients.broadcast_id and public.is_event_client(b.event_id)));

create policy "admin kelola sesi kirim" on public.send_sessions for all to authenticated
  using (public.is_event_admin(event_id)) with check (public.is_event_admin(event_id));
create policy "klien baca sesi kirim" on public.send_sessions for select to authenticated
  using (public.is_event_client(event_id));

create policy "admin kelola log kirim" on public.send_logs for all to authenticated
  using (public.is_event_admin(event_id)) with check (public.is_event_admin(event_id));
create policy "klien baca log kirim" on public.send_logs for select to authenticated
  using (public.is_event_client(event_id));

-- Buka kunci batas harian: hanya admin (dicatat di audit oleh server).
create policy "admin kelola buka kunci harian" on public.daily_limit_unlocks for all to authenticated
  using (public.my_vendor_id() is not null) with check (public.my_vendor_id() is not null);

------------------------------------------------------------------------------
-- Audit: admin membaca & menambah; tidak bisa mengubah/menghapus.
------------------------------------------------------------------------------
create policy "admin baca audit" on public.audit_logs for select to authenticated
  using (vendor_id = public.my_vendor_id());
create policy "admin tambah audit" on public.audit_logs for insert to authenticated
  with check (vendor_id = public.my_vendor_id());
