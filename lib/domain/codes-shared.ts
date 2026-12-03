/**
 * Bagian kode tamu yang aman dipakai di browser (validasi lokal usher saat offline).
 * Pembuatan kode, token, dan PIN tetap di codes.ts (server).
 */

/** Alfabet tanpa karakter ambigu (tanpa 0/O, 1/l/I) — CLAUDE.md & PRD F-GST-04. */
export const SAFE_ALPHABET = "23456789abcdefghijkmnpqrstuvwxyz";

export function isValidGuestCode(code: string) {
  return code.length >= 10 && code.length <= 40 && [...code].every((c) => SAFE_ALPHABET.includes(c));
}
