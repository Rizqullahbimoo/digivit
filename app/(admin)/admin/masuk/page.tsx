import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Masuk Admin", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <Logo className="mx-auto h-9" title="Digivit" />
        <div className="rounded-card-lg border border-border bg-surface p-6 shadow-card sm:p-8">
          <h1 className="text-h3 text-fg">Masuk Admin</h1>
          <p className="mt-1 text-body-sm text-fg-muted">Panel operasional Digivit.</p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
