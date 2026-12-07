"use server";

import { COUPLE_MAX, GALLERY_MAX } from "@/lib/domain/invitation";
import { refresh } from "next/cache";
import { z } from "zod";
import { TEMPLATE_SCHEMAS } from "@/templates/undangan/schemas";
import { removeEventMusic } from "@/lib/data/invitation-music";
import { requireAdmin } from "@/lib/auth";
import * as m from "@/lib/data/mutations";
import * as store from "@/lib/data/vendor-store";
import { db } from "@/lib/data/mock-db";
import { adminUnit, readAs } from "@/lib/data/unit";
import { supabaseStoreEnabled } from "@/lib/db";
import { fromLocalInput } from "@/lib/domain/dates";
import { validateGuestRows, type GuestRowInput, type ValidatedRow } from "@/lib/domain/guests";
import type { AdminOrderAction } from "@/lib/domain/orders";
import { normalizePhone } from "@/lib/domain/phone";
import { TEMPLATES } from "@/lib/domain/templates";
import type { ActionResult, CategoryColor, TemplateId } from "@/lib/domain/types";
import { usherLink } from "@/lib/links";

/**
 * Server action panel admin. Setiap action:
 * 1. memeriksa admin (requireAdmin — DEMO, lihat lib/auth.ts),
 * 2. memvalidasi input dengan Zod (jangan percaya data dari browser),
 * 3. menjalankan logika di lib/data/mutations.ts (aturan bisnis di lib/domain),
 * 4. menyegarkan router agar data terbaru tampil.
 */

type Res<T = undefined> = ActionResult<T>;

function done<T>(r: { ok: true; data?: T } | { ok: false; reason: string }, message: string): Res<T> {
  if (!r.ok) return { ok: false, message: r.reason };
  refresh();
  return { ok: true, message, data: r.data };
}

function invalid(error: z.ZodError): Res<never> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return { ok: false, message: "Periksa kembali isian yang ditandai.", fieldErrors };
}

const id = z.string().min(1).max(80);
const TIMEZONES = ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"] as const;

/* =========================== Pesanan =========================== */

const ORDER_ACTIONS = ["approve", "request_revision", "reject", "send_preview", "record_client_approval", "back_to_processing", "cancel"] as const;

const ACTION_MESSAGE: Record<AdminOrderAction, string> = {
  approve: "Pesanan disetujui. Acara dan daftar tamu sudah dibuat.",
  request_revision: "Permintaan revisi dikirim ke klien.",
  reject: "Pesanan ditolak.",
  send_preview: "Pratinjau dikirim. Menunggu persetujuan klien.",
  record_client_approval: "Persetujuan klien dicatat. Pesanan siap disebar.",
  back_to_processing: "Pesanan dikembalikan ke Diproses.",
  cancel: "Pesanan dibatalkan.",
};

export async function orderAction(input: { orderId: string; action: AdminOrderAction; note?: string; stoppedBy?: "client" | "vendor" }): Promise<Res<{ eventId?: string }>> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ orderId: id, action: z.enum(ORDER_ACTIONS), note: z.string().max(1000).default(""), stoppedBy: z.enum(["client", "vendor"]).optional() })
    .safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { orderId, action, note, stoppedBy } = parsed.data;
  return done(await adminUnit(admin, () => m.applyOrderAction(orderId, action, note, admin.name, stoppedBy)), ACTION_MESSAGE[action]);
}

/** Keputusan DP pesanan yang ditolak/dibatalkan pihak Digivit (keputusan founder 2026-12-03). */
export async function resolveDp(input: { orderId: string; decision: "refund" | "forfeit"; note?: string }): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = z.object({ orderId: id, decision: z.enum(["refund", "forfeit"]), note: z.string().max(500).default("") }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { orderId, decision, note } = parsed.data;
  return done(
    await adminUnit(admin, () => m.resolveDp(orderId, decision, note, admin.name)),
    decision === "refund" ? "DP dicatat dikembalikan penuh. Lakukan transfer ke klien di luar sistem." : "DP dicatat hangus.",
  );
}

