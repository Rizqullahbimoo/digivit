import "server-only";
import { DEFAULT_CULTURE, isCultureId } from "@/templates/undangan/adat-nusantara/cultures";
import { generateAccessToken, generateGuestCode, generateInvitationSlug, generatePin, hashPin } from "@/lib/domain/codes";
import { EMPTY_CONTENT_EXTRAS, GALLERY_MAX, invalidPhotoRefs } from "@/lib/domain/invitation";
import { getTemplate, resolvePalette } from "@/lib/domain/templates";
import { MUSIC_TRACKS } from "@/config/music";
import { endOfLocalDay } from "@/lib/domain/dates";
import type { ValidatedRow } from "@/lib/domain/guests";
import { ACTION_TARGET, broadcastEligibility, dpResolutionOnStop, formatOrderNumber, guardAdminAction, guardDpReview, type AdminOrderAction, type StoppedBy } from "@/lib/domain/orders";
import { dpDueAt } from "@/lib/domain/client-portal";
import { computeDp, derivePaymentStatus, settlementDueDates } from "@/lib/domain/payments";
import { normalizePhone } from "@/lib/domain/phone";
import { DEFAULT_RULES, EMPTY_PACE } from "@/lib/domain/send-queue";
import type {
  Broadcast,
  BroadcastRecipient,
  CategoryColor,
  DigivitEvent,
  EventSettings,
  EventType,
  Guest,
  InvitationContent,
  Order,
  Package,
  Payment,
  TemplateId,
  VendorSettings,
} from "@/lib/domain/types";
import type { EventTimezone } from "@/lib/format";
import { fillMessage, getMessagingService } from "@/lib/messaging";
import { formatDate, formatTime } from "@/lib/format";
import { guestLink } from "@/lib/links";
import type { OrderStatus } from "@/lib/status";
import { db } from "./mock-db";
import { syncGuestToQueue } from "./send-queue";

/**
 * Operasi tulis untuk basis data DEMO. Logika bisnis ada di lib/domain;
 * di sini hanya penerapannya pada penyimpanan. Saat Supabase dipasang,
 * fungsi-fungsi ini diganti query/RPC dengan aturan yang sama.
 */

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; reason: string };

let seq = 0;
export const newId = (p: string) => `${p}_${Date.now().toString(36)}${(++seq).toString(36)}`;
export const now = () => new Date().toISOString();

export function audit(p: { eventId?: string | null; orderId?: string | null; actor: string; action: string; summary: string }) {
  db().audit.push({ id: newId("aud"), eventId: p.eventId ?? null, orderId: p.orderId ?? null, actor: p.actor, action: p.action, summary: p.summary, createdAt: now() });
}

export function setOrderStatus(order: Order, to: OrderStatus, actor: "admin" | "klien" | "sistem", note: string | null) {
  db().orderLogs.push({ id: newId("log"), orderId: order.id, fromStatus: order.status, toStatus: to, actor, note, createdAt: now() });
  order.status = to;
  order.updatedAt = now();
}

/* =========================== Pesanan =========================== */

export function markOrderSeen(orderId: string) {
  const o = db().orders.find((x) => x.id === orderId);
  if (o) o.isNew = false;
}

export function applyOrderAction(orderId: string, action: AdminOrderAction, note: string, adminName: string, stoppedBy?: StoppedBy): Result<{ eventId?: string }> {
  const d = db();
  const order = d.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, reason: "Pesanan tidak ditemukan." };
  const guard = guardAdminAction(order, action, note, stoppedBy);
  if (!guard.ok) return { ok: false, reason: guard.reason };

  if (action === "send_preview") {
    const inv = order.eventId ? d.invitations.find((i) => i.eventId === order.eventId) : null;
    if (!inv) return { ok: false, reason: "Undangan belum dibuat. Siapkan undangan di halaman acara terlebih dahulu." };
  }

  const cleanNote = note.trim() || null;
  setOrderStatus(order, ACTION_TARGET[action], "admin", cleanNote);
  order.isNew = false;

  let eventId: string | undefined;
  if (action === "approve" && !order.eventId) {
    eventId = createEventFromOrder(order).id;
  }
  if (action === "record_client_approval") order.previewApprovedAt = now();
  if (action === "reject" || action === "cancel") stopOrder(order, action, action === "reject" ? "vendor" : stoppedBy!, cleanNote ?? "");

  audit({ orderId, eventId: order.eventId, actor: adminName, action: `order_${action}`, summary: `Status pesanan ${order.orderNumber} → ${ACTION_TARGET[action]}${cleanNote ? ` (${cleanNote})` : ""}.` });
  return { ok: true, data: { eventId } };
}

/**
 * Pesanan dihentikan: catat nasib DP (keputusan founder 2026-12-03) dan tutup tagihan
 * yang belum dibayar. Bukti QRIS yang masih menunggu verifikasi dibiarkan agar admin
 * tetap memeriksa apakah dana sudah masuk.
 */
