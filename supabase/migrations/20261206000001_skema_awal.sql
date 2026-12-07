-- Digivit — skema awal (Tahap 6). Cermin lib/domain/types.ts & PRD 11.2.
-- Semua waktu timestamptz (UTC); zona tampilan di events.timezone.
-- Nilai status = kode di lib/status.ts (dicek oleh lib/data/supabase-schema.test.ts).
-- Jangan mengedit file ini setelah diterapkan; buat migrasi baru.


-- updated_at otomatis
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

------------------------------------------------------------------------------
-- Vendor & admin
------------------------------------------------------------------------------
create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- Pengaturan usaha (invoice, kontak, rekening). Satu baris per vendor.
create table public.vendor_settings (
  vendor_id uuid primary key references public.vendors(id) on delete cascade,
  vendor_name text not null default '',
  vendor_address text not null default '',
  vendor_npwp text not null default '',
  admin_name text not null default '',
  admin_email text not null default '',
  contact_whatsapp text not null default '',
  bank_accounts jsonb not null default '[]'::jsonb,
  qris_merchant_name text not null default '',
  updated_at timestamptz not null default now()
);

-- id = auth.users.id
create table public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  name text not null,
  email text not null,
  role text not null default 'owner' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now()
);
create index admin_users_vendor_idx on public.admin_users(vendor_id);

------------------------------------------------------------------------------
-- Paket, klien, pesanan
------------------------------------------------------------------------------
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  name text not null,
  description text not null default '',
  max_invites int not null check (max_invites > 0),
  features text[] not null default '{}',
  price bigint not null check (price >= 0),
  is_active boolean not null default true,
  is_recommended boolean not null default false,
  sort_order int not null default 0
);
create index packages_vendor_idx on public.packages(vendor_id);

-- Akun portal klien = Supabase Auth (auth_user_id). Kata sandi TIDAK disimpan di sini.
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  phone text not null default '',
  email text not null,
  institution text,
  created_at timestamptz not null default now(),
  unique (vendor_id, email)
);

create sequence public.order_number_seq;
create sequence public.invoice_number_seq;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete restrict,
  package_id uuid not null references public.packages(id) on delete restrict,
  package_snapshot jsonb not null,
  total_amount bigint not null check (total_amount >= 0),
  dp_amount bigint not null check (dp_amount >= 0),
  event_details jsonb not null,
  requested_template_id text,
  requested_culture_id text,
  music_request jsonb,
  draft_guests jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in (
    'draft', 'awaiting_dp', 'awaiting_verification', 'needs_revision', 'processing',
    'awaiting_client_approval', 'ready_to_send', 'sent', 'ongoing', 'results_held',
    'completed', 'rejected', 'cancelled', 'expired')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'dp', 'paid')),
  results_locked boolean not null default true,
  event_id uuid, -- FK ditambahkan setelah tabel events
  cancellation_terms_accepted_at timestamptz,
  preview_approved_at timestamptz,
  preview_revision_count int not null default 0 check (preview_revision_count between 0 and 3),
  wa jsonb not null default '{"templateId":null,"text":"","status":"none","note":null,"submittedAt":null,"approvedAt":null,"approvedBy":null}'::jsonb,
  wa_clause_accepted_at timestamptz,
  wa_clause_record jsonb,
  admin_notes text not null default '',
  is_new boolean not null default true,
  created_by text not null default 'client' check (created_by in ('client', 'admin')),
  stopped_by text check (stopped_by in ('client', 'vendor')),
  dp_resolution text check (dp_resolution in ('needs_review', 'refunded', 'forfeited')),
  dp_resolution_note text,
  dp_resolved_by text,
  dp_resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_vendor_status_idx on public.orders(vendor_id, status);
create index orders_client_idx on public.orders(client_id);
create trigger orders_updated_at before update on public.orders for each row execute function public.set_updated_at();

create table public.order_status_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text,
  to_status text not null,
  actor text not null check (actor in ('admin', 'klien', 'sistem')),
  note text,
  created_at timestamptz not null default now()
);
create index order_status_logs_order_idx on public.order_status_logs(order_id, created_at);

