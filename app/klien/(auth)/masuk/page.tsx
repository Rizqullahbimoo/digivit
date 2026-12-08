import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/client/auth-forms";
import { GoogleSignIn } from "@/components/client/google-sign-in";
import { Banner } from "@/components/ui/state";
import { googleSignInEnabled } from "@/lib/client-auth";
import { clientAuthUsesSupabase } from "@/lib/supabase/client-cookie";
import { DEMO_CLIENT_PASSWORD } from "@/config/demo";
import { getClientSession, safeNext } from "@/lib/client-session";

export const metadata: Metadata = { title: "Masuk Klien" };

export default async function ClientLoginPage({ searchParams }: PageProps<"/klien/masuk">) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.lanjut === "string" ? sp.lanjut : null);
  if (await getClientSession()) redirect(next);
  const supabase = clientAuthUsesSupabase();
  // Petunjuk akun contoh hanya di mode DEMO (data di memori server).
  const demo = supabase ? null : { email: "klien2@contoh.id", password: DEMO_CLIENT_PASSWORD };
  const error = typeof sp.galat === "string" ? sp.galat.slice(0, 200) : null;
  return (
    <>
      <h1 className="text-h2 text-fg">Selamat datang kembali.</h1>
      <p className="mb-6 mt-1 text-body-sm text-fg-muted">Masuk untuk memantau pesanan, pembayaran, dan kehadiran tamu acara Anda.</p>
      {error ? (
        <div className="mb-5">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      {supabase && googleSignInEnabled() ? <GoogleSignIn next={next} /> : null}
      <LoginForm next={next} demo={demo} />
    </>
  );
}
