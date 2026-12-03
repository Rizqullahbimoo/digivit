/**
 * Normalisasi nomor WhatsApp Indonesia ke format `62…` (PRD F-BRD-07).
 * Menerima 08xx, +628xx, 628xx, dengan spasi/titik/strip.
 * Mengembalikan null bila tidak valid.
 */
export function normalizePhone(input: string | null | undefined): string | null {
  if (!input) return null;
  let digits = input.trim().replace(/[\s.\-()]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  // Seluler Indonesia: 62 8xx, total 10–13 digit setelah 62
  if (!/^628\d{8,11}$/.test(digits)) return null;
  return digits;
}

/** 6281234567890 → "0812-3456-7890" untuk tampilan. */
export function formatPhone(normalized: string | null) {
  if (!normalized) return "—";
  const local = `0${normalized.slice(2)}`;
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}

/** Masking untuk peran yang tidak perlu melihat nomor lengkap: 0812-****-7890. */
export function maskPhone(normalized: string | null) {
  if (!normalized) return "—";
  const local = `0${normalized.slice(2)}`;
  return `${local.slice(0, 4)}-****-${local.slice(-4)}`;
}

/** Tautan wa.me dengan pesan terisi (cadangan broadcast, PRD F-BRD-10). */
export function waMeLink(normalized: string, message: string) {
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