create table public.order_drafts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  step int not null default 1,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index order_drafts_client_idx on public.order_drafts(client_id);
create trigger order_drafts_updated_at before update on public.order_drafts for each row execute function public.set_updated_at();

-- Foto unggahan klien untuk undangan (file di bucket privat `order-photos`).
create table public.order_photos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  order_id uuid references public.orders(id) on delete cascade,
  draft_id uuid references public.order_drafts(id) on delete set null,
  storage_path text not null unique,
  mime text not null,
  created_at timestamptz not null default now()
);
create index order_photos_order_idx on public.order_photos(order_id);

------------------------------------------------------------------------------
-- Pembayaran & invoice
------------------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  type text not null check (type in ('dp', 'settlement')),
  method text not null check (method in ('qris_static', 'gateway')),
  amount bigint not null check (amount > 0),
  due_at timestamptz not null,
  final_due_at timestamptz,
  proof_uploaded boolean not null default false,
  gateway_ref text,
  status text not null default 'pending' check (status in (
    'pending', 'awaiting_verification', 'paid', 'rejected', 'expired', 'refunded')),
  rejection_reason text,
  confirmed_by text,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);
create index payments_order_idx on public.payments(order_id);

-- Bukti bayar QRIS statis (file di bucket privat `payment-proofs`).
create table public.payment_proofs (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete cascade,
  storage_path text not null unique,
  mime text not null,
  created_at timestamptz not null default now()
);