/* F-ORD-09: admin membuat pesanan atas nama klien. */
const adminOrderSchema = z
  .object({
    clientMode: z.enum(["existing", "new"]),
    clientId: z.string().max(80).default(""),
    clientName: z.string().trim().max(120).default(""),
    clientPhone: z.string().trim().max(30).default(""),
    clientEmail: z.string().trim().max(160).default(""),
    clientInstitution: z.string().trim().max(120).default(""),
    packageId: z.string().min(1, "Pilih paket."),
    name: z.string().trim().min(3, "Nama acara minimal 3 karakter.").max(120),
    type: z.enum(["wedding", "formal", "other"]),
    timezone: z.enum(TIMEZONES),
    startsAtLocal: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Isi tanggal dan jam acara."),
    venueName: z.string().trim().min(2, "Isi nama lokasi.").max(120),
    venueAddress: z.string().trim().max(300).default(""),
    mapUrl: z.union([z.literal(""), z.url("Link peta tidak valid.")]).default(""),
    notes: z.string().trim().max(1000).default(""),
    templateId: z.string().max(60).default(""),
    dpMethod: z.enum(["gateway", "qris_static"]),
    termsConfirmed: z.literal(true, { error: "Konfirmasi bahwa klien sudah menyetujui syarat layanan." }),
  })
  .superRefine((v, ctx) => {
    if (v.clientMode === "existing") {
      if (!v.clientId) ctx.addIssue({ code: "custom", path: ["clientId"], message: "Pilih klien." });
      return;
    }
    if (v.clientName.length < 2) ctx.addIssue({ code: "custom", path: ["clientName"], message: "Isi nama klien." });
    if (!normalizePhone(v.clientPhone)) ctx.addIssue({ code: "custom", path: ["clientPhone"], message: "Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890." });
    if (v.clientEmail && !z.email().safeParse(v.clientEmail).success) ctx.addIssue({ code: "custom", path: ["clientEmail"], message: "Format email tidak valid." });
  });

export type AdminOrderFormValues = z.input<typeof adminOrderSchema>;

export async function createOrder(input: AdminOrderFormValues): Promise<Res<{ orderId: string }>> {
  const admin = await requireAdmin();
  const parsed = adminOrderSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  const startsAt = fromLocalInput(v.startsAtLocal, v.timezone)!;
  if (Date.parse(startsAt) <= Date.now()) return { ok: false, message: "Periksa kembali isian yang ditandai.", fieldErrors: { startsAtLocal: "Tanggal acara harus di masa depan." } };
  const templateIds = new Set(TEMPLATES.map((t) => t.id as string));
  const pkg = await store.getActivePackage(v.packageId);
  return done(
    await adminUnit(admin, () => m.createOrderByAdmin(
      {
        client: {
          existingId: v.clientMode === "existing" ? v.clientId : null,
          name: v.clientName,
          phone: normalizePhone(v.clientPhone) ?? "",
          email: v.clientEmail,
          institution: v.clientInstitution || null,
        },
        packageId: v.packageId,
        eventDetails: { name: v.name, type: v.type, startsAt, timezone: v.timezone, venueName: v.venueName, venueAddress: v.venueAddress, mapUrl: v.mapUrl, notes: v.notes },
        requestedTemplateId: templateIds.has(v.templateId) ? (v.templateId as TemplateId) : null,
        termsConfirmed: true,
        dpMethod: v.dpMethod,
      },
      pkg,
      admin.name,
    )),
    "Pesanan dibuat. Tagihan dan invoice DP sudah terbit.",
  );
}

export async function markOrderSeen(orderId: string) {
  const admin = await requireAdmin();
  if (typeof orderId === "string") await adminUnit(admin, () => m.markOrderSeen(orderId));
}

export async function saveOrderNotes(orderId: string, notes: string): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = z.string().max(2000, "Catatan maksimal 2.000 karakter.").safeParse(notes);
  if (!parsed.success) return invalid(parsed.error);
  return done(await adminUnit(admin, () => m.saveOrderNotes(id.parse(orderId), parsed.data.trim(), admin.name)), "Catatan internal disimpan.");
}

