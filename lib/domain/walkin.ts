import { z } from "zod";
import { normalizePhone } from "./phone";

/**
 * Form walk-in (PRD US-U03, M5). Skema yang sama dipakai di perangkat (pesan galat cepat,
 * juga saat offline) dan di server (sumber kebenaran).
 */

/** Selfie dikompres di perangkat: maks 1080px, target < 300 KB (PRD F-FRM-02). Server menolak > 600 KB. */
export const MAX_PHOTO_BYTES = 600 * 1024;
export const PHOTO_DATA_URL = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;

export function photoBytes(dataUrl: string) {
  const b64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  return Math.floor((b64.length * 3) / 4) - (b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0);
}

export function walkinSchema(opts: { photoRequired: boolean }) {
  return z
    .object({
      name: z.string().trim().min(2, "Isi nama lengkap.").max(120, "Nama maksimal 120 karakter."),
      institution: z.string().trim().max(120).default(""),
      phone: z.string().trim().max(30).default(""),
      email: z.string().trim().max(160).default(""),
      photo: z.string().max(1_000_000).default(""),
      consent: z.literal(true, { error: "Centang persetujuan penggunaan data untuk melanjutkan." }),
    })
    .superRefine((v, ctx) => {
      // PRD F-FRM-01: nomor HP/email minimal salah satu [Asumsi PRD].
      if (!v.phone && !v.email) ctx.addIssue({ code: "custom", path: ["phone"], message: "Isi nomor HP atau email (salah satu)." });
      if (v.phone && !normalizePhone(v.phone)) ctx.addIssue({ code: "custom", path: ["phone"], message: "Nomor HP tidak valid. Contoh: 0812-3456-7890." });
      if (v.email && !z.email().safeParse(v.email).success) ctx.addIssue({ code: "custom", path: ["email"], message: "Format email tidak valid." });
      if (opts.photoRequired && !v.photo) ctx.addIssue({ code: "custom", path: ["photo"], message: "Foto selfie wajib untuk acara ini." });
      if (v.photo && (!PHOTO_DATA_URL.test(v.photo) || photoBytes(v.photo) > MAX_PHOTO_BYTES)) {
        ctx.addIssue({ code: "custom", path: ["photo"], message: "Foto tidak valid atau terlalu besar. Ambil ulang foto." });
      }
    });
}

export type WalkinInput = z.input<ReturnType<typeof walkinSchema>>;
/** Isian form apa adanya (persetujuan bisa belum dicentang); divalidasi ulang di server. */
export type WalkinDraft = Omit<WalkinInput, "consent"> & { consent: boolean };
export type WalkinData = z.output<ReturnType<typeof walkinSchema>>;

export function walkinFieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of error.issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}