export function stopOrder(order: Order, action: "reject" | "cancel", by: StoppedBy, note: string) {
  const d = db();
  order.stoppedBy = by;
  order.dpResolution = dpResolutionOnStop(order, action, by);
  if (order.dpResolution === "forfeited") {
    order.dpResolutionNote = `Dibatalkan klien: ${note}`;
    order.dpResolvedBy = "Sistem";
    order.dpResolvedAt = now();
  }
  for (const p of d.payments.filter((x) => x.orderId === order.id && x.status === "pending")) {
    p.status = "expired";
    const inv = d.invoices.find((i) => i.paymentId === p.id);
    if (inv && inv.status === "unpaid") inv.status = "void";
  }
}

/** Admin memutuskan DP pesanan yang dihentikan pihak Digivit. Pengembalian dana dilakukan manual di luar sistem. */
export function resolveDp(orderId: string, decision: "refund" | "forfeit", note: string, adminName: string): Result {
  const d = db();
  const order = d.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, reason: "Pesanan tidak ditemukan." };
  const guard = guardDpReview(order, decision, note);
  if (!guard.ok) return { ok: false, reason: guard.reason };
  order.dpResolution = decision === "refund" ? "refunded" : "forfeited";
  order.dpResolutionNote = note.trim() || null;
  order.dpResolvedBy = adminName;
  order.dpResolvedAt = now();
  order.updatedAt = now();
  if (decision === "refund") {
    const dp = d.payments.find((p) => p.orderId === order.id && p.type === "dp" && p.status === "paid");
    if (dp) dp.status = "refunded";
  }
  audit({
    orderId,
    eventId: order.eventId,
    actor: adminName,
    action: decision === "refund" ? "dp_refunded" : "dp_forfeited",
    summary: `DP ${order.orderNumber} ${decision === "refund" ? "dikembalikan penuh" : "dinyatakan hangus"}${note.trim() ? `: ${note.trim()}` : ""}.`,
  });
  return { ok: true };
}

export type AdminOrderInput = {
  client: { existingId: string | null; name: string; phone: string; email: string; institution: string | null };
  packageId: string;
  eventDetails: Order["eventDetails"];
  requestedTemplateId: TemplateId | null;
  termsConfirmed: true;
  dpMethod: "gateway" | "qris_static";
};

/**
 * F-ORD-09: admin membuat pesanan atas nama klien. Alurnya sama dengan form klien
 * (PRD 4.3): form terkirim → Menunggu DP, tagihan & invoice DP dibuat. Status bergerak
 * ke Menunggu verifikasi hanya saat DP masuk (webhook) atau bukti QRIS diunggah.
 */
export function createOrderByAdmin(input: AdminOrderInput, adminName: string): Result<{ orderId: string }> {
  const d = db();
  const pkg = d.packages.find((p) => p.id === input.packageId && p.isActive);
  if (!pkg) return { ok: false, reason: "Paket tidak tersedia." };

  let client = input.client.existingId ? d.clients.find((c) => c.id === input.client.existingId) : undefined;
  if (input.client.existingId && !client) return { ok: false, reason: "Klien tidak ditemukan." };
  if (!client) {
    client = { id: newId("cli"), vendorId: d.vendorId, name: input.client.name, phone: input.client.phone, email: input.client.email, institution: input.client.institution, passwordHash: null, createdAt: now() };
    d.clients.push(client);
  }

  const t = new Date();
  d.seq.order += 1;
  const order: Order = {
    id: newId("order"),
    orderNumber: formatOrderNumber(t, d.seq.order),
    vendorId: d.vendorId,
    clientId: client.id,
    packageId: pkg.id,
    packageSnapshot: { id: pkg.id, name: pkg.name, maxInvites: pkg.maxInvites, features: pkg.features, price: pkg.price },
    totalAmount: pkg.price,
    dpAmount: computeDp(pkg.price),
    eventDetails: input.eventDetails,
    requestedTemplateId: input.requestedTemplateId,
    requestedCultureId: null,
    musicRequest: null,
    draftGuests: [],
    status: "draft",
    paymentStatus: "unpaid",
    resultsLocked: false,
    eventId: null,
    cancellationTermsAcceptedAt: now(),
    previewApprovedAt: null,
    previewRevisionCount: 0,
    wa: { templateId: null, text: "", status: "none", note: null, submittedAt: null, approvedAt: null, approvedBy: null },
    // Pesanan dibuat admin: klausul 7.4 disetujui di luar sistem (dicatat saat klien menautkan WhatsApp).
    waClauseAcceptedAt: null,
    waClauseRecord: null,
    adminNotes: `Dibuat oleh ${adminName} atas nama klien.`,
    isNew: false,
    createdBy: "admin",
    stoppedBy: null,
    dpResolution: null,
    dpResolutionNote: null,
    dpResolvedBy: null,
    dpResolvedAt: null,
    createdAt: now(),
    updatedAt: now(),
  };
  d.orders.push(order);
  d.orderLogs.push({ id: newId("log"), orderId: order.id, fromStatus: null, toStatus: "draft", actor: "admin", note: "Dibuat admin atas nama klien.", createdAt: now() });
  setOrderStatus(order, "awaiting_dp", "sistem", "Form terkirim, tagihan DP dibuat.");

  // Tagihan & invoice DP (PRD 4.4). Batas bayar DP 2 × 24 jam (keputusan founder 2026-12-04).
  createDpBill(order, input.dpMethod, t);

  audit({ orderId: order.id, actor: adminName, action: "order_created_by_admin", summary: `Pesanan ${order.orderNumber} dibuat atas nama ${client.name}.` });
  return { ok: true, data: { orderId: order.id } };
}

