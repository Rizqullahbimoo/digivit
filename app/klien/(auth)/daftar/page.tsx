import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/client/auth-forms";
import { GoogleSignIn } from "@/components/client/google-sign-in";
import { googleSignInEnabled } from "@/lib/client-auth";
import { clientAuthUsesSupabase } from "@/lib/supabase/client-cookie";
import { getClientSession, safeNext } from "@/lib/client-session";

export const metadata: Metadata = { title: "Daftar Akun Klien" };

export default async function ClientRegisterPage({ searchParams }: PageProps<"/klien/daftar">) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.lanjut === "string" ? sp.lanjut : null);
  if (await getClientSession()) redirect(next);
  return (
    <>
      <h1 className="text-h2 text-fg">Buat akun Digivit</h1>
      <p className="mb-6 mt-1 text-body-sm text-fg-muted">Satu akun untuk memesan undangan, membayar, dan memantau acara Anda.</p>
      {clientAuthUsesSupabase() && googleSignInEnabled() ? <GoogleSignIn next={next} label="Daftar dengan Google" /> : null}
      <RegisterForm next={next} />
    </>
  );
}
