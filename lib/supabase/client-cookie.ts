/**
 * Cookie sesi Supabase Auth untuk PORTAL KLIEN. Sengaja terpisah dari cookie admin (nama lain,
 * path /klien): sesi klien tidak terkirim ke /admin dan sebaliknya, sehingga satu browser bisa
 * memegang keduanya tanpa saling menimpa. Dipakai oleh proxy.ts dan lib/supabase/client-auth.ts.
 */
export const CLIENT_AUTH_COOKIE_NAME = "sb-dgv-klien";

export function clientAuthCookieOptions() {
  return {
    name: CLIENT_AUTH_COOKIE_NAME,
    path: "/klien",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && !(process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("http://"),
  };
}

/** Login klien lewat Supabase Auth mengikuti saklar data (baris klien ada di Supabase). */
export function clientAuthUsesSupabase() {
  return process.env.DATA_STORE === "supabase";
}