/** Tagihan + invoice DP saat form terkirim (PRD 4.4). Batas bayar 2 × 24 jam (keputusan founder 2026-12-04). */
export function createDpBill(order: Order, method: Payment["method"], submittedAt: Date) {
  const due = dpDueAt(submittedAt);
  const payId = newId("pay");
  db().payments.push({ id: payId, orderId: order.id, type: "dp", method, amount: order.dpAmount, dueAt: due, finalDueAt: null, proofUploaded: false, gatewayRef: null, status: "pending", rejectionReason: null, confirmedBy: null, confirmedAt: null, createdAt: now() });
  issueInvoice(order, payId, "dp", order.dpAmount, due);
}

/**
 * Invoice terbit sekali dan tidak diubah (skill invoice-pdf). Nomor berurutan dari counter
 * DEMO; di Supabase dari sequence database. Format INV/DGV/YYYY/MM/NNNN = [Asumsi] PRD.
 */
export function issueInvoice(order: Order, paymentId: string, type: "dp" | "settlement", amount: number, dueAt: string) {
  const d = db();
  const t = new Date();
  d.seq.invoice += 1;
  d.invoices.push({ id: newId("inv"), invoiceNumber: `INV/DGV/${t.getUTCFullYear()}/${String(t.getUTCMonth() + 1).padStart(2, "0")}/${String(d.seq.invoice).padStart(4, "0")}`, orderId: order.id, paymentId, type, amount, dueAt, status: "unpaid", issuedAt: now(), paidAt: null });
}

/** PRD US-A13 / F-ORD-06: pesanan disetujui → acara & daftar tamu dibuat otomatis. */
function createEventFromOrder(order: Order) {
  const d = db();
  const client = d.clients.find((c) => c.id === order.clientId)!;
  const ev = insertEvent({
    name: order.eventDetails.name,
    type: order.eventDetails.type,
    startsAt: order.eventDetails.startsAt,
    endsAt: null,
    timezone: order.eventDetails.timezone,
    venueName: order.eventDetails.venueName,
    venueAddress: order.eventDetails.venueAddress,
    mapUrl: order.eventDetails.mapUrl,
    clientName: client.name,
    clientContact: client.phone,
    settings: { defaultCompanions: order.eventDetails.type === "wedding" ? 1 : 0, walkinPhotoRequired: false, selfWalkinEnabled: true },
  });
  ev.orderId = order.id;
  ev.status = "active";
  order.eventId = ev.id;

  const cats = new Map<string, string>();
  for (const g of order.draftGuests) {
    let catId: string | null = null;
    if (g.category) {
      if (!cats.has(g.category)) {
        const id = newId("cat");
        d.categories.push({ id, eventId: ev.id, name: g.category, color: "neutral" });
        cats.set(g.category, id);
      }
      catId = cats.get(g.category)!;
    }
    insertGuest(ev.id, { name: g.name, institution: g.institution, phone: normalizePhone(g.phone), email: null, categoryId: catId, maxCompanions: ev.settings.defaultCompanions, notes: g.phone && !normalizePhone(g.phone) ? `Nomor asli tidak valid: ${g.phone}` : null });
  }

  // F-INV-07: isi undangan otomatis dari form pemesanan (nama, jadwal, lokasi, foto).
  const photos = d.orderPhotos.filter((p) => p.orderId === order.id).map((p) => p.id);
  const wedding = order.eventDetails.type === "wedding";
  const adatCulture = order.requestedTemplateId === "adat-nusantara" ? (isCultureId(order.requestedCultureId) ? order.requestedCultureId : DEFAULT_CULTURE) : null;
  const extra = (order.eventDetails.sessions ?? []).map((x, i) => ({ id: `s${i + 2}`, name: x.name, startsAt: x.startsAt, place: x.place || order.eventDetails.venueName }));
  d.invitations.push({
    id: newId("ivt"),
    eventId: ev.id,
    slug: generateInvitationSlug(order.eventDetails.name),
    templateId: order.requestedTemplateId ?? "elegant-classic",
    content: {
      title: wedding ? "The Wedding of" : "Undangan",
      hosts: order.eventDetails.name,
      greeting: "",
      paletteId: resolvePalette(getTemplate(order.requestedTemplateId ?? "elegant-classic"), "", adatCulture).id,
      sessions: [{ id: "s1", name: wedding ? "Akad" : "Acara", startsAt: order.eventDetails.startsAt, place: order.eventDetails.venueName }, ...extra],
      extraInfo: order.eventDetails.notes ?? "",
      ...EMPTY_CONTENT_EXTRAS,
      coverPhotoId: photos[0] ?? null,
      galleryPhotoIds: photos.slice(1, 1 + GALLERY_MAX),
      cultureId: adatCulture,
      // Musik diisi admin setelah mengunggah file (bila klien meminta musik).
      musicId: null,
    },
    rsvpDeadline: null,
    status: "draft",
    publishedAt: null,
    updatedAt: now(),
  });
  return ev;
}

/* =========================== Pembayaran =========================== */

/**
 * Verifikasi manual pembayaran QRIS statis oleh admin (PRD 4.4, US-A14).
 * Pembayaran gateway TIDAK bisa diubah dari sini — hanya dari webhook bertanda tangan valid.
 */
