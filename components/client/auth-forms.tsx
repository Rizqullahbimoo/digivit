"use client";

import { Eye, EyeOff, MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { clientLogin, clientRegister, requestPasswordReset, resetPassword } from "@/lib/actions/client";
import { PASSWORD_MIN } from "@/lib/domain/password-rules";

export function PasswordInput(props: ComponentProps<"input">) {
  const [show, setShow] = useState(false);
  return (
    <Input
      {...props}
      type={show ? "text" : "password"}
      trailing={
        <button type="button" onClick={() => setShow((s) => !s)} className="focus-ring -mr-2 flex size-11 items-center justify-center rounded-button text-fg-muted hover:text-fg" aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
          {show ? <EyeOff /> : <Eye />}
        </button>
      }
    />
  );
}

const PASSWORD_HELP = `Minimal ${PASSWORD_MIN} karakter, berisi huruf dan angka.`;

export function LoginForm({ next, demo }: { next: string; demo: { email: string; password: string } | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError(null);
        const r = await clientLogin({ email: String(f.get("email")), password: String(f.get("password")), next });
        if (!r.ok) {
          setError(r.message);
          setBusy(false);
          return;
        }
        router.replace(r.data!.redirectTo);
        router.refresh();
      }}
    >
      {demo ? (
        <Banner tone="info" title="Akun contoh (DEMO)">
          Email <strong>{demo.email}</strong>, kata sandi <strong>{demo.password}</strong>.
        </Banner>
      ) : null}
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <Field label="Email" required>
        <Input type="email" name="email" autoComplete="username" inputMode="email" placeholder="nama@contoh.id" required />
      </Field>
      <Field label="Kata sandi" required hint={<Link href="/klien/lupa-sandi" className="focus-ring rounded font-semibold text-navy-900 underline underline-offset-2">Lupa kata sandi?</Link>}>
        <PasswordInput name="password" autoComplete="current-password" required />
      </Field>
      <Button type="submit" fullWidth size="lg" loading={busy} loadingText="Masuk…">
        Masuk
      </Button>
      <p className="text-center text-body-sm text-fg-muted">
        Belum punya akun?{" "}
        <Link href={`/klien/daftar${next !== "/klien" ? `?lanjut=${encodeURIComponent(next)}` : ""}`} className="focus-ring rounded font-semibold text-navy-900 underline underline-offset-2">
          Daftar sekarang
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        setBusy(true);
        setError(null);
        const r = await clientRegister({ name: f.name, email: f.email, phone: f.phone, institution: f.institution ?? "", password: f.password, confirm: f.confirm, next });
        if (!r.ok) {
          setErrors(r.fieldErrors ?? {});
          setError(r.message);
          setBusy(false);
          return;
        }
        notify.success(r.message);
        router.replace(r.data!.redirectTo);
        router.refresh();
      }}
    >
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <Field label="Nama lengkap" required error={errors.name}>
        <Input name="name" autoComplete="name" maxLength={120} />
      </Field>
      <Field label="Email" required error={errors.email}>
        <Input type="email" name="email" autoComplete="email" inputMode="email" placeholder="nama@contoh.id" />
      </Field>
      <Field label="Nomor WhatsApp" required error={errors.phone} helper="Untuk konfirmasi pesanan dan pengingat pembayaran.">
        <Input type="tel" name="phone" autoComplete="tel" inputMode="tel" placeholder="0812-3456-7890" />
      </Field>
      <Field label="Instansi" hint="Opsional" error={errors.institution}>
        <Input name="institution" autoComplete="organization" maxLength={120} />
      </Field>
      <Field label="Kata sandi" required error={errors.password} helper={PASSWORD_HELP}>
        <PasswordInput name="password" autoComplete="new-password" />
      </Field>
      <Field label="Ulangi kata sandi" required error={errors.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" />
      </Field>
      <Button type="submit" fullWidth size="lg" loading={busy} loadingText="Membuat akun…">
        Buat Akun
      </Button>
      <p className="text-center text-body-sm text-fg-muted">
        Sudah punya akun?{" "}
        <Link href="/klien/masuk" className="focus-ring rounded font-semibold text-navy-900 underline underline-offset-2">
          Masuk
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [sent, setSent] = useState<{ message: string; demoLink: string | null } | null>(null);
  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <Banner tone="success" icon={<MailCheck />} title="Permintaan diterima">
          {sent.message}
        </Banner>
        {sent.demoLink ? (
          <Banner tone="warning" title="DEMO: email belum tersambung">
            Gunakan link ini untuk melanjutkan:{" "}
            <Link href={sent.demoLink} className="focus-ring break-all rounded font-semibold underline underline-offset-2">
              Atur kata sandi baru
            </Link>
          </Banner>
        ) : null}
        <Button asChild variant="secondary" fullWidth>
          <Link href="/klien/masuk">Kembali ke halaman masuk</Link>
        </Button>
      </div>
    );
  }
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const r = await requestPasswordReset(String(new FormData(e.currentTarget).get("email")));
        setBusy(false);
        if (!r.ok) return setError(r.fieldErrors?.email ?? r.message);
        setSent({ message: r.message, demoLink: r.data?.demoLink ?? null });
      }}
    >
      <Field label="Email akun" required error={error}>
        <Input type="email" name="email" autoComplete="email" inputMode="email" placeholder="nama@contoh.id" />
      </Field>
      <Button type="submit" fullWidth size="lg" loading={busy} loadingText="Mengirim…">
        Kirim Link Atur Ulang
      </Button>
      <Link href="/klien/masuk" className="focus-ring mx-auto flex min-h-11 items-center rounded px-2 text-body-sm font-semibold text-navy-900 underline underline-offset-2">
        Kembali ke halaman masuk
      </Link>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        const r = await resetPassword({ token, password: String(f.get("password")), confirm: String(f.get("confirm")) });
        if (!r.ok) {
          setErrors(r.fieldErrors ?? {});
          setError(r.fieldErrors ? null : r.message);
          setBusy(false);
          return;
        }
        notify.success(r.message);
        router.replace("/klien");
        router.refresh();
      }}
    >
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <Field label="Kata sandi baru" required error={errors.password} helper={PASSWORD_HELP}>
        <PasswordInput name="password" autoComplete="new-password" />
      </Field>
      <Field label="Ulangi kata sandi baru" required error={errors.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" />
      </Field>
      <Button type="submit" fullWidth size="lg" loading={busy} loadingText="Menyimpan…">
        Simpan Kata Sandi
      </Button>
    </form>
  );
}