/* =========================== Pembayaran =========================== */

export async function verifyPayment(input: { paymentId: string; decision: "approve" | "reject"; reason?: string }): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ paymentId: id, decision: z.enum(["approve", "reject"]), reason: z.string().max(500).default("") })
    .safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { paymentId, decision, reason } = parsed.data;
  return done(
    await adminUnit(admin, () => m.verifyQrisPayment(paymentId, decision, reason, admin.name)),
    decision === "approve" ? "Pembayaran diverifikasi." : "Bukti pembayaran ditolak. Klien diminta mengunggah ulang.",
  );
}

/* =========================== Acara =========================== */

const eventSchema = z
  .object({
    name: z.string().trim().min(3, "Nama acara minimal 3 karakter.").max(120),
    type: z.enum(["wedding", "formal", "other"]),
    timezone: z.enum(TIMEZONES),
    startsAtLocal: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Isi tanggal dan jam mulai."),
    endsAtLocal: z.string().regex(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})?$/).default(""),
    venueName: z.string().trim().min(2, "Isi nama lokasi.").max(120),
    venueAddress: z.string().trim().max(300).default(""),
    mapUrl: z.union([z.literal(""), z.url("Link peta tidak valid.")]).default(""),
    clientName: z.string().trim().min(2, "Isi nama klien.").max(120),
    clientContact: z.string().trim().max(30).default(""),
    defaultCompanions: z.coerce.number().int().min(0, "Minimal 0.").max(10, "Maksimal 10."),
    walkinPhotoRequired: z.boolean().default(false),
    selfWalkinEnabled: z.boolean().default(true),
  })
  .superRefine((v, ctx) => {
    if (v.clientContact && !normalizePhone(v.clientContact)) {
      ctx.addIssue({ code: "custom", path: ["clientContact"], message: "Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890." });
    }
    if (v.endsAtLocal && v.endsAtLocal <= v.startsAtLocal) {
      ctx.addIssue({ code: "custom", path: ["endsAtLocal"], message: "Waktu selesai harus setelah waktu mulai." });
    }
  });

export type EventFormValues = z.input<typeof eventSchema>;

function toEventInput(v: z.output<typeof eventSchema>): m.EventInput {
  return {
    name: v.name,
    type: v.type,
    timezone: v.timezone,
    startsAt: fromLocalInput(v.startsAtLocal, v.timezone)!,
    endsAt: v.endsAtLocal ? fromLocalInput(v.endsAtLocal, v.timezone) : null,
    venueName: v.venueName,
    venueAddress: v.venueAddress,
    mapUrl: v.mapUrl,
    clientName: v.clientName,
    clientContact: normalizePhone(v.clientContact) ?? "",
    settings: { defaultCompanions: v.defaultCompanions, walkinPhotoRequired: v.walkinPhotoRequired, selfWalkinEnabled: v.selfWalkinEnabled },
  };
}

export async function createEvent(values: EventFormValues): Promise<Res<{ eventId: string }>> {
  const admin = await requireAdmin();
  const parsed = eventSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const ev = await adminUnit(admin, () => m.createEvent(toEventInput(parsed.data), admin.name));
  refresh();
  return { ok: true, message: "Acara dibuat. Lanjutkan dengan menambahkan tamu.", data: { eventId: ev.id } };
}

export async function updateEvent(eventId: string, values: EventFormValues): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = eventSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  return done(await adminUnit(admin, () => m.updateEvent(eventId, toEventInput(parsed.data), admin.name)), "Perubahan acara disimpan.");
}

export async function setEventStatus(eventId: string, status: "draft" | "active" | "finished" | "archived"): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = z.object({ eventId: id, status: z.enum(["draft", "active", "finished", "archived"]) }).safeParse({ eventId, status });
  if (!parsed.success) return invalid(parsed.error);
  const label = { draft: "dikembalikan ke draf", active: "diaktifkan", finished: "ditandai selesai", archived: "diarsipkan" }[status];
  return done(await adminUnit(admin, () => m.setEventStatus(eventId, status, admin.name)), `Acara ${label}.`);
}

