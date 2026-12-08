import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getClient } from "@/lib/data/client-portal";
import { readAs, SERVICE_READER } from "@/lib/data/unit";
import { currentSupabaseClient } from "@/lib/client-auth";
import { clientAuthUsesSupabase } from "@/lib/supabase/client-cookie";

/**
 * Sesi akun klien (keputusan founder 2026-12-04: email + kata sandi).
 * Cookie httpOnly bertanda tangan HMAC, path /klien, berlaku 7 hari.
 * Sidik kata sandi ikut ditandatangani: ganti/atur ulang kata sandi = semua sesi lama berakhir.
 * Saat DATA_STORE=supabase: sesi Supabase Auth (cookie klien terpisah, lib/client-auth.ts).
 */
const g = globalThis as typeof globalThis & { __digivitClientSecret?: string };
function secret() {
  const fromEnv = process.env.CLIENT_SESSION_SECRET;
  if (fromEnv && fromEnv.length >= 32) return fromEnv;
  g.__digivitClientSecret ??= randomBytes(32).toString("hex");
  return g.__digivitClientSecret;
}

export const CLIENT_COOKIE = "dgv_klien";
export const CLIENT_COOKIE_PATH = "/klien";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");
const fingerprint = (passwordHash: string | null) => createHash("sha256").update(passwordHash ?? "").digest("base64url").slice(0, 12);

export function createClientSessionValue(clientId: string, passwordHash: string | null, nowMs = Date.now()) {
  const exp = nowMs + SESSION_MS;
  const payload = `${clientId}.${exp}.${fingerprint(passwordHash)}`;
  return { value: `${payload}.${sign(payload)}`, expires: new Date(exp) };
}

function readValue(value: string | undefined, nowMs = Date.now()) {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [clientId, expRaw, fp, sig] = parts;
  const expected = Buffer.from(sign(`${clientId}.${expRaw}.${fp}`));
  const got = Buffer.from(sig);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  if (!(Number(expRaw) > nowMs)) return null;
  return { clientId, fp };
}

export function sessionCookieOptions(expires: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && !(process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("http://"),
    path: CLIENT_COOKIE_PATH,
    expires,
  };
}

/** Klien yang sedang masuk, atau null. Tidak melempar. */
export async function getClientSession() {
  // Sesi bergantung waktu sekarang: tandai per-request sebelum membaca jam (cacheComponents).
  await connection();
  if (clientAuthUsesSupabase()) return currentSupabaseClient();
  const s = readValue((await cookies()).get(CLIENT_COOKIE)?.value);
  if (!s) return null;
  const client = await readAs(SERVICE_READER, () => getClient(s.clientId));
  if (!client || !client.passwordHash || fingerprint(client.passwordHash) !== s.fp) return null;
  return { id: client.id, name: client.name, email: client.email };
}

/** Untuk halaman dan action portal: belum masuk → ke halaman masuk (dengan tujuan kembali). */
export async function requireClient(next?: string) {
  const c = await getClientSession();
  if (!c) redirect(next ? `/klien/masuk?lanjut=${encodeURIComponent(next)}` : "/klien/masuk");
  return c;
}

/** Tujuan "lanjut" hanya boleh path internal portal (cegah open redirect). */
export function safeNext(next: string | null | undefined) {
  if (!next || !next.startsWith("/klien") || next.startsWith("//") || next.includes("\\")) return "/klien";
  return next;
}
