-- Digivit — bucket penyimpanan PRIVAT (Tahap 6).
-- Tidak ada kebijakan storage.objects untuk anon/authenticated: semua file hanya diakses
-- server (service role) yang memeriksa hak akses lalu membuat signed URL berumur pendek
-- atau mengalirkan file. Jangan pernah membuat bucket ini publik.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('guest-photos',     'guest-photos',     false, 2 * 1024 * 1024, array['image/jpeg', 'image/webp', 'image/png']),
  ('payment-proofs',   'payment-proofs',   false, 5 * 1024 * 1024, array['image/jpeg', 'image/webp', 'image/png']),
  ('order-photos',     'order-photos',     false, 5 * 1024 * 1024, array['image/jpeg', 'image/webp', 'image/png']),
  ('invitation-music', 'invitation-music', false, 8 * 1024 * 1024, array['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg'])
on conflict (id) do update set public = false;