export async function deleteEvent(eventId: string, confirmName: string): Promise<Res> {
  const admin = await requireAdmin();
  const ev = await readAs(admin, () => db().events.find((e) => e.id === eventId));
  if (!ev) return { ok: false, message: "Acara tidak ditemukan." };
  if (confirmName.trim() !== ev.name) return { ok: false, message: "Nama acara yang diketik tidak sama." };
  return done(await adminUnit(admin, () => m.deleteEvent(eventId, admin.name)), "Acara dihapus.");
}

/* =========================== Tamu =========================== */

const guestSchema = z
  .object({
    name: z.string().trim().min(2, "Nama tamu wajib diisi.").max(120),
    institution: z.string().trim().max(120).default(""),
    phone: z.string().trim().max(30).default(""),
    email: z.union([z.literal(""), z.email("Format email tidak valid.")]).default(""),
    categoryId: z.string().max(80).default(""),
    maxCompanions: z.coerce.number().int().min(0, "Minimal 0.").max(20, "Maksimal 20."),
    notes: z.string().trim().max(500).default(""),
  })
  .superRefine((v, ctx) => {
    if (v.phone && !normalizePhone(v.phone)) ctx.addIssue({ code: "custom", path: ["phone"], message: "Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890." });
  });

export type GuestFormValues = z.input<typeof guestSchema>;

function toGuestInput(v: z.output<typeof guestSchema>) {
  return {
    name: v.name,
    institution: v.institution || null,
    phone: normalizePhone(v.phone),
    email: v.email ? v.email.toLowerCase() : null,
    categoryId: v.categoryId || null,
    maxCompanions: v.maxCompanions,
    notes: v.notes || null,
  };
}

export async function addGuest(eventId: string, values: GuestFormValues): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = guestSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  return done(await adminUnit(admin, () => m.addGuest(eventId, toGuestInput(parsed.data), admin.name)), "Tamu ditambahkan.");
}

export async function updateGuest(guestId: string, values: GuestFormValues): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = guestSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  return done(await adminUnit(admin, () => m.updateGuest(guestId, toGuestInput(parsed.data), admin.name)), "Data tamu disimpan.");
}

export async function deleteGuest(guestId: string): Promise<Res> {
  const admin = await requireAdmin();
  return done(await adminUnit(admin, () => m.deleteGuest(id.parse(guestId), admin.name)), "Tamu dihapus.");
}

export async function regenerateGuestCode(guestId: string): Promise<Res<{ code: string }>> {
  const admin = await requireAdmin();
  return done(await adminUnit(admin, () => m.regenerateGuestCode(id.parse(guestId), admin.name)), "Kode baru dibuat. Link dan QR lama tidak berlaku lagi.");
}

export async function addCategory(eventId: string, name: string, color: CategoryColor): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(40), color: z.enum(["navy", "gold", "success", "info", "warning", "neutral"]) })
    .safeParse({ name, color });
  if (!parsed.success) return invalid(parsed.error);
  return done(await adminUnit(admin, () => m.addCategory(eventId, parsed.data.name, parsed.data.color)), "Kategori ditambahkan.");
}

const importRowSchema = z.object({
  name: z.string().max(200).default(""),
  institution: z.string().max(200).nullish(),
  phone: z.string().max(60).nullish(),
  email: z.string().max(200).nullish(),
  category: z.string().max(60).nullish(),
  companions: z.union([z.string().max(10), z.number()]).nullish(),
});

/** Langkah 1 impor: validasi di server terhadap data yang sudah ada (pratinjau, belum menyimpan). */
export async function previewGuestImport(eventId: string, rows: GuestRowInput[]): Promise<Res<{ rows: ValidatedRow[] }>> {
  const admin = await requireAdmin();
  const parsed = z.array(importRowSchema).max(5000, "Maksimal 5.000 baris per impor.").safeParse(rows);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Isi file tidak bisa dibaca." };
  const validated = await readAs(admin, () => {
    const d = db();
    const ev = d.events.find((e) => e.id === eventId);
    if (!ev) return null;
    const existing = d.guests.filter((g) => g.eventId === eventId);
    return validateGuestRows(parsed.data as GuestRowInput[], existing, ev.settings.defaultCompanions);
  });
  if (!validated) return { ok: false, message: "Acara tidak ditemukan." };
  return { ok: true, message: "Pratinjau siap.", data: { rows: validated } };
}

