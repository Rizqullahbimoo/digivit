import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { LoginForm } from "@/components/admin/login-form";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Masuk Admin", robots: { index: false, follow: false } };

const NOTICE: Record<string, string> = {
  akses: "Sesi berakhir atau akun ini tidak punya akses admin. Silakan masuk kembali.",
};

export default function AdminLoginPage({ searchParams }: PageProps<"/admin/masuk">) {
  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <Logo className="mx-auto h-9" title="Digivit" />
        <div className="rounded-card-lg border border-border bg-surface p-6 shadow-card sm:p-8">
          <h1 className="text-h3 text-fg">Masuk Admin</h1>
          <p className="mt-1 text-body-sm text-fg-muted">Panel operasional Digivit.</p>
          <Suspense fallback={<LoginForm demo={!isSupabaseConfigured()} next="/admin" notice={null} />}>
            <LoginFormWithParams searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function LoginFormWithParams({ searchParams }: { searchParams: PageProps<"/admin/masuk">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const galat = one(sp.galat);
  return <LoginForm demo={!isSupabaseConfigured()} next={one(sp.lanjut) || "/admin"} notice={NOTICE[galat] ?? null} />;
}
