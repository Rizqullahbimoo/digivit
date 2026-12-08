import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { clientAuthCookieOptions } from "./client-cookie";
import { supabasePublicKey, supabaseUrl } from "./env";
import { createSupabaseServiceClient } from "./service";

/**
 * Operasi Supabase Auth untuk akun klien. Dibungkus sebagai "port" agar alur akun
 * (lib/client-auth.ts) bisa dites tanpa server Supabase.
 */
export interface ClientAuthPort {
  /** Id pengguna dari sesi cookie klien (token diverifikasi), atau null. */
  currentUserId(): Promise<string | null>;
  /** Masuk dan tulis cookie sesi; id pengguna atau null. "limited" = dibatasi Supabase. */
  signIn(email: string, password: string): Promise<string | null | "limited">;
  /** Keluar. "others" = akhiri sesi di perangkat lain saja. */
  signOut(scope: "local" | "others"): Promise<void>;
  /** Cek kata sandi tanpa menyentuh cookie sesi. */
  passwordMatches(email: string, password: string): Promise<boolean>;
  /** Buat pengguna (email langsung terkonfirmasi). "exists" = email sudah dipakai akun lain. */
  createUser(email: string, password: string | null): Promise<{ id: string } | "exists">;
  deleteUser(id: string): Promise<void>;
  /** Token (hash) link pemulihan untuk email ini, dibuat server; null bila tidak ada akun. */
  recoveryTokenHash(email: string): Promise<string | null>;
  /** Pakai token pemulihan (sekali pakai) → sesi cookie; id pengguna atau null. */
  verifyRecovery(tokenHash: string): Promise<string | null>;
  /** Ganti kata sandi pengguna sesi saat ini. */
  updatePassword(password: string): Promise<boolean>;
  /** URL halaman masuk Google (PKCE: penanda disimpan di cookie klien). */
  googleSignInUrl(redirectTo: string): Promise<string | null>;
  /** Tukar kode balik Google → sesi cookie; data pengguna atau null. */
  exchangeCode(code: string): Promise<{ id: string; email: string; name: string } | null>;
}

/** Klien Supabase dengan sesi cookie KLIEN (bukan cookie admin). Buat baru per request. */
export async function createClientAuthServerClient() {
  const cookieStore = await cookies();
  return createServerClient(supabaseUrl(), supabasePublicKey(), {
    cookieOptions: clientAuthCookieOptions(),
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Server Component: cookie tak bisa ditulis; proxy.ts menyegarkan sesi di setiap request.
        }
      },
    },
  });
}

const isExists = (e: { code?: string; status?: number; message?: string }) =>
  e.code === "email_exists" || e.code === "user_already_exists" || e.status === 422 || /already/i.test(e.message ?? "");

export const supabaseClientAuthPort: ClientAuthPort = {
  async currentUserId() {
    const { data } = await (await createClientAuthServerClient()).auth.getClaims();
    return typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  },
  async signIn(email, password) {
    const { data, error } = await (await createClientAuthServerClient()).auth.signInWithPassword({ email, password });
    if (error?.status === 429) return "limited";
    return error || !data.user ? null : data.user.id;
  },
  async signOut(scope) {
    await (await createClientAuthServerClient()).auth.signOut({ scope });
  },
  async passwordMatches(email, password) {
    // Klien terpisah tanpa penyimpanan sesi: tidak mengubah cookie, sesi uji langsung dicabut.
    const probe = createClient(supabaseUrl(), supabasePublicKey(), { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    const { data, error } = await probe.auth.signInWithPassword({ email, password });
    if (error || !data.session) return false;
    await probe.auth.signOut({ scope: "local" });
    return true;
  },
  async createUser(email, password) {
    const { data, error } = await createSupabaseServiceClient().auth.admin.createUser({ email, email_confirm: true, ...(password ? { password } : {}) });
    if (error) {
      if (isExists(error)) return "exists";
      throw new Error(`Akun tidak bisa dibuat: ${error.message}`);
    }
    return { id: data.user.id };
  },
  async deleteUser(id) {
    await createSupabaseServiceClient().auth.admin.deleteUser(id);
  },
  async recoveryTokenHash(email) {
    const { data, error } = await createSupabaseServiceClient().auth.admin.generateLink({ type: "recovery", email });
    return error ? null : (data.properties?.hashed_token ?? null);
  },
  async verifyRecovery(tokenHash) {
    const { data, error } = await (await createClientAuthServerClient()).auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
    return error || !data.user ? null : data.user.id;
  },
  async updatePassword(password) {
    const { error } = await (await createClientAuthServerClient()).auth.updateUser({ password });
    return !error;
  },
  async googleSignInUrl(redirectTo) {
    const { data, error } = await (await createClientAuthServerClient()).auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, queryParams: { prompt: "select_account" } },
    });
    return error ? null : data.url;
  },
  async exchangeCode(code) {
    const { data, error } = await (await createClientAuthServerClient()).auth.exchangeCodeForSession(code);
    const u = data?.user;
    if (error || !u?.email) return null;
    const meta = u.user_metadata ?? {};
    const name = String(meta.full_name ?? meta.name ?? u.email.split("@")[0]).slice(0, 120);
    return { id: u.id, email: u.email.toLowerCase(), name };
  },
};
