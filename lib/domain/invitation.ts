import type { EventTimezone } from "@/lib/format";
import type { RsvpStatus } from "@/lib/status";
import type { EventType, InvitationContent } from "./types";

/**
 * Aturan undangan online & RSVP (PRD M8, M9; prompt desain 9). Fungsi murni, dites di
 * lib/domain/invitation.test.ts. Dipakai halaman tamu /g, /i dan editor admin.
 */

export const RSVP_MESSAGE_MAX = 300;
export const GALLERY_MAX = 12;
export const COUPLE_MAX = 2;

/** RSVP terbuka sampai batas waktu (null = sampai acara dimulai). */
export function rsvpOpen(deadline: string | null, eventStartsAt: string, now: Date = new Date()) {
  const until = Date.parse(deadline ?? eventStartsAt);
  return now.getTime() <= until;
}

export type RsvpInput = { status: RsvpStatus; companions: number; message: string };

/** Validasi isian RSVP tamu (F-RSV-01/02). Pendamping hanya bila hadir dan ≤ kuota tamu. */
export function validateRsvp(input: RsvpInput, maxCompanions: number): Record<string, string> {
  const e: Record<string, string> = {};
  if (input.status !== "attending" && input.status !== "not_attending") e.status = "Pilih Hadir atau Tidak Hadir.";
  if (!Number.isInteger(input.companions) || input.companions < 0) e.companions = "Jumlah pendamping tidak valid.";
  else if (input.status === "attending" && input.companions > maxCompanions)
    e.companions = maxCompanions === 0 ? "Undangan ini untuk Anda saja, tanpa pendamping." : `Maksimal ${maxCompanions} pendamping.`;
  if (input.message.trim().length > RSVP_MESSAGE_MAX) e.message = `Pesan maksimal ${RSVP_MESSAGE_MAX} karakter.`;
  return e;
}

/** Pendamping disimpan 0 bila tidak hadir. */
export function normalizeRsvp(input: RsvpInput): RsvpInput {
  return { status: input.status, companions: input.status === "attending" ? input.companions : 0, message: input.message.trim() };
}

/** Corporate mengganti pasangan/akad/resepsi dengan agenda (prompt desain 9.1). */
export function isCorporateLayout(templateId: string, eventType: EventType) {
  return templateId === "formal-corporate" || eventType !== "wedding";
}

/** Sisa waktu hitung mundur. `done` bila acara sudah dimulai. */
export function countdownParts(targetIso: string, now: number) {
  const ms = Date.parse(targetIso) - now;
  if (ms <= 0) return { done: true as const, days: 0, hours: 0, minutes: 0, seconds: 0 };
  const s = Math.floor(ms / 1000);
  return { done: false as const, days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

const OFFSET: Record<EventTimezone, number> = { "Asia/Jakarta": 7, "Asia/Makassar": 8, "Asia/Jayapura": 9 };
const TZ: Record<EventTimezone, string> = { "Asia/Jakarta": "WIB", "Asia/Makassar": "WITA", "Asia/Jayapura": "WIT" };

/** "Sabtu, 19 Desember 2026" di zona acara (tanpa bergantung pada data ICU zona waktu). */
export function dayLabel(iso: string, tz: EventTimezone) {
  const d = new Date(Date.parse(iso) + OFFSET[tz] * 3600_000);
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}

/** "19.00 WIB" di zona acara. */
export function timeLabel(iso: string, tz: EventTimezone) {
  const d = new Date(Date.parse(iso) + OFFSET[tz] * 3600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}.${String(d.getUTCMinutes()).padStart(2, "0")} ${TZ[tz]}`;
}

/** Komponen tanggal untuk tipografi besar (mis. "19", "Desember", "2026"). */
export function dateParts(iso: string, tz: EventTimezone) {
  const d = new Date(Date.parse(iso) + OFFSET[tz] * 3600_000);
  const month = new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" }).format(d);
  const weekday = new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "UTC" }).format(d);
  return { day: String(d.getUTCDate()), month, year: String(d.getUTCFullYear()), weekday, numeric: `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}` };
}

/** Foto undangan hanya boleh dari unggahan pesanan yang sama (dicek server). */
export function invalidPhotoRefs(content: Pick<InvitationContent, "coverPhotoId" | "galleryPhotoIds" | "logoPhotoId">, allowed: Set<string>) {
  return [content.coverPhotoId, content.logoPhotoId, ...content.galleryPhotoIds].filter((id): id is string => Boolean(id) && !allowed.has(id as string));
}

/** Konten kosong untuk bidang baru (data lama / pesanan tanpa foto). */
export const EMPTY_CONTENT_EXTRAS: Pick<InvitationContent, "couple" | "coverPhotoId" | "galleryPhotoIds" | "logoPhotoId" | "musicId" | "cultureId"> = {
  couple: [],
  coverPhotoId: null,
  galleryPhotoIds: [],
  logoPhotoId: null,
  musicId: null,
  cultureId: null,
};
