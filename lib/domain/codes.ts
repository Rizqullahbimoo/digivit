import { randomInt, scryptSync, timingSafeEqual, randomBytes } from "node:crypto";
import { customAlphabet } from "nanoid";
import { SAFE_ALPHABET } from "./codes-shared";

// Huruf kecil + angka agar mudah diketik ulang bila QR rusak.
export { isValidGuestCode, SAFE_ALPHABET } from "./codes-shared";
const GUEST_CODE_LENGTH = 12;

const guestCode = customAlphabet(SAFE_ALPHABET, GUEST_CODE_LENGTH);
const longToken = customAlphabet(SAFE_ALPHABET, 32);

/** Kode tamu acak untuk link & QR. Tidak memuat nama/HP, tidak berurutan. */
export function generateGuestCode() {
  return guestCode();
}

/** Token panjang untuk link usher, link klien, dan walk-in. */
export function generateAccessToken() {
  return longToken();
}

const slugSuffix = customAlphabet(SAFE_ALPHABET, 6);

/**
 * Slug link umum undangan /i/[slug]: nama acara yang dibaca manusia + potongan acak,
 * mis. "anisa-bima-7k3mq9". Link umum tidak memuat nama/QR tamu.
 */
export function generateInvitationSlug(eventName: string) {
  const base = eventName
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\(demo\)/g, "")
    .replace(/^(pernikahan|the wedding of)\s+/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return `${base || "undangan"}-${slugSuffix()}`;
}

/** PIN usher numerik 6 digit (PRD US-A08: 4–6 digit). */
export function generatePin(length = 6) {
  return Array.from({ length }, () => randomInt(0, 10)).join("");
}

/** Hash PIN dengan scrypt + salt; PIN asli hanya ditampilkan sekali saat dibuat. */
export function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pin, salt, 32).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPin(pin: string, stored: string) {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const candidate = scryptSync(pin, salt, 32);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}