/** Langkah 1 (dari file): baca .xlsx/.csv di server, lalu validasi. Baris mentah dikembalikan untuk langkah 2. */
export async function parseGuestImportFile(eventId: string, formData: FormData): Promise<Res<{ raw: GuestRowInput[]; rows: ValidatedRow[] }>> {
  await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Pilih file .xlsx atau .csv terlebih dahulu." };
  if (file.size > 5 * 1024 * 1024) return { ok: false, message: "Ukuran file maksimal 5 MB." };
  const { parseGuestFile } = await import("@/lib/data/excel");
  const parsed = await parseGuestFile(file);
  if (!parsed.ok) return { ok: false, message: parsed.reason };
  const preview = await previewGuestImport(eventId, parsed.rows);
  if (!preview.ok || !preview.data) return { ok: false, message: preview.message };
  return { ok: true, message: "File terbaca.", data: { raw: parsed.rows, rows: preview.data.rows } };
}

/** Langkah 2 impor: validasi ulang di server lalu simpan baris yang valid saja. */
export async function commitGuestImport(eventId: string, rows: GuestRowInput[]): Promise<Res<{ imported: number }>> {
  const admin = await requireAdmin();
  const preview = await previewGuestImport(eventId, rows);
  if (!preview.ok || !preview.data) return { ok: false, message: preview.message };
  const validRows = preview.data.rows;
  const r = await adminUnit(admin, () => m.importGuests(eventId, validRows, admin.name));
  if (!r.ok) return { ok: false, message: r.reason };
  refresh();
  return { ok: true, message: `${r.data!.imported} tamu berhasil diimpor.`, data: r.data };
}

/* =========================== Check-in =========================== */

export async function cancelCheckin(checkinId: string): Promise<Res> {
  const admin = await requireAdmin();
  return done(await adminUnit(admin, () => m.cancelCheckin(id.parse(checkinId), admin.name)), "Check-in dibatalkan dan tercatat di log.");
}

/* =========================== Akses =========================== */

export async function createUsherAccess(eventId: string, label: string): Promise<Res<{ pin: string; link: string }>> {
  const admin = await requireAdmin();
  const parsed = z.string().trim().min(2, "Isi nama perangkat/pos, mis. Pintu Utama.").max(60).safeParse(label);
  if (!parsed.success) return invalid(parsed.error);
  const r = await adminUnit(admin, () => m.createUsherAccess(eventId, parsed.data, admin.name));
  if (!r.ok) return { ok: false, message: r.reason };
  refresh();
  // PIN dikirim ke browser hanya sekali di respons ini; yang tersimpan hanya hash-nya.
  return { ok: true, message: "Akses usher dibuat.", data: { pin: r.data!.pin, link: usherLink(r.data!.token) } };
}

export async function revokeUsherAccess(accessId: string): Promise<Res> {
  const admin = await requireAdmin();
  return done(await adminUnit(admin, () => m.revokeUsherAccess(id.parse(accessId), admin.name)), "Akses usher dicabut. Perangkat tidak bisa scan lagi.");
}

export async function createClientAccess(eventId: string): Promise<Res> {
  const admin = await requireAdmin();
  return done(await adminUnit(admin, () => m.createClientAccess(id.parse(eventId), admin.name)), "Link klien dibuat.");
}

export async function updateClientAccess(accessId: string, patch: { canDownload?: boolean; hidePhone?: boolean; revoke?: boolean }): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = z.object({ canDownload: z.boolean().optional(), hidePhone: z.boolean().optional(), revoke: z.boolean().optional() }).safeParse(patch);
  if (!parsed.success) return invalid(parsed.error);
  return done(await adminUnit(admin, () => m.updateClientAccess(id.parse(accessId), parsed.data, admin.name)), parsed.data.revoke ? "Link klien dicabut." : "Pengaturan link disimpan.");
}

