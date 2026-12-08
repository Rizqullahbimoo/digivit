import "server-only";
import { cache } from "react";
import { asService } from "@/lib/db";
import * as cp from "@/lib/data/client-portal";
import { readAs, serviceUnit, SERVICE_READER } from "@/lib/data/unit";
import { db } from "@/lib/data/mock-db";
import { emailService, passwordResetEmail } from "@/lib/email";
import { APP_URL } from "@/lib/links";
import { supabaseClientAuthPort, type ClientAuthPort } from "@/lib/supabase/client-auth";

/**
 * Akun portal klien di Supabase Auth (saat DATA_STORE=supabase; mode DEMO tetap memakai
 * cookie HMAC di lib/client-session.ts). Kata sandi hanya disimpan Supabase Auth; baris
 * `clients` menyimpan `auth_user_id`. Akun admin tidak pernah ditautkan ke baris klien.
 *
 * Keputusan founder 2026-12-08: masuk dengan email + kata sandi ATAU Google; link atur ulang
 * kata sandi dikirim ke email (Resend), tidak pernah ditampilkan di layar.
 */

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; reason: string; fieldErrors?: Record<string, string> };

let port: ClientAuthPort = supabaseClientAuthPort;
/** Hanya untuk tes. */
export function setClientAuthPortForTests(p: ClientAuthPort | null) {
  port = p ?? supabaseClientAuthPort;
}

/** Masa berlaku link pemulihan Supabase (bawaan "Email OTP expiration" = 1 jam). */
export const SUPABASE_RESET_VALID_FOR = "1 jam";

const EMAIL_TAKEN = { ok: false as const, reason: "Email ini sudah terdaftar. Silakan masuk atau atur ulang kata sandi.", fieldErrors: { email: "Email sudah terdaftar." } };

const clientOf = (authUserId: string) => readAs(SERVICE_READER, () => cp.findClientByAuthUser(authUserId));

/** Klien yang sedang masuk (sesi Supabase terverifikasi + baris klien tertaut), atau null. */
export const currentSupabaseClient = cache(async () => {
  const userId = await port.currentUserId();
  if (!userId) return null;
  const c = await clientOf(userId);
  return c ? { id: c.id, name: c.name, email: c.email } : null;
});

export async function signInClient(email: string, password: string): Promise<"ok" | "invalid" | "limited"> {
  const userId = await port.signIn(email, password);
  if (userId === "limited") return "limited";
  if (!userId) return "invalid";
  // Akun Auth tanpa baris klien (mis. akun admin) tidak boleh masuk portal klien.
  if (!(await clientOf(userId))) {
    await port.signOut("local");
    return "invalid";
  }
  return "ok";
}

export async function registerClientAccount(input: { name: string; email: string; phone: string; institution: string; password: string }): Promise<Result<{ clientId: string }>> {
  const email = input.email.trim().toLowerCase();
  if (await readAs(SERVICE_READER, () => cp.findClientByEmail(email))) return EMAIL_TAKEN;
  const user = await port.createUser(email, input.password);
  if (user === "exists") return EMAIL_TAKEN;
  let r: Awaited<ReturnType<typeof serviceUnit<ReturnType<typeof cp.registerClient>>>>;
  try {
    r = await serviceUnit(() => cp.registerClient({ name: input.name, email, phone: input.phone, institution: input.institution, authUserId: user.id }));
  } catch (e) {
    await port.deleteUser(user.id);
    throw e;
  }
  if (!r.ok) {
    await port.deleteUser(user.id);
    return r;
  }
  await port.signIn(email, input.password);
  return r;
}

export function signOutClient() {
  return port.signOut("local");
}

/**
 * Kirim link atur ulang ke email klien (jawaban ke browser selalu sama). Klien buatan admin
 * yang belum punya akun dibuatkan akun Auth BARU; email yang sudah dipakai akun lain (mis.
 * admin) tidak pernah ditautkan.
 */