export function verifyQrisPayment(paymentId: string, decision: "approve" | "reject", reason: string, adminName: string): Result {
  const d = db();
  const p = d.payments.find((x) => x.id === paymentId);
  if (!p) return { ok: false, reason: "Pembayaran tidak ditemukan." };
  if (p.method !== "qris_static") return { ok: false, reason: "Pembayaran gateway diverifikasi otomatis oleh sistem, bukan manual." };
  if (p.status !== "awaiting_verification") return { ok: false, reason: "Pembayaran ini tidak sedang menunggu verifikasi." };
  if (decision === "reject" && reason.trim().length < 5) return { ok: false, reason: "Alasan penolakan wajib diisi." };

  const order = d.orders.find((o) => o.id === p.orderId)!;
  const label = p.type === "dp" ? "DP" : "pelunasan";

  if (decision === "reject") {
    p.status = "rejected";
    p.rejectionReason = reason.trim();
    p.confirmedBy = adminName;
    p.confirmedAt = now();
    audit({ orderId: order.id, eventId: order.eventId, actor: adminName, action: "payment_rejected", summary: `Bukti ${label} ${order.orderNumber} ditolak: ${reason.trim()}` });
    return { ok: true };
  }

  // Tanggal bayar = saat klien mengunggah bukti (perkiraan terbaik waktu transfer QRIS).
  const proofAt = d.paymentProofs.find((x) => x.paymentId === p.id)?.createdAt ?? null;
  markPaymentPaid(p, adminName, proofAt);
  audit({ orderId: order.id, eventId: order.eventId, actor: adminName, action: "payment_verified", summary: `Pembayaran ${label} ${order.orderNumber} diverifikasi manual (QRIS statis).` });
  return { ok: true };
}

/**
 * Tagihan terbayar — dipanggil HANYA dari verifikasi admin (QRIS statis) atau notifikasi
 * gateway bertanda tangan valid. Aturan PRD 4.4: invoice lunas, status pembayaran diturunkan
 * ulang, DP → tagihan pelunasan terbit, lunas → hasil buku tamu dibuka.
 */
export function markPaymentPaid(p: Payment, confirmedBy: string, paidAt?: string | null) {
  const d = db();
  const order = d.orders.find((o) => o.id === p.orderId)!;
  p.status = "paid";
  p.confirmedBy = confirmedBy;
  p.confirmedAt = now();
  // Invoice langsung lunas, dengan tanggal bayar SEBENARNYA (waktu settlement gateway / unggah
  // bukti QRIS), bukan waktu dikonfirmasi. Pelunasan lebih awal dari H-1 boleh (founder 2026-12-05).
  const invoice = d.invoices.find((i) => i.paymentId === p.id);
  if (invoice) {
    invoice.status = "paid";
    invoice.paidAt = paidAt ?? now();
  }
  order.paymentStatus = derivePaymentStatus(d.payments.filter((x) => x.orderId === order.id));
  order.updatedAt = now();

  // DP masuk lewat gateway: Menunggu DP → Menunggu verifikasi (PRD 4.3). QRIS sudah pindah saat bukti diunggah.
  if (p.type === "dp" && order.status === "awaiting_dp") setOrderStatus(order, "awaiting_verification", "sistem", "DP terverifikasi otomatis lewat payment gateway.");
  // Setelah DP terverifikasi: buat tagihan & invoice pelunasan (PRD 4.4).
  if (p.type === "dp" && !d.payments.some((x) => x.orderId === order.id && x.type === "settlement")) {
    createSettlementBill(order);
  }
  // Pelunasan terverifikasi: hasil buku tamu dibuka (Hasil ditahan → Selesai).
  if (order.paymentStatus === "paid") {
    order.resultsLocked = false;
    if (order.status === "results_held") setOrderStatus(order, "completed", "sistem", "Pelunasan terverifikasi, hasil buku tamu dibuka.");
  }
}

function createSettlementBill(order: Order) {
  const d = db();
  const due = settlementDueDates(order.eventDetails.startsAt, order.eventDetails.timezone);
  const payId = newId("pay");
  d.payments.push({ id: payId, orderId: order.id, type: "settlement", method: "gateway", amount: order.totalAmount - order.dpAmount, dueAt: due.dueAt, finalDueAt: due.finalDueAt, proofUploaded: false, gatewayRef: null, status: "pending", rejectionReason: null, confirmedBy: null, confirmedAt: null, createdAt: now() });
  issueInvoice(order, payId, "settlement", order.totalAmount - order.dpAmount, due.dueAt);
}

/* =========================== Acara =========================== */

export type EventInput = {
  name: string;
  type: EventType;
  startsAt: string;
  endsAt: string | null;
  timezone: EventTimezone;
  venueName: string;
  venueAddress: string;
  mapUrl: string;
  clientName: string;
  clientContact: string;
  settings: EventSettings;
};

function insertEvent(input: EventInput): DigivitEvent {
  const d = db();
  const ev: DigivitEvent = { id: newId("evt"), vendorId: d.vendorId, orderId: null, ...input, status: "draft", noticeOpening: "neutral", walkinToken: generateAccessToken(), createdAt: now(), updatedAt: now() };
  d.events.push(ev);
  return ev;
}