/* =========================== Undangan =========================== */

const TEMPLATE_IDS = ["elegant-classic", "modern-minimalist", "floral-rustic", "formal-corporate", "adat-nusantara"] as const;

const invitationSchema = z.object({
  templateId: z.enum(TEMPLATE_IDS),
  paletteId: z.string().min(1).max(40),
  title: z.string().trim().max(80).default(""),
  hosts: z.string().trim().min(2, "Isi nama penyelenggara atau pasangan.").max(160),
  greeting: z.string().trim().max(1000).default(""),
  extraInfo: z.string().trim().max(1000).default(""),
  timezone: z.enum(TIMEZONES),
  rsvpDeadlineLocal: z.string().regex(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})?$/).default(""),
  sessions: z
    .array(z.object({ id: z.string().max(40), name: z.string().trim().min(2, "Isi nama sesi.").max(60), startsAtLocal: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Isi waktu sesi."), place: z.string().trim().max(120).default("") }))
    .min(1, "Minimal satu sesi acara.")
    .max(8),
  couple: z.array(z.object({ name: z.string().trim().max(80), detail: z.string().trim().max(160).default("") })).max(COUPLE_MAX).default([]),
  coverPhotoId: id.nullable().default(null),
  galleryPhotoIds: z.array(id).max(GALLERY_MAX, `Maksimal ${GALLERY_MAX} foto galeri.`).default([]),
  logoPhotoId: id.nullable().default(null),
  musicId: z.string().max(40).nullable().default(null),
  cultureId: z.string().max(20).nullable().default(null),
});

export type InvitationFormValues = z.input<typeof invitationSchema>;

export async function saveInvitation(eventId: string, values: InvitationFormValues): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = invitationSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  const content = {
    title: v.title,
    hosts: v.hosts,
    greeting: v.greeting,
    paletteId: v.paletteId,
    extraInfo: v.extraInfo,
    sessions: v.sessions.map((s) => ({ id: s.id, name: s.name, startsAt: fromLocalInput(s.startsAtLocal, v.timezone)!, place: s.place })),
    couple: v.couple.filter((c) => c.name),
    coverPhotoId: v.coverPhotoId,
    galleryPhotoIds: [...new Set(v.galleryPhotoIds)],
    logoPhotoId: v.logoPhotoId,
    musicId: v.musicId,
    cultureId: v.templateId === "adat-nusantara" ? v.cultureId : null,
  };
  // Aturan per template (templates/undangan/<id>/schema.ts): mis. corporate tanpa mempelai.
  const perTemplate = TEMPLATE_SCHEMAS[v.templateId].schema.safeParse(content);
  if (!perTemplate.success) return invalid(perTemplate.error);
  return done(
    await adminUnit(admin, () => m.saveInvitation(
      eventId,
      v.templateId as TemplateId,
      content,
      v.rsvpDeadlineLocal ? fromLocalInput(v.rsvpDeadlineLocal, v.timezone) : null,
      admin.name,
    )),
    "Isi undangan disimpan.",
  );
}

/** Hapus file musik latar acara (undangan yang memakainya kembali tanpa musik). */
export async function removeInvitationMusic(eventId: string, musicId: string): Promise<Res> {
  const admin = await requireAdmin();
  return done(await adminUnit(admin, () => removeEventMusic(id.parse(eventId), String(musicId).slice(0, 60), admin.name)), "File musik dihapus.");
}

export async function setInvitationPublished(eventId: string, published: boolean): Promise<Res> {
  const admin = await requireAdmin();
  return done(await adminUnit(admin, () => m.setInvitationPublished(id.parse(eventId), Boolean(published), admin.name)), published ? "Undangan diterbitkan." : "Undangan dikembalikan ke draf.");
}

/* =========================== Broadcast =========================== */

