"use client";

import { Eye, EyeOff } from "lucide-react";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { signInAdmin, type AdminSignInState } from "@/lib/actions/admin-auth";

/**
 * Login admin (PRD A1) lewat Supabase Auth. Pesan galat sengaja umum.
 * Mode DEMO (Supabase belum dikonfigurasi): tombol langsung membuka dashboard.
 */
export function LoginForm({ demo, next, notice }: { demo: boolean; next: string; notice: string | null }) {
  const [show, setShow] = useState(false);
  const [state, action, pending] = useActionState<AdminSignInState, FormData>(signInAdmin, { error: null, email: "" });

  return (
    <form action={action} className="mt-6 flex flex-col gap-5" noValidate>
      <input type="hidden" name="lanjut" value={next} />
      {demo ? (
        <Banner tone="warning" title="Mode DEMO">
          Supabase belum dikonfigurasi. Isian apa pun langsung membuka dashboard.
        </Banner>
      ) : null}
      {state.error ? (
        <Banner tone="danger">
          {state.error}
        </Banner>
      ) : notice ? (
        <Banner tone="info">{notice}</Banner>
      ) : null}
      <Field label="Email" required={!demo}>
        <Input
          type="email"
          name="email"
          autoComplete="username"
          inputMode="email"
          placeholder="admin@contoh.id"
          defaultValue={state.email}
          required={!demo}
        />
      </Field>
      <Field label="Kata sandi" required={!demo}>
        <Input
          type={show ? "text" : "password"}
          name="password"
          autoComplete="current-password"
          required={!demo}
          trailing={
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="focus-ring -mr-2 flex size-11 items-center justify-center rounded-button text-fg-muted hover:text-fg"
              aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          }
        />
      </Field>
      <Button type="submit" fullWidth size="lg" loading={pending} loadingText="Masuk…">
        Masuk
      </Button>
      <p className="text-center text-body-sm text-fg-muted">Lupa kata sandi? Hubungi pemilik akun Digivit untuk mengatur ulang.</p>
    </form>
  );
}