export function createEvent(input: EventInput, adminName: string) {
  const ev = insertEvent(input);
  const cats: [string, CategoryColor][] = [["VIP", "gold"], ["Keluarga", "navy"], ["Undangan Umum", "neutral"]];
  cats.forEach(([name, color]) => db().categories.push({ id: newId("cat"), eventId: ev.id, name, color }));
  audit({ eventId: ev.id, actor: adminName, action: "event_created", summary: `Acara "${ev.name}" dibuat.` });
  return ev;
}

export function updateEvent(id: string, input: EventInput, adminName: string): Result {
  const ev = db().events.find((e) => e.id === id);
  if (!ev) return { ok: false, reason: "Acara tidak ditemukan." };
  Object.assign(ev, input, { updatedAt: now() });
  audit({ eventId: id, actor: adminName, action: "event_updated", summary: `Detail acara "${ev.name}" diperbarui.` });
  return { ok: true };
}

export function setEventStatus(id: string, status: DigivitEvent["status"], adminName: string): Result {
  const ev = db().events.find((e) => e.id === id);
  if (!ev) return { ok: false, reason: "Acara tidak ditemukan." };
  ev.status = status;
  ev.updatedAt = now();
  audit({ eventId: id, actor: adminName, action: "event_status", summary: `Status acara "${ev.name}" → ${status}.` });
  return { ok: true };
}

export function deleteEvent(id: string, adminName: string): Result {
  const d = db();
  const ev = d.events.find((e) => e.id === id);
  if (!ev) return { ok: false, reason: "Acara tidak ditemukan." };
  if (ev.orderId) return { ok: false, reason: "Acara dari pesanan tidak bisa dihapus. Arsipkan acara atau batalkan pesanannya." };
  const guestIds = new Set(d.guests.filter((g) => g.eventId === id).map((g) => g.id));
  d.events = d.events.filter((e) => e.id !== id);
  d.guests = d.guests.filter((g) => g.eventId !== id);
  d.categories = d.categories.filter((c) => c.eventId !== id);
  d.checkins = d.checkins.filter((c) => c.eventId !== id);
  d.rsvps = d.rsvps.filter((r) => !guestIds.has(r.guestId));
  d.ushers = d.ushers.filter((u) => u.eventId !== id);
  d.clientAccess = d.clientAccess.filter((c) => c.eventId !== id);
  d.invitations = d.invitations.filter((i) => i.eventId !== id);
  audit({ eventId: null, actor: adminName, action: "event_deleted", summary: `Acara "${ev.name}" dihapus beserta ${guestIds.size} tamu.` });
  return { ok: true };
}

/* =========================== Tamu =========================== */

export type GuestInput = Pick<Guest, "name" | "institution" | "phone" | "email" | "categoryId" | "maxCompanions" | "notes">;

export function insertGuest(eventId: string, g: GuestInput, source: Guest["source"] = "invited") {
  const d = db();
  let code = generateGuestCode();
  while (d.guests.some((x) => x.code === code)) code = generateGuestCode();
  const guest: Guest = { id: newId("gst"), eventId, code, source, consentAt: null, photoId: null, createdAt: now(), updatedAt: now(), ...g };
  d.guests.push(guest);
  d.rsvps.push({ guestId: guest.id, status: "pending", companions: 0, respondedAt: null, message: null });
  syncGuestToQueue(guest.id, "insert"); // F-WAQ-20: tamu susulan masuk Antrian Kirim
  return guest;
}

function duplicateContact(eventId: string, phone: string | null, email: string | null, exceptId?: string) {
  return db().guests.some(
    (g) => g.eventId === eventId && g.id !== exceptId && ((phone && g.phone === phone) || (email && g.email === email)),
  );
}

export function addGuest(eventId: string, g: GuestInput, adminName: string): Result {
  if (!db().events.some((e) => e.id === eventId)) return { ok: false, reason: "Acara tidak ditemukan." };
  if (duplicateContact(eventId, g.phone, g.email)) return { ok: false, reason: "Nomor WhatsApp atau email sudah dipakai tamu lain di acara ini." };
  const guest = insertGuest(eventId, g);
  audit({ eventId, actor: adminName, action: "guest_added", summary: `Tamu "${guest.name}" ditambahkan.` });
  return { ok: true };
}

export function updateGuest(guestId: string, g: GuestInput, adminName: string): Result {
  const guest = db().guests.find((x) => x.id === guestId);
  if (!guest) return { ok: false, reason: "Tamu tidak ditemukan." };
  if (duplicateContact(guest.eventId, g.phone, g.email, guestId)) return { ok: false, reason: "Nomor WhatsApp atau email sudah dipakai tamu lain di acara ini." };
  Object.assign(guest, g, { updatedAt: now() });
  syncGuestToQueue(guest.id, "update");
  audit({ eventId: guest.eventId, actor: adminName, action: "guest_updated", summary: `Data tamu "${guest.name}" diperbarui.` });
  return { ok: true };
}

