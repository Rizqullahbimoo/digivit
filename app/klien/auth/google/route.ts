import { NextResponse, type NextRequest } from "next/server";
import { completeGoogleSignIn } from "@/lib/client-auth";
import { safeNext } from "@/lib/client-session";
import { clientAuthUsesSupabase } from "@/lib/supabase/client-cookie";

/**
 * Kembali dari halaman masuk Google (Supabase Auth, PKCE). Kode ditukar menjadi sesi cookie
 * klien; klien baru atau tanpa No. HP diarahkan ke profil untuk melengkapinya.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const next = safeNext(url.searchParams.get("lanjut"));
  const fail = (pesan: string) => {
    const to = new URL("/klien/masuk", url.origin);
    to.searchParams.set("galat", pesan);
    if (next !== "/klien") to.searchParams.set("lanjut", next);
    return NextResponse.redirect(to);
  };

  const code = url.searchParams.get("code");
  if (!clientAuthUsesSupabase() || !code) return fail("Masuk dengan Google dibatalkan atau gagal. Coba lagi.");
  const r = await completeGoogleSignIn(code);
  if (!r.ok) return fail(r.reason);
  if (r.data?.needsPhone) return NextResponse.redirect(new URL("/klien/profil?lengkapi=1", url.origin));
  return NextResponse.redirect(new URL(next, url.origin));
}
