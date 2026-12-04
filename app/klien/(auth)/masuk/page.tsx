import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/client/auth-forms";
import { DEMO_CLIENT_PASSWORD } from "@/config/demo";
import { getClientSession, safeNext } from "@/lib/client-session";

export const metadata: Metadata = { title: "Masuk Klien" };

export default async function ClientLoginPage({ searchParams }: PageProps<"/klien/masuk">) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.lanjut === "string" ? sp.lanjut : null);
  if (await getClientSession()) redirect(next);
  // Seluruh data masih DEMO (memori server); petunjuk akun contoh dihapus saat Supabase Auth dipasang.
  const demo = { email: "klien2@contoh.id", password: DEMO_CLIENT_PASSWORD };
  return (
    <>
      <h1 className="text-h2 text-fg">Selamat datang kembali.</h1>
      <p className="mb-6 mt-1 text-body-sm text-fg-muted">Masuk untuk memantau pesanan, pembayaran, dan kehadiran tamu acara Anda.</p>
      <LoginForm next={next} demo={demo} />
    </>
  );
}
