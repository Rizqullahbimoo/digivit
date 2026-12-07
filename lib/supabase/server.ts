import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabasePublicKey, supabaseUrl } from "./env";

/**
 * Klien Supabase untuk Server Component, server action, dan route handler.
 * Memakai sesi pengguna dari cookie, sehingga RLS berlaku (bukan service role).
 * Buat baru di setiap request; jangan disimpan di variabel global.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(supabaseUrl(), supabasePublicKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Dipanggil dari Server Component (cookie tidak bisa ditulis). Aman diabaikan:
          // proxy.ts menyegarkan sesi di setiap request.
        }
      },
    },
  });
}