export function deleteGuest(guestId: string, adminName: string): Result {
  const d = db();
  const guest = d.guests.find((x) => x.id === guestId);
  if (!guest) return { ok: false, reason: "Tamu tidak ditemukan." };
  const checkedIn = d.checkins.some((c) => c.guestId === guestId && c.status === "valid");
  d.guests = d.guests.filter((x) => x.id !== guestId);
  d.rsvps = d.rsvps.filter((r) => r.guestId !== guestId);
  d.checkins = d.checkins.filter((c) => c.guestId !== guestId);
  syncGuestToQueue(guestId, "delete");
  audit({ eventId: guest.eventId, actor: adminName, action: "delete_guest", summary: `Tamu "${guest.name}" dihapus${checkedIn ? " (sudah check-in)" : ""}.` });
  return { ok: true };
}

/** PRD US-A05: kode lama langsung tidak berlaku. */
export function regenerateGuestCode(guestId: string, adminName: string): Result<{ code: string }> {
  const d = db();
  const guest = d.guests.find((x) => x.id === guestId);
  if (!guest) return { ok: false, reason: "Tamu tidak ditemukan." };
  let code = generateGuestCode();
  while (d.guests.some((x) => x.code === code)) code = generateGuestCode();
  guest.code = code;
  guest.updatedAt = now();
  audit({ eventId: guest.eventId, actor: adminName, action: "regenerate_code", summary: `Kode undangan "${guest.name}" dibuat ulang; link & QR lama tidak berlaku.` });
  return { ok: true, data: { code } };
}

export function addCategory(eventId: string, name: string, color: CategoryColor): Result {
  const d = db();
  if (d.categories.some((c) => c.eventId === eventId && c.name.toLowerCase() === name.toLowerCase())) return { ok: false, reason: "Kategori dengan nama ini sudah ada." };
  d.categories.push({ id: newId("cat"), eventId, name, color });
  return { ok: true };
}

export function importGuests(eventId: string, rows: ValidatedRow[], adminName: string): Result<{ imported: number }> {
  const d = db();
  const ev = d.events.find((e) => e.id === eventId);
  if (!ev) return { ok: false, reason: "Acara tidak ditemukan." };
  let imported = 0;
  for (const r of rows) {
    if (r.errors.length) continue;
    if (duplicateContact(eventId, r.phone, r.email)) continue;
    let categoryId: string | null = null;
    if (r.category) {
      let cat = d.categories.find((c) => c.eventId === eventId && c.name.toLowerCase() === r.category!.toLowerCase());
      if (!cat) {
        cat = { id: newId("cat"), eventId, name: r.category, color: "neutral" };
        d.categories.push(cat);
      }
      categoryId = cat.id;
    }
    insertGuest(eventId, { name: r.name, institution: r.institution, phone: r.phone, email: r.email, categoryId, maxCompanions: r.companions, notes: null });
    imported++;
  }
  audit({ eventId, actor: adminName, action: "guests_imported", summary: `${imported} tamu diimpor dari file.` });
  return { ok: true, data: { imported } };
}

/* =========================== Check-in =========================== */

/** PRD F-CHK-06: batalkan check-in oleh admin, tercatat di log. */
export function cancelCheckin(checkinId: string, adminName: string): Result {
  const d = db();
  const c = d.checkins.find((x) => x.id === checkinId);
  if (!c) return { ok: false, reason: "Data check-in tidak ditemukan." };
  if (c.status !== "valid") return { ok: false, reason: "Hanya check-in yang sah yang bisa dibatalkan." };
  c.status = "cancelled";
  c.cancelledBy = adminName;
  c.cancelledAt = now();
  const guest = d.guests.find((g) => g.id === c.guestId);
  audit({ eventId: c.eventId, actor: adminName, action: "cancel_checkin", summary: `Check-in "${guest?.name ?? "tamu"}" dibatalkan.` });
  return { ok: true };
}

/* =========================== Akses usher & klien =========================== */

/**
 * PRD US-A08: link + PIN per acara, berlaku H-1 s.d. H+1 [Asumsi PRD].
 * PIN hanya dikembalikan sekali; yang disimpan hanya hash-nya.
 */
export function createUsherAccess(eventId: string, label: string, adminName: string): Result<{ pin: string; token: string }> {
  const d = db();
  const ev = d.events.find((e) => e.id === eventId);
  if (!ev) return { ok: false, reason: "Acara tidak ditemukan." };
  const pin = generatePin(6);
  const token = generateAccessToken();
  d.ushers.push({ id: newId("ush"), eventId, label, token, pinHash: hashPin(pin), validFrom: endOfLocalDay(ev.startsAt, ev.timezone, -2), validUntil: endOfLocalDay(ev.startsAt, ev.timezone, 1), revokedAt: null, createdAt: now() });
  audit({ eventId, actor: adminName, action: "usher_created", summary: `Akses usher "${label}" dibuat.` });
  return { ok: true, data: { pin, token } };
}

export function revokeUsherAccess(id: string, adminName: string): Result {
  const u = db().ushers.find((x) => x.id === id);
  if (!u) return { ok: false, reason: "Akses tidak ditemukan." };
  if (u.revokedAt) return { ok: false, reason: "Akses ini sudah dicabut." };
  u.revokedAt = now();
  audit({ eventId: u.eventId, actor: adminName, action: "revoke_access", summary: `Akses usher "${u.label}" dicabut.` });
  return { ok: true };
}

