-- Digivit — pengerasan fungsi (Tahap 6, saran Supabase Security Advisor 2026-12-07).
--
-- 1. Fungsi bantu RLS (security definer) dipindah dari `public` ke skema `private`, yang TIDAK
--    dibuka ke Data API. Sebelumnya bisa dipanggil langsung lewat /rest/v1/rpc/... oleh pengguna login.
--    Kebijakan RLS menyimpan fungsi berdasarkan OID, jadi tetap memakai fungsi yang sama setelah dipindah.
-- 2. Semua fungsi memakai search_path kosong (nama objek di badan fungsi sudah lengkap: public.*, auth.uid()),
--    mencegah pembajakan lewat objek bernama sama di skema lain.
-- 3. Penomoran pesanan & invoice (next_order_seq/next_invoice_seq) ikut ke `private`; boleh dipanggil
--    peran authenticated/service_role (server Digivit lewat koneksi langsung), tetap tertutup dari API.
--
-- Jangan mengedit file ini setelah diterapkan; buat migrasi baru.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- Fungsi bantu RLS
alter function public.my_vendor_id() set schema private;
alter function public.my_client_id() set schema private;
alter function public.is_event_admin(uuid) set schema private;
alter function public.is_order_admin(uuid) set schema private;
alter function public.is_order_client(uuid) set schema private;
alter function public.is_event_client(uuid) set schema private;
alter function public.is_event_client_unlocked(uuid) set schema private;

alter function private.my_vendor_id() set search_path = '';
alter function private.my_client_id() set search_path = '';
alter function private.is_event_admin(uuid) set search_path = '';
alter function private.is_order_admin(uuid) set search_path = '';
alter function private.is_order_client(uuid) set search_path = '';
alter function private.is_event_client(uuid) set search_path = '';
alter function private.is_event_client_unlocked(uuid) set search_path = '';

-- Izin tetap: hanya authenticated (anon tidak punya kebijakan yang memakai fungsi ini).
revoke all on function private.my_vendor_id(), private.my_client_id(), private.is_event_admin(uuid),
  private.is_order_admin(uuid), private.is_order_client(uuid), private.is_event_client(uuid),
  private.is_event_client_unlocked(uuid) from public, anon;
grant execute on function private.my_vendor_id(), private.my_client_id(), private.is_event_admin(uuid),
  private.is_order_admin(uuid), private.is_order_client(uuid), private.is_event_client(uuid),
  private.is_event_client_unlocked(uuid) to authenticated;

-- Penomoran pesanan & invoice
alter function public.next_order_seq() set schema private;
alter function public.next_invoice_seq() set schema private;
alter function private.next_order_seq() set search_path = '';
alter function private.next_invoice_seq() set search_path = '';
revoke all on function private.next_order_seq(), private.next_invoice_seq() from public, anon;
grant execute on function private.next_order_seq(), private.next_invoice_seq() to authenticated, service_role;

-- Trigger updated_at (plpgsql biasa, tidak security definer): kunci search_path.
alter function public.set_updated_at() set search_path = '';
