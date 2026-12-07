/**
 * Konfigurasi Supabase dari environment.
 * Bila URL/kunci publik kosong, aplikasi berjalan dalam mode DEMO (tanpa login sungguhan),
 * sehingga tim yang belum punya `.env.local` tetap bisa menjalankan aplikasi dan tes.
 */
export function supabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
}

/** Kunci publik (publishable `sb_publishable_…` atau anon lama). Aman dikirim ke browser; dibatasi RLS. */
export function supabasePublicKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
}

export function isSupabaseConfigured() {
  return Boolean(supabaseUrl() && supabasePublicKey());
}
