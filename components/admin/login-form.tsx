"use client";

import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";

/**
 * Tampilan login (PRD A1). DEMO: belum ada autentikasi — tombol langsung membuka dashboard.
 * Saat Supabase Auth dipasang, pesan galat harus umum ("Email atau kata sandi salah").
 */
export function LoginForm() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-6 flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        setBusy(true);
        router.push("/admin");
      }}
    >
      <Banner tone="warning" title="Mode DEMO">
        Login belum tersambung. Isian apa pun langsung membuka dashboard.
      </Banner>
      <Field label="Email">
        <Input type="email" name="email" autoComplete="username" inputMode="email" placeholder="admin@contoh.id" />
      </Field>
      <Field label="Kata sandi">
        <Input
          type={show ? "text" : "password"}
          name="password"
          autoComplete="current-password"
          trailing={
            <button type="button" onClick={() => setShow((s) => !s)} className="focus-ring -mr-2 flex size-11 items-center justify-center rounded-button text-fg-muted hover:text-fg" aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
              {show ? <EyeOff /> : <Eye />}
            </button>
          }
        />
      </Field>
      <Button type="submit" fullWidth size="lg" loading={busy} loadingText="Masuk…">
        Masuk
      </Button>
      <p className="text-center text-body-sm text-fg-muted">Lupa kata sandi? Tersedia setelah login tersambung.</p>
    </form>
  );
}