export async function sendBroadcast(input: { eventId: string; body: string; mode: "new" | "retry"; scheduledAtLocal?: string; timezone: string }): Promise<Res<{ queued: number; accepted: number; failed: number; scheduled: boolean }>> {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      eventId: id,
      body: z.string().trim().min(20, "Pesan terlalu pendek.").max(1000, "Pesan maksimal 1.000 karakter."),
      mode: z.enum(["new", "retry"]),
      scheduledAtLocal: z.string().regex(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})?$/).default(""),
      timezone: z.enum(TIMEZONES),
    })
    .safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  const scheduledAt = v.scheduledAtLocal ? fromLocalInput(v.scheduledAtLocal, v.timezone) : null;
  if (scheduledAt && Date.parse(scheduledAt) <= Date.now()) return { ok: false, message: "Waktu jadwal harus di masa depan.", fieldErrors: { scheduledAtLocal: "Pilih waktu di masa depan." } };
  const r = await adminUnit(admin, () => m.sendBroadcast(v.eventId, v.body, v.mode, scheduledAt, admin.name));
  if (!r.ok) return { ok: false, message: r.reason };
  refresh();
  const s = r.data!;
  return {
    ok: true,
    message: s.scheduled ? `Broadcast dijadwalkan untuk ${s.queued} tamu.` : `${s.accepted} pesan diterima penyedia${s.failed ? `, ${s.failed} gagal` : ""}.`,
    data: s,
  };
}

/* =========================== Paket & pengaturan =========================== */

const packageSchema = z.object({
  id: z.string().max(80).optional(),
  name: z.string().trim().min(3, "Nama paket minimal 3 karakter.").max(60),
  description: z.string().trim().max(300).default(""),
  maxInvites: z.coerce.number().int().min(1, "Minimal 1 undangan.").max(100_000),
  price: z.coerce.number().int().min(0, "Harga tidak boleh negatif.").max(1_000_000_000),
  features: z.array(z.string().trim().min(1).max(120)).max(20),
  isActive: z.boolean(),
  isRecommended: z.boolean(),
});

export type PackageFormValues = z.input<typeof packageSchema>;

export async function savePackage(values: PackageFormValues): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = packageSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  return done(await store.savePackage(parsed.data, admin), "Paket disimpan.");
}

const settingsSchema = z
  .object({
    vendorName: z.string().trim().min(2).max(80),
    vendorAddress: z.string().trim().max(240).default(""),
    vendorNpwp: z.string().trim().max(30).regex(/^[0-9.\-\s]*$/, "NPWP hanya berisi angka, titik, dan tanda hubung.").default(""),
    adminName: z.string().trim().min(2, "Isi nama admin.").max(80),
    adminEmail: z.email("Format email tidak valid."),
    contactWhatsapp: z.string().trim().max(30),
    qrisMerchantName: z.string().trim().max(80).default(""),
    bankAccounts: z.array(z.object({ bank: z.string().trim().min(2, "Isi nama bank.").max(40), number: z.string().trim().min(4, "Isi nomor rekening.").max(40), holder: z.string().trim().min(2, "Isi nama pemilik.").max(80) })).max(5),
  })
  .superRefine((v, ctx) => {
    if (!normalizePhone(v.contactWhatsapp)) ctx.addIssue({ code: "custom", path: ["contactWhatsapp"], message: "Nomor WhatsApp tidak valid." });
  });

export type SettingsFormValues = z.input<typeof settingsSchema>;

export async function saveSettings(values: SettingsFormValues): Promise<Res> {
  const admin = await requireAdmin();
  const parsed = settingsSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  return done(await store.saveVendorSettings({ ...parsed.data, contactWhatsapp: normalizePhone(parsed.data.contactWhatsapp)! }, admin), "Pengaturan disimpan.");
}

export async function resetDemoData(): Promise<Res> {
  await requireAdmin();
  // Data sungguhan di Supabase TIDAK PERNAH dihapus dari tombol ini.
  if (supabaseStoreEnabled()) return { ok: false, message: "Reset hanya tersedia di mode DEMO." };
  const { resetDb } = await import("@/lib/data/mock-db");
  resetDb();
  refresh();
  return { ok: true, message: "Data DEMO dikembalikan ke awal." };
}
