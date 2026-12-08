"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { googleSignInFormAction } from "@/lib/actions/client";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="secondary" fullWidth size="lg" loading={pending} loadingText="Membuka Google…">
      {/* Logo resmi Google (file statis, warna merek Google). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/google-g.svg" alt="" width={20} height={20} className="size-5" />
      {label}
    </Button>
  );
}

/** Tombol masuk/daftar dengan Google (Supabase Auth). Tampil hanya bila penyedia Google aktif. */
export function GoogleSignIn({ next, label = "Masuk dengan Google" }: { next: string; label?: string }) {
  return (
    <div className="flex flex-col gap-5">
      <form action={googleSignInFormAction}>
        <input type="hidden" name="lanjut" value={next} />
        <Submit label={label} />
      </form>
      <div className="flex items-center gap-3 text-caption text-fg-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        atau dengan email
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