export async function requestClientPasswordReset(email: string): Promise<void> {
  const client = await readAs(SERVICE_READER, () => cp.findClientByEmail(email));
  if (!client) return;
  if (!client.authUserId) {
    const user = await port.createUser(client.email, null);
    if (user === "exists") return;
    const linked = await serviceUnit(() => cp.linkClientAuthUser(client.id, user.id));
    if (!linked.ok) {
      await port.deleteUser(user.id);
      return;
    }
  }
  const token = await port.recoveryTokenHash(client.email);
  if (!token) return;
  const brand = await readAs(SERVICE_READER, () => db().settings.vendorName);
  await emailService().send(
    passwordResetEmail({ to: client.email, name: client.name, link: `${APP_URL}/klien/atur-sandi/${token}`, validFor: SUPABASE_RESET_VALID_FOR, brand }),
  );
}

export async function resetClientPassword(tokenHash: string, password: string): Promise<Result> {
  const invalid = { ok: false as const, reason: "Link atur ulang tidak berlaku atau sudah kedaluwarsa. Minta link baru." };
  const userId = await port.verifyRecovery(tokenHash);
  if (!userId) return invalid;
  const client = await clientOf(userId);
  if (!client) {
    await port.signOut("local");
    return invalid;
  }
  if (!(await port.updatePassword(password))) return { ok: false, reason: "Kata sandi belum tersimpan. Coba lagi." };
  await port.signOut("others"); // sesi di perangkat lain berakhir
  await serviceUnit(() => cp.recordPasswordEvent(client.id, "reset"));
  return { ok: true };
}

export async function changeClientPassword(client: { id: string; email: string }, current: string, next: string): Promise<Result> {
  if (!(await port.passwordMatches(client.email, current))) {
    return { ok: false, reason: "Kata sandi saat ini salah.", fieldErrors: { current: "Kata sandi saat ini salah. Masuk dengan Google dan belum punya kata sandi? Pakai \"Lupa kata sandi\"." } };
  }
  if (!(await port.updatePassword(next))) return { ok: false, reason: "Kata sandi belum tersimpan. Coba lagi." };
  await port.signOut("others");
  await serviceUnit(() => cp.recordPasswordEvent(client.id, "change"));
  return { ok: true };
}

/* ------------------------------ Google ------------------------------ */

/** Tombol Google tampil hanya bila penyedia Google sudah diaktifkan di dashboard Supabase. */
export function googleSignInEnabled() {
  return process.env.CLIENT_GOOGLE_LOGIN === "on";
}

export function googleSignInUrl(next: string) {
  return port.googleSignInUrl(`${APP_URL}/klien/auth/google?lanjut=${encodeURIComponent(next)}`);
}

async function isAdminUser(userId: string) {
  const rows = await asService((q) => q.query("select 1 from public.admin_users where id = $1::uuid", [userId]));
  return rows.length > 0;
}

/**
 * Kembali dari Google. Email Google sudah terverifikasi Google, jadi baris klien dengan email
 * yang sama (mis. dibuat admin) ditautkan; bila belum ada, akun klien baru dibuat dan klien
 * diminta melengkapi No. HP. Akun admin ditolak.
 */
export async function completeGoogleSignIn(code: string): Promise<Result<{ needsPhone: boolean }>> {
  const failed = { ok: false as const, reason: "Masuk dengan Google gagal. Coba lagi." };
  const user = await port.exchangeCode(code);
  if (!user) return failed;
  if (await isAdminUser(user.id)) {
    await port.signOut("local");
    return { ok: false, reason: "Email ini dipakai akun admin. Gunakan email lain untuk portal klien." };
  }
  const r = await serviceUnit((): Result<{ needsPhone: boolean }> => {
    const linked = cp.findClientByAuthUser(user.id);
    if (linked) return { ok: true, data: { needsPhone: !linked.phone } };
    const byEmail = cp.findClientByEmail(user.email);
    if (byEmail) {
      const l = cp.linkClientAuthUser(byEmail.id, user.id);
      return l.ok ? { ok: true, data: { needsPhone: !byEmail.phone } } : failed;
    }
    const created = cp.registerClient({ name: user.name, email: user.email, phone: "", institution: "", authUserId: user.id });
    return created.ok ? { ok: true, data: { needsPhone: true } } : failed;
  });
  if (!r.ok) await port.signOut("local");
  return r;
}