export function createClientAccess(eventId: string, adminName: string): Result {
  const d = db();
  d.clientAccess.filter((c) => c.eventId === eventId && !c.revokedAt).forEach((c) => (c.revokedAt = now()));
  d.clientAccess.push({ id: newId("cla"), eventId, token: generateAccessToken(), canDownload: true, hidePhone: true, revokedAt: null, createdAt: now() });
  audit({ eventId, actor: adminName, action: "client_link_created", summary: "Link pantau klien dibuat (link lama dicabut)." });
  return { ok: true };
}

export function updateClientAccess(id: string, patch: { canDownload?: boolean; hidePhone?: boolean; revoke?: boolean }, adminName: string): Result {
  const c = db().clientAccess.find((x) => x.id === id);
  if (!c) return { ok: false, reason: "Link tidak ditemukan." };
  if (patch.canDownload !== undefined) c.canDownload = patch.canDownload;
  if (patch.hidePhone !== undefined) c.hidePhone = patch.hidePhone;
  if (patch.revoke) c.revokedAt = now();
  audit({ eventId: c.eventId, actor: adminName, action: patch.revoke ? "revoke_access" : "client_link_updated", summary: patch.revoke ? "Link pantau klien dicabut." : "Pengaturan link klien diperbarui." });
  return { ok: true };
}

/* =========================== Undangan =========================== */

export function saveInvitation(eventId: string, templateId: TemplateId, content: InvitationContent, rsvpDeadline: string | null, adminName: string): Result {
  const d = db();
  const event = d.events.find((e) => e.id === eventId);
  if (!event) return { ok: false, reason: "Acara tidak ditemukan." };
  // Foto undangan hanya dari unggahan pesanan acara ini (bukan id foto pesanan lain).
  const allowed = new Set(d.orderPhotos.filter((p) => event.orderId && p.orderId === event.orderId).map((p) => p.id));
  if (invalidPhotoRefs(content, allowed).length) return { ok: false, reason: "Foto tidak ditemukan pada pesanan ini." };
  // Musik: file unggahan untuk acara ini, atau lagu DEMO bawaan.
  if (content.musicId && !MUSIC_TRACKS.some((t) => t.id === content.musicId) && !d.invitationMusic.some((f) => f.id === content.musicId && f.eventId === eventId))
    return { ok: false, reason: "Musik tidak tersedia." };
  const tpl = getTemplate(templateId);
  const cultureId = templateId === "adat-nusantara" ? (isCultureId(content.cultureId) ? content.cultureId : DEFAULT_CULTURE) : null;
  content = { ...content, cultureId, paletteId: resolvePalette(tpl, content.paletteId, cultureId).id };
  let inv = d.invitations.find((i) => i.eventId === eventId);
  if (!inv) {
    const ev = d.events.find((e) => e.id === eventId);
    inv = { id: newId("ivt"), eventId, slug: generateInvitationSlug(ev?.name ?? "undangan"), templateId, content, rsvpDeadline, status: "draft", publishedAt: null, updatedAt: now() };
    d.invitations.push(inv);
  } else {
    Object.assign(inv, { templateId, content, rsvpDeadline, updatedAt: now() });
  }
  audit({ eventId, actor: adminName, action: "invitation_saved", summary: "Isi undangan disimpan." });
  return { ok: true };
}

export function setInvitationPublished(eventId: string, published: boolean, adminName: string): Result {
  const inv = db().invitations.find((i) => i.eventId === eventId);
  if (!inv) return { ok: false, reason: "Undangan belum dibuat." };
  inv.status = published ? "published" : "draft";
  inv.publishedAt = published ? now() : null;
  audit({ eventId, actor: adminName, action: published ? "invitation_published" : "invitation_unpublished", summary: published ? "Undangan diterbitkan." : "Undangan dikembalikan ke draf." });
  return { ok: true };
}

/* =========================== Broadcast =========================== */

/**
 * BACKLOG (kanal API, tidak dipakai sejak Tahap 4b): menu Broadcast diarahkan ke Antrian Kirim
 * semi-manual (lib/data/send-queue.ts). Disimpan agar bisa dipakai lagi bila WhatsApp API diputuskan.
 * PRD US-A15: sistem mengirim ke tamu bernomor valid lewat MessagingService.
 * `mode = "new"` mengirim ke tamu yang belum pernah berhasil dikirimi (kirim pertama / susulan);
 * `mode = "retry"` hanya ke penerima yang gagal.
 */
