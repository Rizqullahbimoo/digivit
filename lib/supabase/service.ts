import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

/**
 * Klien SERVICE ROLE: melewati RLS. Hanya untuk kode server (route handler, server action,
 * Server Component) SETELAH akses diperiksa sendiri: token/PIN usher, kode tamu, sesi klien,
 * tanda tangan webhook. Jangan dipakai untuk aksi admin (pakai sesi admin agar RLS berlaku),
 * dan jangan pernah diimpor dari komponen klien ("server-only" mencegahnya).
 */
export function createSupabaseServiceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY belum diisi di environment server.");
  return createClient(supabaseUrl(), key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
