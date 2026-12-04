"use client";

import { useState } from "react";
import { PasswordInput } from "@/components/client/auth-forms";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { changePassword, updateProfile } from "@/lib/actions/client";
import { PASSWORD_MIN } from "@/lib/domain/password-rules";

export function ProfileForm({ initial }: { initial: { name: string; email: string; phone: string; institution: string } }) {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        setBusy(true);
        const r = await updateProfile({ name: f.name, phone: f.phone, institution: f.institution ?? "" });
        setBusy(false);
        setErrors(r.ok ? {} : r.fieldErrors ?? {});
        if (r.ok) notify.success(r.message);
        else notify.error(r.message);
      }}
    >
      <Field label="Nama lengkap" required error={errors.name}>
        <Input name="name" defaultValue={initial.name} autoComplete="name" maxLength={120} />
      </Field>
      <Field label="Email" helper="Email dipakai untuk masuk dan tidak bisa diubah sendiri. Hubungi admin bila perlu.">
        <Input value={initial.email} readOnly disabled />
      </Field>
      <Field label="Nomor WhatsApp" required error={errors.phone}>
        <Input name="phone" type="tel" inputMode="tel" defaultValue={initial.phone} autoComplete="tel" />
      </Field>
      <Field label="Instansi" hint="Opsional" error={errors.institution}>
        <Input name="institution" defaultValue={initial.institution} autoComplete="organization" maxLength={120} />
      </Field>
      <Button type="submit" className="w-fit" loading={busy} loadingText="Menyimpan…">
        Simpan Profil
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
        setBusy(true);
        const r = await changePassword({ current: f.current, password: f.password, confirm: f.confirm });
        setBusy(false);
        setErrors(r.ok ? {} : r.fieldErrors ?? {});
        if (r.ok) {
          notify.success(r.message, { description: "Sesi di perangkat lain otomatis berakhir." });
          form.reset();
        } else notify.error(r.message);
      }}
    >
      <Field label="Kata sandi saat ini" required error={errors.current}>
        <PasswordInput name="current" autoComplete="current-password" />
      </Field>
      <Field label="Kata sandi baru" required error={errors.password} helper={`Minimal ${PASSWORD_MIN} karakter, berisi huruf dan angka.`}>
        <PasswordInput name="password" autoComplete="new-password" />
      </Field>
      <Field label="Ulangi kata sandi baru" required error={errors.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" />
      </Field>
      <Button type="submit" variant="secondary" className="w-fit" loading={busy} loadingText="Menyimpan…">
        Ganti Kata Sandi
      </Button>
    </form>
  );
}
