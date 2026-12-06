import { z } from "zod";
import { isCultureId } from "@/templates/undangan/adat-nusantara/cultures";
import type { EventTimezone } from "@/lib/format";
import { fromLocalInput } from "./dates";
import { normalizePhone } from "./phone";
import type { OrderEventDetails, OrderFormDraftData, TemplateId } from "./types";

/**
 * Form pemesanan klien (PRD US-K04/K05, desain 7.3). Skema dipakai di browser (validasi per
 * langkah) DAN di server (validasi ulang saat dikirim; data browser tidak dipercaya).
 */

export const ORDER_STEPS = [
  { id: "pemesan", label: "Informasi Pemesan" },
  { id: "acara", label: "Detail Acara" },
  { id: "paket", label: "Pilih Paket" },
  { id: "template", label: "Pilih Template" },
  { id: "tamu", label: "Daftar Tamu" },
  { id: "ringkasan", label: "Ringkasan" },
  { id: "bayar", label: "Pembayaran DP" },
] as const;

export const MAX_ORDER_PHOTOS = 6; // PRD US-A09 [Asumsi: maks 6]
export const MAX_DRAFT_GUESTS = 2000;

const TIMEZONES = ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"] as const;
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal.");
const time = z.string().regex(/^\d{2}:\d{2}$/, "Pilih jam.");

export const bookerSchema = z.object({
  name: z.string().trim().min(2, "Isi nama lengkap.").max(120),
  email: z.email("Format email tidak valid.").max(160),
  phone: z.string().trim().refine((v) => normalizePhone(v) !== null, "Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890."),
  institution: z.string().trim().max(120),
});

export const eventSchema = z.object({
  name: z.string().trim().min(3, "Nama acara minimal 3 karakter.").max(120),
  type: z.enum(["wedding", "formal", "other"], { error: "Pilih jenis acara." }),
  date,
  time,
  timezone: z.enum(TIMEZONES),
  venueName: z.string().trim().min(2, "Isi nama lokasi.").max(120),
  venueAddress: z.string().trim().min(5, "Isi alamat lokasi.").max(300),
  mapUrl: z.union([z.literal(""), z.url("Link peta tidak valid. Salin dari Google Maps.")]),
  notes: z.string().trim().max(1000),
  sessions: z
    .array(
      z.object({
        name: z.string().trim().min(2, "Isi nama sesi.").max(60),
        date,
        time,
        place: z.string().trim().max(120),
      }),
    )
    .max(4, "Maksimal 4 sesi tambahan."),
});

export const packageStepSchema = z.object({ packageId: z.string().min(1, "Pilih paket.") });
export const MUSIC_NOTE_MAX = 200;
/** Langkah 4: template + (bila adat) budaya + musik latar sesuai permintaan klien. */
export function validateTemplateStep(data: Pick<OrderFormDraftData, "templateId" | "cultureId" | "music">): Record<string, string> {
  const e: Record<string, string> = {};
  if (!data.templateId) e.templateId = "Pilih template undangan.";
  if (data.templateId === "adat-nusantara" && !isCultureId(data.cultureId)) e.cultureId = "Pilih budaya untuk template Adat/Nusantara.";
  if (data.music.wanted === null) e["music.wanted"] = "Pilih apakah undangan memakai musik latar.";
  if (data.music.note.trim().length > MUSIC_NOTE_MAX) e["music.note"] = `Maksimal ${MUSIC_NOTE_MAX} karakter.`;
  return e;
}
/** Bagian pesanan dari langkah template (dipakai saat kirim & perbaikan). */
export function templateChoice(data: Pick<OrderFormDraftData, "templateId" | "cultureId" | "music">) {
  return {
    requestedCultureId: data.templateId === "adat-nusantara" && isCultureId(data.cultureId) ? data.cultureId : null,
    musicRequest: data.music.wanted === null ? null : { wanted: data.music.wanted, note: data.music.wanted ? data.music.note.trim() : "" },
  };
}

export const draftGuestSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi.").max(120),
  phone: z.string().trim().max(30).nullable(),
  institution: z.string().trim().max(120).nullable(),
  category: z.string().trim().max(60).nullable(),
});

export const guestsStepSchema = z.object({
  guests: z.array(draftGuestSchema).min(1, "Tambahkan minimal 1 tamu.").max(MAX_DRAFT_GUESTS, `Maksimal ${MAX_DRAFT_GUESTS} tamu per pesanan.`),
});