export async function sendBroadcast(eventId: string, body: string, mode: "new" | "retry", scheduledAt: string | null, adminName: string): Promise<Result<{ queued: number; accepted: number; failed: number; scheduled: boolean }>> {
  const d = db();
  const ev = d.events.find((e) => e.id === eventId);
  if (!ev) return { ok: false, reason: "Acara tidak ditemukan." };
  const order = ev.orderId ? d.orders.find((o) => o.id === ev.orderId) ?? null : null;
  const eligible = broadcastEligibility(order);
  if (!eligible.ok) return { ok: false, reason: eligible.reason };
  if (!body.includes("{link}")) return { ok: false, reason: "Pesan wajib memuat {link} agar tamu menerima link pribadinya." };

  const eventBroadcastIds = new Set(d.broadcasts.filter((b) => b.eventId === eventId).map((b) => b.id));
  const prior = d.recipients.filter((r) => eventBroadcastIds.has(r.broadcastId));
  // Hanya tamu bernomor WhatsApp valid (PRD US-A15). Tamu tanpa nomor ditangani manual (salin link / email).
  const guests = d.guests.filter((g) => g.eventId === eventId && g.source === "invited" && g.phone);

  const targets =
    mode === "retry"
      ? guests.filter((g) => {
          const mine = prior.filter((r) => r.guestId === g.id);
          return mine.length > 0 && mine.every((r) => r.status === "failed");
        })
      : guests.filter((g) => !prior.some((r) => r.guestId === g.id && r.status !== "failed"));

  if (targets.length === 0) return { ok: false, reason: mode === "retry" ? "Tidak ada pesan gagal untuk dikirim ulang." : "Semua tamu bernomor WhatsApp sudah dikirimi undangan." };

  const brd: Broadcast = { id: newId("brd"), eventId, channel: "whatsapp_api", providerTemplateName: "undangan_acara_v1", messageBody: body, reminderBody: "", messageTextLockedAt: null, rules: { ...DEFAULT_RULES }, clientSelfSend: false, clientPace: { ...EMPTY_PACE }, salutationByCategory: {}, textHistory: [], scheduledAt, status: scheduledAt ? "scheduled" : "sending", createdBy: adminName, createdAt: now() };
  d.broadcasts.push(brd);
  const apiRecipient = (g: Guest): BroadcastRecipient => ({ id: newId("rcp"), broadcastId: brd.id, guestId: g.id, mergedGuestIds: [], status: "queued", providerMessageId: null, error: null, sentAt: null, failReason: null, sender: null, assignedTo: "team", sentBy: null, sessionId: null, batchNo: null, attempt: 1, kind: "invitation", phoneUsed: g.phone, salutation: null, lockedBy: null, lockedUntil: null, claimedAt: null, correctionRequestedAt: null, updatedAt: now() });

  if (scheduledAt) {
    targets.forEach((g) => d.recipients.push(apiRecipient(g)));
    audit({ eventId, actor: adminName, action: "broadcast_scheduled", summary: `Broadcast dijadwalkan untuk ${targets.length} tamu.` });
    return { ok: true, data: { queued: targets.length, accepted: 0, failed: 0, scheduled: true } };
  }

  const svc = getMessagingService();
  let accepted = 0;
  let failed = 0;
  for (const g of targets) {
    d.recipients.push(apiRecipient(g));
    const stored = d.recipients[d.recipients.length - 1];
    if (!g.phone) {
      stored.status = "failed";
      stored.error = "Tamu tidak memiliki nomor WhatsApp.";
      failed++;
      continue;
    }
    const text = fillMessage(body, { nama: g.name, link: guestLink(g.code), acara: ev.name, tanggal: `${formatDate(new Date(ev.startsAt), ev.timezone)}, ${formatTime(new Date(ev.startsAt), ev.timezone)}` });
    const res = await svc.send({ to: g.phone, templateName: brd.providerTemplateName, body: text });
    if (res.accepted) {
      stored.status = "sent";
      stored.providerMessageId = res.providerMessageId;
      stored.sentAt = now();
      accepted++;
    } else {
      stored.status = "failed";
      stored.error = res.error;
      failed++;
    }
  }
  brd.status = "done";
  if (order && order.status === "ready_to_send") setOrderStatus(order, "sent", "admin", `Broadcast ke ${accepted} tamu.`);
  audit({ eventId, actor: adminName, action: mode === "retry" ? "broadcast_retry" : "broadcast_sent", summary: `${accepted} pesan diterima penyedia (${svc.providerName}), ${failed} gagal.` });
  return { ok: true, data: { queued: targets.length, accepted, failed, scheduled: false } };
}

/* =========================== Paket & pengaturan =========================== */

export function upsertPackage(input: Omit<Package, "id" | "vendorId" | "sortOrder"> & { id?: string }, adminName: string): Result {
  const d = db();
  if (input.id) {
    const p = d.packages.find((x) => x.id === input.id);
    if (!p) return { ok: false, reason: "Paket tidak ditemukan." };
    Object.assign(p, input);
  } else {
    d.packages.push({ ...input, id: newId("pkg"), vendorId: d.vendorId, sortOrder: d.packages.length + 1 });
  }
  if (input.isRecommended) d.packages.forEach((p) => (p.isRecommended = p.id === (input.id ?? d.packages[d.packages.length - 1].id)));
  audit({ actor: adminName, action: "package_saved", summary: `Paket "${input.name}" disimpan. Pesanan lama tetap memakai snapshot paket.` });
  return { ok: true };
}

export function updateSettings(patch: Partial<VendorSettings>, adminName: string): Result {
  Object.assign(db().settings, patch);
  audit({ actor: adminName, action: "settings_updated", summary: "Pengaturan akun diperbarui." });
  return { ok: true };
}

export function saveOrderNotes(orderId: string, notes: string, adminName: string): Result {
  const o = db().orders.find((x) => x.id === orderId);
  if (!o) return { ok: false, reason: "Pesanan tidak ditemukan." };
  o.adminNotes = notes;
  o.updatedAt = now();
  audit({ orderId, eventId: o.eventId, actor: adminName, action: "order_notes", summary: "Catatan internal diperbarui." });
  return { ok: true };
}
