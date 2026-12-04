import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";

/**
 * Kata sandi akun klien (keputusan founder 2026-12-04: email + kata sandi).
 * DEMO: scrypt di server sendiri. Saat Supabase Auth dipasang, hash dikelola penyedia auth
 * (PRD 9.1) dan modul ini tidak dipakai lagi.
 */
const KEYLEN = 32;
const COST = 16384;

export { PASSWORD_MAX, PASSWORD_MIN, passwordProblem } from "./password-rules";

export function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = scryptSync(password.normalize("NFKC"), salt, KEYLEN, { N: COST, r: 8, p: 1 });
  return `scrypt$${COST}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string | null) {
  if (!stored) return false;
  const [algo, cost, saltB64, keyB64] = stored.split("$");
  if (algo !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const actual = scryptSync(password.normalize("NFKC"), Buffer.from(saltB64, "base64"), expected.length, { N: Number(cost), r: 8, p: 1 });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Aturan kata sandi: 8–72 karakter, ada huruf dan angka. Pesan dalam Bahasa Indonesia. */
/** Token atur ulang kata sandi: acak 32 byte; yang disimpan hanya SHA-256-nya. */
export function newResetToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashResetToken(token) };
}

export function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