/** Validasi per langkah (indeks 0–4); langkah ringkasan & bayar tidak punya isian sendiri. */
export function validateStep(step: number, data: OrderFormDraftData): Record<string, string> {
  const errors: Record<string, string> = {};
  const collect = (prefix: string, r: { success: boolean; error?: z.ZodError }) => {
    if (r.success || !r.error) return;
    for (const issue of r.error.issues) {
      const key = [prefix, ...issue.path].filter((x) => x !== "").join(".");
      errors[key] ??= issue.message;
    }
  };
  if (step === 0) collect("booker", bookerSchema.safeParse(data.booker));
  if (step === 1) {
    collect("event", eventSchema.safeParse(data.event));
    if (!errors["event.date"] && !errors["event.time"] && data.event.date && data.event.time) {
      const at = fromLocalInput(`${data.event.date}T${data.event.time}`, data.event.timezone);
      if (!at || Date.parse(at) <= Date.now()) errors["event.date"] = "Tanggal acara harus di masa depan.";
    }
  }
  if (step === 2) collect("", packageStepSchema.safeParse({ packageId: data.packageId }));
  if (step === 3) Object.assign(errors, validateTemplateStep(data));
  if (step === 4) {
    collect("", guestsStepSchema.safeParse({ guests: data.guests }));
    const bad = data.guests.findIndex((g) => g.phone && !normalizePhone(g.phone));
    if (bad >= 0) errors.guests ??= `Nomor WhatsApp baris ${bad + 1} tidak valid. Perbaiki atau kosongkan.`;
  }
  return errors;
}

/** Langkah pertama yang masih bermasalah (untuk lompat saat kirim), atau -1. */
export function firstInvalidStep(data: OrderFormDraftData) {
  for (let s = 0; s <= 4; s++) if (Object.keys(validateStep(s, data)).length) return s;
  return -1;
}

export function emptyOrderForm(booker: OrderFormDraftData["booker"]): OrderFormDraftData {
  return {
    booker,
    event: { name: "", type: "", date: "", time: "", timezone: "Asia/Jakarta", venueName: "", venueAddress: "", mapUrl: "", notes: "", sessions: [] },
    packageId: "",
    templateId: "",
    photoIds: [],
    cultureId: "",
    music: { wanted: null, note: "" },
    guests: [],
  };
}

/** Data form (lokal acara) → detail acara pesanan (UTC). Panggil hanya setelah lolos validasi. */
export function toEventDetails(e: OrderFormDraftData["event"]): OrderEventDetails {
  const tz = e.timezone as EventTimezone;
  return {
    name: e.name.trim(),
    type: e.type as OrderEventDetails["type"],
    startsAt: fromLocalInput(`${e.date}T${e.time}`, tz)!,
    timezone: tz,
    venueName: e.venueName.trim(),
    venueAddress: e.venueAddress.trim(),
    mapUrl: e.mapUrl.trim(),
    notes: e.notes.trim(),
    sessions: e.sessions.map((s) => ({ name: s.name.trim(), startsAt: fromLocalInput(`${s.date}T${s.time}`, tz)!, place: s.place.trim() || e.venueName.trim() })),
  };
}

/** Kebalikan toEventDetails, untuk mengisi form saat klien memperbaiki pesanan (Perlu revisi). */
export function fromEventDetails(d: OrderEventDetails, toLocal: (iso: string) => string): OrderFormDraftData["event"] {
  const [date, time] = toLocal(d.startsAt).split("T");
  return {
    name: d.name,
    type: d.type,
    date,
    time,
    timezone: d.timezone,
    venueName: d.venueName,
    venueAddress: d.venueAddress,
    mapUrl: d.mapUrl,
    notes: d.notes,
    sessions: (d.sessions ?? []).map((s) => {
      const [sd, st] = toLocal(s.startsAt).split("T");
      return { name: s.name, date: sd, time: st, place: s.place };
    }),
  };
}

export function isTemplateId(v: string, ids: readonly string[]): v is TemplateId {
  return ids.includes(v);
}

/** Peringatan kuota (keputusan founder 2026-12-03: hanya peringatan, tidak memblokir). */
export function quotaWarning(guestCount: number, maxInvites: number) {
  if (guestCount <= maxInvites) return null;
  return `Jumlah tamu (${guestCount}) melebihi kuota paket (${maxInvites}). Pesanan tetap bisa dikirim; admin Digivit akan meninjau jumlah tamu saat verifikasi.`;
}

/**
 * Bentuk draf dari browser (longgar: draf boleh belum lengkap, tapi tipe & panjang dibatasi
 * agar penyimpanan tidak bisa dibanjiri). Validasi penuh tetap lewat validateStep saat dikirim.
 */
const s = (max: number) => z.string().max(max);
export const draftDataSchema = z.object({
  booker: z.object({ name: s(120), email: s(160), phone: s(30), institution: s(120) }),
  event: z.object({
    name: s(120),
    type: z.enum(["wedding", "formal", "other", ""]),
    date: s(10),
    time: s(5),
    timezone: z.enum(TIMEZONES),
    venueName: s(120),
    venueAddress: s(300),
    mapUrl: s(500),
    notes: s(1000),
    sessions: z.array(z.object({ name: s(60), date: s(10), time: s(5), place: s(120) })).max(4),
  }),
  packageId: s(80),
  templateId: s(60),
  photoIds: z.array(s(80)).max(MAX_ORDER_PHOTOS),
  // Draf lama tanpa bidang ini tetap terbaca.
  cultureId: s(20).default(""),
  music: z.object({ wanted: z.boolean().nullable(), note: s(MUSIC_NOTE_MAX + 50) }).default({ wanted: null, note: "" }),
  guests: z.array(z.object({ name: s(120), phone: s(30).nullable(), institution: s(120).nullable(), category: s(60).nullable() })).max(MAX_DRAFT_GUESTS),
});
