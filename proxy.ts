import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { clientAuthCookieOptions, clientAuthUsesSupabase } from "@/lib/supabase/client-cookie";
import { isSupabaseConfigured, supabasePublicKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * Proxy (pengganti middleware di Next 16).
 * Portal klien (/klien, saat DATA_STORE=supabase): hanya menyegarkan sesi Supabase klien
 * (cookie terpisah dari admin); halaman sendiri yang mengalihkan lewat requireClient().
 * Area admin:
 * 1. menyegarkan sesi Supabase Auth di setiap request (token di cookie),
 * 2. mengalihkan pengunjung tanpa sesi ke /admin/masuk (API admin: 401).
 * Keanggotaan admin (baris admin_users) diperiksa di server lewat requireAdmin(),
 * bukan di sini. Mode DEMO (Supabase belum dikonfigurasi): diteruskan tanpa pemeriksaan.
 */
export async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.next({ request });
  const isClientArea = request.nextUrl.pathname.startsWith("/klien");
  if (isClientArea && !clientAuthUsesSupabase()) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl(), supabasePublicKey(), {
    ...(isClientArea ? { cookieOptions: clientAuthCookieOptions() } : {}),
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        // Header anti-cache dari Supabase: respons bersesi tidak boleh di-cache CDN.
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  // Jangan menaruh kode di antara pembuatan klien dan getClaims(): getClaims memverifikasi token
  // dan menyegarkannya bila perlu.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  if (isClientArea) return response;

  const { pathname, search } = request.nextUrl;
  const isLoginPage = pathname === "/admin/masuk";
  if (signedIn || isLoginPage) return response;

  if (pathname.startsWith("/api/")) {
    return withSessionCookies(NextResponse.json({ error: "Sesi berakhir. Silakan masuk kembali." }, { status: 401 }), response);
  }
  const url = request.nextUrl.clone();
  url.pathname = "/admin/masuk";
  url.search = "";
  url.searchParams.set("lanjut", pathname + search);
  return withSessionCookies(NextResponse.redirect(url), response);
}

/** Respons pengganti harus membawa cookie & header sesi yang sudah ditulis Supabase. */
function withSessionCookies(target: NextResponse, source: NextResponse) {
  for (const c of source.cookies.getAll()) target.cookies.set(c);
  for (const key of ["cache-control", "expires", "pragma"]) {
    const v = source.headers.get(key);
    if (v) target.headers.set(key, v);
  }
  return target;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/klien/:path*"],
};