-- Transaksi gateway (id = order_id Midtrans, mis. DGV-2612-0001-DP-1).
create table public.gateway_transactions (
  id text primary key,
  payment_id uuid not null references public.payments(id) on delete cascade,
  amount bigint not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger gateway_transactions_updated_at before update on public.gateway_transactions for each row execute function public.set_updated_at();

-- Notifikasi gateway yang sudah diproses (idempoten): `${order_id}:${transaction_status}`.
create table public.processed_notifications (
  key text primary key,
  processed_at timestamptz not null default now()
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  order_id uuid not null references public.orders(id) on delete cascade,
  payment_id uuid references public.payments(id) on delete set null,
  type text not null check (type in ('dp', 'settlement')),
  amount bigint not null,
  due_at timestamptz not null,
  status text not null default 'unpaid' check (status in ('unpaid', 'paid', 'void')),
  issued_at timestamptz not null default now(),
  paid_at timestamptz
);
create index invoices_order_idx on public.invoices(order_id);

-- Nomor berurutan, aman dari nomor ganda (sequence database).
-- Format pesanan & invoice dibentuk di aplikasi dari nilai ini (keputusan founder 2026-12-05).
create or replace function public.next_order_seq() returns bigint
language sql security definer set search_path = public as $$ select nextval('public.order_number_seq') $$;
create or replace function public.next_invoice_seq() returns bigint
language sql security definer set search_path = public as $$ select nextval('public.invoice_number_seq') $$;
revoke all on function public.next_order_seq() from public, anon, authenticated;
revoke all on function public.next_invoice_seq() from public, anon, authenticated;

------------------------------------------------------------------------------
-- Acara & tamu
------------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  order_id uuid unique references public.orders(id) on delete set null,
  name text not null,
  type text not null check (type in ('wedding', 'formal', 'other')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  timezone text not null default 'Asia/Jakarta' check (timezone in ('Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura')),
  venue_name text not null default '',
  venue_address text not null default '',
  map_url text not null default '',
  client_name text not null default '',
  client_contact text not null default '',
  status text not null default 'draft' check (status in ('draft', 'active', 'finished', 'archived')),
  settings jsonb not null default '{"defaultCompanions":0,"walkinPhotoRequired":false,"selfWalkinEnabled":true}'::jsonb,
  notice_opening text not null default 'neutral' check (notice_opening in ('neutral', 'islami', 'formal')),
  walkin_token text not null unique check (length(walkin_token) >= 16),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_vendor_starts_idx on public.events(vendor_id, starts_at);
create trigger events_updated_at before update on public.events for each row execute function public.set_updated_at();

alter table public.orders
  add constraint orders_event_fk foreign key (event_id) references public.events(id) on delete set null;

create table public.guest_categories (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  color text not null default 'neutral' check (color in ('navy', 'gold', 'success', 'info', 'warning', 'neutral')),
  unique (event_id, name)
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  category_id uuid references public.guest_categories(id) on delete set null,
  -- Kode acak (nanoid ≥10, tanpa karakter ambigu). Tidak memuat nama/HP.
  code text not null unique check (length(code) >= 10),
  name text not null,
  institution text,
  phone text,
  email text,
  max_companions int not null default 0 check (max_companions >= 0),
  source text not null default 'invited' check (source in ('invited', 'walkin')),
  consent_at timestamptz,
  -- Selfie walk-in di bucket privat `guest-photos`.
  photo_path text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index guests_event_idx on public.guests(event_id);
create index guests_event_phone_idx on public.guests(event_id, phone);
create trigger guests_updated_at before update on public.guests for each row execute function public.set_updated_at();

create table public.rsvps (
  guest_id uuid primary key references public.guests(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'attending', 'not_attending')),
  companions int not null default 0 check (companions >= 0),
  responded_at timestamptz,
  -- Pesan privat untuk penyelenggara (≤300), hanya klien & admin.
  message text check (message is null or char_length(message) <= 300)
);

create table public.usher_access (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  label text not null,
  token text not null unique check (length(token) >= 16),
  pin_hash text not null,
  valid_from timestamptz not null,
  valid_until timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (valid_until > valid_from)
);
create index usher_access_event_idx on public.usher_access(event_id);

create table public.client_access (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  token text not null unique check (length(token) >= 24),
  can_download boolean not null default false,
  hide_phone boolean not null default true,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index client_access_event_idx on public.client_access(event_id);

create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  usher_access_id uuid references public.usher_access(id) on delete set null,
  checked_in_at timestamptz not null,
  recorded_at timestamptz not null default now(),
  method text not null check (method in ('qr', 'manual_search', 'walkin_form')),
  companions_present int check (companions_present is null or companions_present >= 0),
  device_id text not null default '',
  was_offline boolean not null default false,
  status text not null default 'valid' check (status in ('valid', 'duplicate', 'cancelled')),
  cancelled_by text,
  cancelled_at timestamptz,
  -- ID buatan perangkat: sinkronisasi offline idempoten (PRD 9.4).
  client_ref text unique
);
-- Satu check-in sah per tamu.
create unique index checkins_one_valid_per_guest on public.checkins(guest_id) where status = 'valid';
create index checkins_event_time_idx on public.checkins(event_id, checked_in_at);

------------------------------------------------------------------------------
-- Undangan online
------------------------------------------------------------------------------
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references public.events(id) on delete cascade,
  slug text not null unique,
  template_id text not null check (template_id in (
    'elegant-classic', 'modern-minimalist', 'floral-rustic', 'formal-corporate', 'adat-nusantara')),
  content jsonb not null,
  rsvp_deadline timestamptz,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  updated_at timestamptz not null default now()
);
create trigger invitations_updated_at before update on public.invitations for each row execute function public.set_updated_at();

-- Satu file musik per acara (keputusan founder 2026-12-06); file di bucket privat `invitation-music`.
create table public.invitation_music (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references public.events(id) on delete cascade,
  title text not null check (char_length(title) <= 80),
  mime text not null,
  size int not null check (size > 0 and size <= 8 * 1024 * 1024),
  storage_path text not null unique,
  uploaded_by text not null,
  created_at timestamptz not null default now()
);

create table public.invitation_opens (
  guest_id uuid primary key references public.guests(id) on delete cascade,
  first_opened_at timestamptz not null default now(),
  last_opened_at timestamptz not null default now(),
  open_count int not null default 1
);

------------------------------------------------------------------------------
-- Antrian Kirim WhatsApp (semi-manual) & broadcast
------------------------------------------------------------------------------
create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  title text not null,
  body text not null,
  active boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
create trigger message_templates_updated_at before update on public.message_templates for each row execute function public.set_updated_at();

create table public.broadcasts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  channel text not null check (channel in ('whatsapp_api', 'whatsapp_manual', 'email')),
  provider_template_name text not null default '',
  message_body text not null default '',
  reminder_body text not null default '',
  message_text_locked_at timestamptz,
  rules jsonb not null,
  client_self_send boolean not null default false,
  client_pace jsonb not null,
  salutation_by_category jsonb not null default '{}'::jsonb,
  text_history jsonb not null default '[]'::jsonb,
  scheduled_at timestamptz,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'sending', 'done')),
  created_by text not null,
  created_at timestamptz not null default now()
);
-- Antrian manual: satu per acara.
create unique index broadcasts_one_manual_per_event on public.broadcasts(event_id) where channel = 'whatsapp_manual';

