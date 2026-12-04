import type { Metadata } from "next";
import { ForgotForm } from "@/components/client/auth-forms";

export const metadata: Metadata = { title: "Lupa Kata Sandi" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-h2 text-fg">Lupa kata sandi?</h1>
      <p className="mb-6 mt-1 text-body-sm text-fg-muted">Masukkan email akun Anda. Kami kirimkan link untuk membuat kata sandi baru.</p>
      <ForgotForm />
    </>
  );
}