create table public.broadcast_recipients (
  id uuid primary key default gen_random_uuid(),
  broadcast_id uuid not null references public.broadcasts(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  merged_guest_ids uuid[] not null default '{}',
  status text not null default 'pending' check (status in (
    'pending', 'needs_fix', 'queued', 'sent', 'delivered', 'read', 'failed')),
  provider_message_id text,
  error text,
  sent_at timestamptz,
  fail_reason text check (fail_reason in ('not_on_whatsapp', 'wrong_number', 'not_sent', 'other')),
  sender text check (sender in ('team', 'client')),
  assigned_to text not null default 'team' check (assigned_to in ('team', 'client')),
  sent_by text,
  session_id uuid,
  batch_no int,
  attempt int not null default 0,
  kind text not null default 'invitation' check (kind in ('invitation', 'reminder')),
  phone_used text,
  salutation text,
  locked_by text,
  locked_until timestamptz,
  claimed_at timestamptz,
  correction_requested_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (broadcast_id, guest_id)
);
create index broadcast_recipients_status_idx on public.broadcast_recipients(broadcast_id, status);
create trigger broadcast_recipients_updated_at before update on public.broadcast_recipients for each row execute function public.set_updated_at();

create table public.send_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  broadcast_id uuid not null references public.broadcasts(id) on delete cascade,
  operator text not null,
  device_label text not null default '',
  status text not null default 'scheduled' check (status in ('scheduled', 'running', 'ended', 'overdue')),
  scheduled_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  sent_count int not null default 0,
  failed_count int not null default 0,
  pace jsonb not null,
  paused_reason text,
  logout_checklist jsonb
);
create index send_sessions_event_idx on public.send_sessions(event_id);
alter table public.broadcast_recipients
  add constraint broadcast_recipients_session_fk foreign key (session_id) references public.send_sessions(id) on delete set null;

create table public.send_logs (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.broadcast_recipients(id) on delete cascade,
  broadcast_id uuid not null references public.broadcasts(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  -- Nomor WhatsApp klien yang dipakai (batas harian per nomor klien).
  client_key text not null,
  status text not null check (status in ('sent', 'failed')),
  fail_reason text check (fail_reason in ('not_on_whatsapp', 'wrong_number', 'not_sent', 'other')),
  sender text not null check (sender in ('team', 'client')),
  actor text not null,
  session_id uuid references public.send_sessions(id) on delete set null,
  batch_no int not null default 0,
  attempt int not null default 1,
  kind text not null default 'invitation' check (kind in ('invitation', 'reminder')),
  phone_used text,
  at timestamptz not null default now()
);
create index send_logs_client_day_idx on public.send_logs(client_key, at);
create index send_logs_event_idx on public.send_logs(event_id);

create table public.daily_limit_unlocks (
  id uuid primary key default gen_random_uuid(),
  client_key text not null,
  date date not null,
  reason text not null,
  by text not null,
  at timestamptz not null default now(),
  unique (client_key, date)
);

------------------------------------------------------------------------------
-- Audit
------------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  actor text not null,
  action text not null,
  summary text not null,
  created_at timestamptz not null default now()
);
create index audit_logs_event_idx on public.audit_logs(event_id, created_at desc);
create index audit_logs_order_idx on public.audit_logs(order_id, created_at desc);
