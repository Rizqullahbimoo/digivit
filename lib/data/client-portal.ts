import "server-only";
import { z } from "zod";
import { canClientEditGuests, guardClientCancel, guardClientPreviewDecision, guardClientResubmit, isDpOverdue } from "@/lib/domain/client-portal";
import { amountMatches, gatewayOrderId, gatewayPaidAt, isValidSignature, mapGatewayStatus, notificationKey, type GatewayNotification } from "@/lib/domain/gateway";
import { formatOrderNumber } from "@/lib/domain/orders";
import { MAX_ORDER_PHOTOS, firstInvalidStep, isTemplateId, templateChoice, toEventDetails } from "@/lib/domain/order-form";
import { hashPassword, hashResetToken, newResetToken, RESET_TOKEN_TTL_MS, verifyPassword } from "@/lib/domain/password";
import { computeDp } from "@/lib/domain/payments";
import { normalizePhone } from "@/lib/domain/phone";
import { TEMPLATES } from "@/lib/domain/templates";
import type { Client, DraftGuest, Order, OrderFormDraftData, Payment } from "@/lib/domain/types";
import { getPaymentGateway } from "@/lib/payments/gateway";
import { db } from "./mock-db";
import { stageFile } from "./unit-files";
import { getActivePackage } from "./vendor-store";
import { audit, createDpBill, deleteGuest, insertGuest, markPaymentPaid, newId, now, setOrderStatus, stopOrder, updateGuest, type GuestInput } from "./mutations";

/**
 * Operasi tulis portal klien (Tahap 4) di basis data DEMO.
 * SETIAP fungsi menerima `clientId` dari sesi (bukan dari browser) dan memeriksa kepemilikan —
 * padanan RLS `client_id` di Supabase (PRD 9.1).
 */

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; reason: string; fieldErrors?: Record<string, string> };

const NOT_FOUND = { ok: false as const, reason: "Pesanan tidak ditemukan." };

export function ownedOrder(clientId: string, orderId: string) {
  return db().orders.find((o) => o.id === orderId && o.clientId === clientId) ?? null;
}

function ownedPayment(clientId: string, paymentId: string) {
  const d = db();
  const p = d.payments.find((x) => x.id === paymentId);
  const order = p ? ownedOrder(clientId, p.orderId) : null;
  return p && order ? { p, order } : null;
}

/* =============================== Akun =============================== */

export function findClientByEmail(email: string) {
  const e = email.trim().toLowerCase();
  return db().clients.find((c) => c.email.toLowerCase() === e) ?? null;
}

export function getClient(id: string) {
  return db().clients.find((c) => c.id === id) ?? null;
}

/** Klien milik akun Supabase Auth ini (mode Supabase). */
export function findClientByAuthUser(authUserId: string) {
  return db().clients.find((c) => c.authUserId === authUserId) ?? null;
}

/**
 * Daftar akun. Mode DEMO: `password` di-hash di sini. Mode Supabase: kata sandi disimpan
 * Supabase Auth, baris klien hanya menyimpan `authUserId`.
 */
export function registerClient(input: { name: string; email: string; phone: string; institution: string; password?: string; authUserId?: string }): Result<{ clientId: string }> {
  const d = db();
  if (findClientByEmail(input.email)) {
    // Tidak membocorkan apakah akun sudah punya kata sandi; arahkan ke masuk / atur ulang.
    return { ok: false, reason: "Email ini sudah terdaftar. Silakan masuk atau atur ulang kata sandi.", fieldErrors: { email: "Email sudah terdaftar." } };
  }
  const client: Client = {
    id: newId("cli"),
    vendorId: d.vendorId,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: normalizePhone(input.phone) ?? "",
    institution: input.institution.trim() || null,
    passwordHash: input.password ? hashPassword(input.password) : null,
    authUserId: input.authUserId ?? null,
    createdAt: now(),
  };
  d.clients.push(client);
  audit({ actor: client.name, action: "client_registered", summary: `Akun klien baru: ${client.name}.` });
  return { ok: true, data: { clientId: client.id } };
}

/**
 * Klien yang dibuat admin (F-ORD-09) belum punya akun: tautkan akun Auth BARU saat ia pertama
 * kali mengatur kata sandi. Tidak pernah menimpa tautan yang sudah ada.
 */
export function linkClientAuthUser(clientId: string, authUserId: string): Result {
  const c = getClient(clientId);
  if (!c) return { ok: false, reason: "Akun tidak ditemukan." };
  if (c.authUserId) return c.authUserId === authUserId ? { ok: true } : { ok: false, reason: "Akun sudah tertaut." };
  c.authUserId = authUserId;
  return { ok: true };
}

/** Pesan galat selalu umum agar tidak membocorkan email mana yang terdaftar. */
export function authenticateClient(email: string, password: string): Client | null {
  const c = findClientByEmail(email);
  // Tetap jalankan scrypt walau akun tidak ada, agar waktu respons tidak membedakan.
  const ok = verifyPassword(password, c?.passwordHash ?? "scrypt$16384$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
  return c && c.passwordHash && ok ? c : null;
}

/**
 * Atur ulang kata sandi. Token dikirim lewat email (Tahap 6, Resend). Selama DEMO token
 * dikembalikan agar link bisa ditampilkan di layar — fungsi pemanggil yang memutuskan.
 */
export function requestPasswordReset(email: string): { token: string } | null {
  const c = findClientByEmail(email);
  if (!c) return null;
  const d = db();
  for (const r of d.passwordResets.filter((x) => x.clientId === c.id && !x.usedAt)) r.usedAt = now();
  const { token, tokenHash } = newResetToken();
  d.passwordResets.push({ id: newId("pwr"), clientId: c.id, tokenHash, expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString(), usedAt: null, createdAt: now() });
  return { token };
}

export function findValidReset(token: string) {
  const h = hashResetToken(token);
  const r = db().passwordResets.find((x) => x.tokenHash === h);
  if (!r || r.usedAt || Date.parse(r.expiresAt) < Date.now()) return null;
  return r;
}

export function resetPassword(token: string, password: string): Result<{ clientId: string }> {
  const r = findValidReset(token);
  if (!r) return { ok: false, reason: "Link atur ulang tidak berlaku atau sudah kedaluwarsa. Minta link baru." };
  const c = getClient(r.clientId)!;
  c.passwordHash = hashPassword(password);
  r.usedAt = now();
  audit({ actor: c.name, action: "client_password_reset", summary: "Kata sandi akun klien diatur ulang." });
  return { ok: true, data: { clientId: c.id } };
}

export function changePassword(clientId: string, current: string, next: string): Result {
  const c = getClient(clientId);
  if (!c || !verifyPassword(current, c.passwordHash)) return { ok: false, reason: "Kata sandi saat ini salah.", fieldErrors: { current: "Kata sandi saat ini salah." } };
  c.passwordHash = hashPassword(next);
  audit({ actor: c.name, action: "client_password_changed", summary: "Kata sandi akun klien diganti." });
  return { ok: true };
}

/** Catatan audit ganti/atur ulang kata sandi (mode Supabase: kata sandi ada di Supabase Auth). */
export function recordPasswordEvent(clientId: string, kind: "reset" | "change") {
  const c = getClient(clientId);
  if (!c) return;
  audit(kind === "reset"
    ? { actor: c.name, action: "client_password_reset", summary: "Kata sandi akun klien diatur ulang." }
    : { actor: c.name, action: "client_password_changed", summary: "Kata sandi akun klien diganti." });
}

export function updateProfile(clientId: string, p: { name: string; phone: string; institution: string }): Result {
  const c = getClient(clientId);
  if (!c) return { ok: false, reason: "Akun tidak ditemukan." };
  c.name = p.name.trim();
  c.phone = normalizePhone(p.phone) ?? c.phone;
  c.institution = p.institution.trim() || null;
  return { ok: true };
}

/* ============================ Draf pesanan ============================ */

export function saveDraft(clientId: string, draftId: string | null, step: number, data: OrderFormDraftData): Result<{ draftId: string }> {
  const d = db();
  if (draftId) {
    const draft = d.orderDrafts.find((x) => x.id === draftId && x.clientId === clientId);
    if (!draft) return { ok: false, reason: "Draf tidak ditemukan." };
    draft.data = { ...data, photoIds: draft.data.photoIds };
    draft.step = step;
    draft.updatedAt = now();
    return { ok: true, data: { draftId } };
  }
  const id = newId("drf");
  d.orderDrafts.push({ id, clientId, step, data: { ...data, photoIds: [] }, createdAt: now(), updatedAt: now() });
  return { ok: true, data: { draftId: id } };
}

export function deleteDraft(clientId: string, draftId: string): Result {
  const d = db();
  const i = d.orderDrafts.findIndex((x) => x.id === draftId && x.clientId === clientId);
  if (i < 0) return { ok: false, reason: "Draf tidak ditemukan." };
  d.orderDrafts.splice(i, 1);
  d.orderPhotos = d.orderPhotos.filter((p) => p.draftId !== draftId);
  return { ok: true };
}

/** Foto untuk undangan (PRD US-K04), maks 6. Data URL sudah dicek ukuran/jenisnya oleh pemanggil. */
export function addDraftPhoto(clientId: string, draftId: string, mime: string, dataBase64: string): Result<{ photoId: string }> {
  const d = db();
  const draft = d.orderDrafts.find((x) => x.id === draftId && x.clientId === clientId);
  if (!draft) return { ok: false, reason: "Simpan draf terlebih dahulu." };
  if (draft.data.photoIds.length >= MAX_ORDER_PHOTOS) return { ok: false, reason: `Maksimal ${MAX_ORDER_PHOTOS} foto.` };
  const id = newId("oph");
  const storagePath = stageFile("order-photos", clientId, Buffer.from(dataBase64, "base64"), mime);
  d.orderPhotos.push({ id, clientId, orderId: null, draftId, mime, storagePath, createdAt: now() });
  draft.data.photoIds.push(id);
  return { ok: true, data: { photoId: id } };
}

export function removeDraftPhoto(clientId: string, draftId: string, photoId: string): Result {
  const d = db();
  const draft = d.orderDrafts.find((x) => x.id === draftId && x.clientId === clientId);
  if (!draft) return { ok: false, reason: "Draf tidak ditemukan." };
  draft.data.photoIds = draft.data.photoIds.filter((x) => x !== photoId);
  d.orderPhotos = d.orderPhotos.filter((p) => !(p.id === photoId && p.clientId === clientId));
  return { ok: true };
}

export function getOrderPhoto(clientId: string | null, photoId: string) {
  const p = db().orderPhotos.find((x) => x.id === photoId);
  if (!p) return null;
  if (clientId !== null && p.clientId !== clientId) return null;
  return p;
}

const templateIds = TEMPLATES.map((t) => t.id as string);

function cleanGuests(guests: DraftGuest[]): DraftGuest[] {
  return guests.map((g) => ({ name: g.name.trim(), phone: normalizePhone(g.phone), institution: g.institution?.trim() || null, category: g.category?.trim() || null }));
}

/**
 * Kirim form (PRD 4.3: Draf → Menunggu DP). Validasi ulang penuh di server; harga, DP, dan
 * snapshot paket dihitung dari data server (bukan dari browser).
 */
export async function submitOrder(clientId: string, draftId: string, termsAccepted: boolean, waClauseAccepted: boolean): Promise<Result<{ orderId: string }>> {
  const draft = db().orderDrafts.find((x) => x.id === draftId && x.clientId === clientId);
  if (!draft) return { ok: false, reason: "Draf tidak ditemukan. Muat ulang halaman." };
  if (!termsAccepted) return { ok: false, reason: "Setujui syarat layanan terlebih dahulu.", fieldErrors: { terms: "Wajib disetujui." } };
  if (!waClauseAccepted) return { ok: false, reason: "Setujui ketentuan pengiriman undangan WhatsApp terlebih dahulu.", fieldErrors: { waClause: "Wajib disetujui." } };
  const data = draft.data;
  const bad = firstInvalidStep(data);
  if (bad >= 0) return { ok: false, reason: "Masih ada isian yang perlu dilengkapi.", fieldErrors: { step: String(bad) } };
  const pkg = await getActivePackage(data.packageId);
  if (!pkg) return { ok: false, reason: "Paket yang dipilih sudah tidak tersedia. Pilih paket lain.", fieldErrors: { step: "2" } };
  if (!isTemplateId(data.templateId, templateIds)) return { ok: false, reason: "Template tidak dikenali.", fieldErrors: { step: "3" } };

  // Dibaca ulang setelah await: jangan memegang referensi data dari sebelum menunggu.
  const d = db();
  if (!d.orderDrafts.some((x) => x.id === draftId)) return { ok: false, reason: "Draf tidak ditemukan. Muat ulang halaman." };
  const client = getClient(clientId)!;
  const t = new Date();
  d.seq.order += 1;
  const order: Order = {
    id: newId("order"),
    orderNumber: formatOrderNumber(t, d.seq.order),
    vendorId: d.vendorId,
    clientId,
    packageId: pkg.id,
    packageSnapshot: { id: pkg.id, name: pkg.name, maxInvites: pkg.maxInvites, features: [...pkg.features], price: pkg.price },
    totalAmount: pkg.price,
    dpAmount: computeDp(pkg.price),
    eventDetails: toEventDetails(data.event),
    requestedTemplateId: data.templateId,
    ...templateChoice(data),
    draftGuests: cleanGuests(data.guests),
    status: "draft",
    paymentStatus: "unpaid",
    resultsLocked: false,
    eventId: null,
    cancellationTermsAcceptedAt: now(),
    previewApprovedAt: null,
    previewRevisionCount: 0,
    wa: { templateId: null, text: "", status: "none", note: null, submittedAt: null, approvedAt: null, approvedBy: null },
    waClauseAcceptedAt: now(),
    waClauseRecord: null,
    adminNotes: "",
    isNew: true,
    createdBy: "client",
    stoppedBy: null,
    dpResolution: null,
    dpResolutionNote: null,
    dpResolvedBy: null,
    dpResolvedAt: null,
    createdAt: now(),
    updatedAt: now(),
  };
  d.orders.push(order);
  d.orderLogs.push({ id: newId("log"), orderId: order.id, fromStatus: null, toStatus: "draft", actor: "klien", note: null, createdAt: draft.createdAt });
  setOrderStatus(order, "awaiting_dp", "sistem", "Form terkirim, tagihan DP dibuat.");
  createDpBill(order, "gateway", t);

  // Profil pemesan ikut diperbarui dari langkah 1.
  client.name = data.booker.name.trim();
  client.phone = normalizePhone(data.booker.phone) ?? client.phone;
  client.institution = data.booker.institution.trim() || null;

  for (const p of d.orderPhotos.filter((x) => x.draftId === draftId)) {
    p.orderId = order.id;
    p.draftId = null;
  }
  d.orderDrafts = d.orderDrafts.filter((x) => x.id !== draftId);
  audit({ orderId: order.id, actor: client.name, action: "order_submitted", summary: `Pesanan ${order.orderNumber} dikirim klien (${pkg.name}, ${order.draftGuests.length} tamu).` });
  return { ok: true, data: { orderId: order.id } };
}

/** Perlu revisi → Menunggu verifikasi: klien memperbaiki data. Paket & harga tidak berubah (invoice sudah terbit). */
export function resubmitOrder(clientId: string, orderId: string, data: OrderFormDraftData): Result {
  const order = ownedOrder(clientId, orderId);
  if (!order) return NOT_FOUND;
  const guard = guardClientResubmit(order);
  if (!guard.ok) return { ok: false, reason: guard.reason };
  const bad = firstInvalidStep({ ...data, packageId: order.packageId });
  if (bad >= 0) return { ok: false, reason: "Masih ada isian yang perlu dilengkapi.", fieldErrors: { step: String(bad) } };
  if (!isTemplateId(data.templateId, templateIds)) return { ok: false, reason: "Template tidak dikenali." };
  order.eventDetails = toEventDetails(data.event);
  order.requestedTemplateId = data.templateId;
  Object.assign(order, templateChoice(data));
  if (!order.eventId) order.draftGuests = cleanGuests(data.guests);
  setOrderStatus(order, "awaiting_verification", "klien", "Data pesanan diperbaiki klien.");
  order.isNew = true;
  audit({ orderId, actor: getClient(clientId)!.name, action: "order_resubmitted", summary: `Pesanan ${order.orderNumber} diperbaiki dan dikirim ulang.` });
  return { ok: true };
}

export function clientCancelOrder(clientId: string, orderId: string, reason: string, confirmed: boolean): Result {
  const order = ownedOrder(clientId, orderId);
  if (!order) return NOT_FOUND;
  const guard = guardClientCancel(order, reason, confirmed);
  if (!guard.ok) return { ok: false, reason: guard.reason };
  setOrderStatus(order, "cancelled", "klien", reason.trim());
  stopOrder(order, "cancel", "client", reason.trim());
  audit({ orderId, eventId: order.eventId, actor: getClient(clientId)!.name, action: "order_cancelled_by_client", summary: `Pesanan ${order.orderNumber} dibatalkan klien: ${reason.trim()}` });
  return { ok: true };
}

/* ============================ Pratinjau ============================ */

export function clientPreviewDecision(clientId: string, orderId: string, decision: "approve" | "revise", note: string): Result {
  const order = ownedOrder(clientId, orderId);
  if (!order) return NOT_FOUND;
  const guard = guardClientPreviewDecision(order, decision, note);
  if (!guard.ok) return { ok: false, reason: guard.reason };
  const name = getClient(clientId)!.name;
  if (decision === "approve") {
    order.previewApprovedAt = now();
    setOrderStatus(order, "ready_to_send", "klien", "Pratinjau undangan disetujui klien.");
    audit({ orderId, eventId: order.eventId, actor: name, action: "preview_approved", summary: `Pratinjau undangan ${order.orderNumber} disetujui klien.` });
  } else {
    order.previewRevisionCount += 1;
    setOrderStatus(order, "processing", "klien", `Revisi ${order.previewRevisionCount}: ${note.trim()}`);
    audit({ orderId, eventId: order.eventId, actor: name, action: "preview_revision_requested", summary: `Klien meminta revisi pratinjau ${order.orderNumber} (${order.previewRevisionCount}/3).` });
  }
  order.isNew = true;
  return { ok: true };
}

/* ============================ Pembayaran ============================ */

const OPEN: Payment["status"][] = ["pending", "rejected"];

/** Mulai bayar lewat payment gateway. Nominal dari tagihan di server. */
export async function startGatewayPayment(clientId: string, paymentId: string): Promise<Result<{ redirectUrl: string }>> {
  const owned = ownedPayment(clientId, paymentId);
  if (!owned) return { ok: false, reason: "Tagihan tidak ditemukan." };
  const { p, order } = owned;
  if (!OPEN.includes(p.status)) return { ok: false, reason: "Tagihan ini tidak sedang menunggu pembayaran." };
  if (["cancelled", "rejected", "expired"].includes(order.status)) return { ok: false, reason: "Pesanan ini sudah tidak aktif." };
  const d = db();
  const attempt = d.gatewayTransactions.filter((x) => x.paymentId === p.id).length + 1;
  const gid = gatewayOrderId(order.orderNumber, p.type, attempt);
  const client = getClient(clientId)!;
  const gw = getPaymentGateway();
  const { redirectUrl } = await gw.createTransaction({ orderId: gid, amount: p.amount, customer: { name: client.name, email: client.email, phone: client.phone } });
  for (const tx of d.gatewayTransactions.filter((x) => x.paymentId === p.id && x.status === "pending")) tx.status = "expired";
  d.gatewayTransactions.push({ id: gid, paymentId: p.id, amount: p.amount, status: "pending", createdAt: now(), updatedAt: now() });
  p.method = "gateway";
  p.gatewayRef = gid;
  return { ok: true, data: { redirectUrl } };
}

/** QRIS statis: klien mengunggah bukti → Menunggu verifikasi admin (PRD 4.4). */
export function uploadPaymentProof(clientId: string, paymentId: string, mime: string, dataBase64: string): Result {
  const owned = ownedPayment(clientId, paymentId);
  if (!owned) return { ok: false, reason: "Tagihan tidak ditemukan." };
  const { p, order } = owned;
  if (!OPEN.includes(p.status)) return { ok: false, reason: "Tagihan ini tidak sedang menunggu pembayaran." };
  if (["cancelled", "rejected", "expired"].includes(order.status)) return { ok: false, reason: "Pesanan ini sudah tidak aktif." };
  const d = db();
  d.paymentProofs = d.paymentProofs.filter((x) => x.paymentId !== p.id);
  const storagePath = stageFile("payment-proofs", order.id, Buffer.from(dataBase64, "base64"), mime);
  d.paymentProofs.push({ id: newId("prf"), paymentId: p.id, mime, storagePath, createdAt: now() });
  p.method = "qris_static";
  p.proofUploaded = true;
  p.status = "awaiting_verification";
  p.rejectionReason = null;
  p.createdAt = now();
  if (p.type === "dp" && order.status === "awaiting_dp") setOrderStatus(order, "awaiting_verification", "klien", "Bukti bayar DP (QRIS statis) diunggah.");
  order.isNew = true;
  audit({ orderId: order.id, eventId: order.eventId, actor: getClient(clientId)!.name, action: "payment_proof_uploaded", summary: `Bukti bayar ${p.type === "dp" ? "DP" : "pelunasan"} ${order.orderNumber} diunggah.` });
  return { ok: true };
}

export function getPaymentProof(paymentId: string) {
  return db().paymentProofs.find((x) => x.paymentId === paymentId) ?? null;
}

const notificationSchema = z.object({
  order_id: z.string().min(1).max(80),
  status_code: z.string().min(1).max(5),
  gross_amount: z.string().min(1).max(20),
  signature_key: z.string().min(1).max(200),
  transaction_status: z.string().min(1).max(30),
  fraud_status: z.string().max(30).optional(),
});

export type NotificationOutcome = { status: 200 | 400 | 401 | 404; message: string };

/**
 * Notifikasi payment gateway (webhook). Urutan wajib (skill midtrans-payment):
 * 1) tanda tangan valid, 2) cek ulang status ke API gateway, 3) idempoten, 4) nominal cocok.
 */
export async function processGatewayNotification(raw: unknown): Promise<NotificationOutcome> {
  const parsed = notificationSchema.safeParse(raw);
  if (!parsed.success) return { status: 400, message: "Format notifikasi tidak dikenali." };
  const n: GatewayNotification = parsed.data;
  const gw = getPaymentGateway();
  if (!isValidSignature(n, gw.serverKey)) {
    audit({ actor: "Webhook gateway", action: "gateway_signature_invalid", summary: `Notifikasi ditolak: tanda tangan tidak valid (${n.order_id}).` });
    return { status: 401, message: "Tanda tangan tidak valid." };
  }
  const remote = await gw.getStatus(n.order_id);
  if (!remote) return { status: 404, message: "Transaksi tidak dikenal gateway." };

  const d = db();
  const key = notificationKey({ order_id: remote.order_id, transaction_status: remote.transaction_status });
  if (d.processedNotifications.includes(key)) return { status: 200, message: "Sudah diproses." };

  const tx = d.gatewayTransactions.find((x) => x.id === remote.order_id);
  if (!tx) return { status: 404, message: "Transaksi tidak ditemukan." };
  const payment = d.payments.find((p) => p.id === tx.paymentId)!;
  const order = d.orders.find((o) => o.id === payment.orderId)!;
  if (!amountMatches(remote.gross_amount, tx.amount)) {
    audit({ orderId: order.id, actor: "Webhook gateway", action: "gateway_amount_mismatch", summary: `Nominal ${remote.order_id} tidak sesuai tagihan. Perlu ditinjau admin.` });
    d.processedNotifications.push(key);
    return { status: 200, message: "Nominal tidak sesuai; dicatat untuk ditinjau." };
  }

  tx.status = mapGatewayStatus(remote.transaction_status, remote.fraud_status);
  tx.updatedAt = now();
  if (tx.status === "paid") {
    if (payment.status === "paid") {
      // sudah lunas lewat transaksi lain — tidak dicatat dua kali
    } else if (payment.status === "expired" || ["cancelled", "rejected", "expired"].includes(order.status)) {
      audit({ orderId: order.id, actor: "Webhook gateway", action: "gateway_paid_after_stop", summary: `Dana ${remote.order_id} masuk setelah tagihan/pesanan ditutup. Perlu ditinjau admin.` });
    } else {
      markPaymentPaid(payment, gw.isSimulation ? "Payment gateway (SIMULASI DEMO)" : "Midtrans", gatewayPaidAt(remote));
      audit({ orderId: order.id, eventId: order.eventId, actor: "Webhook gateway", action: "payment_verified", summary: `Pembayaran ${payment.type === "dp" ? "DP" : "pelunasan"} ${order.orderNumber} terverifikasi otomatis (${remote.order_id}).` });
    }
  }
  d.processedNotifications.push(key);
  return { status: 200, message: "OK" };
}

/**
 * Pesanan Menunggu DP yang lewat batas 2 × 24 jam → Kedaluwarsa (F-PAY-07).
 * DEMO: dijalankan saat data dibaca. Produksi: job terjadwal (Supabase cron) — Tahap 6.
 */
export function expireOverdueOrders(nowDate = new Date()) {
  const d = db();
  for (const order of d.orders.filter((o) => o.status === "awaiting_dp")) {
    const dp = d.payments.find((p) => p.orderId === order.id && p.type === "dp");
    if (!isDpOverdue(order, dp, nowDate) || !dp) continue;
    dp.status = "expired";
    const inv = d.invoices.find((i) => i.paymentId === dp.id);
    if (inv && inv.status === "unpaid") inv.status = "void";
    for (const tx of d.gatewayTransactions.filter((x) => x.paymentId === dp.id && x.status === "pending")) tx.status = "expired";
    setOrderStatus(order, "expired", "sistem", "Lewat batas bayar DP 2 × 24 jam.");
    audit({ orderId: order.id, actor: "Sistem", action: "order_expired", summary: `Pesanan ${order.orderNumber} kedaluwarsa (DP tidak dibayar dalam 2 × 24 jam).` });
  }
}

/* ============================ Daftar tamu ============================ */

function editableOrder(clientId: string, orderId: string): Result<{ order: Order }> {
  const order = ownedOrder(clientId, orderId);
  if (!order) return NOT_FOUND;
  if (!canClientEditGuests(order.status)) {
    return { ok: false, reason: "Daftar tamu sudah dikunci karena pratinjau undangan telah disetujui. Hubungi admin Digivit untuk perubahan." };
  }
  return { ok: true, data: { order } };
}

export type ClientGuestInput = { name: string; phone: string | null; email: string | null; institution: string | null; category: string | null };

function categoryIdFor(eventId: string, name: string | null) {
  if (!name) return null;
  const d = db();
  const found = d.categories.find((c) => c.eventId === eventId && c.name.toLowerCase() === name.toLowerCase());
  if (found) return found.id;
  const id = newId("cat");
  d.categories.push({ id, eventId, name, color: "neutral" });
  return id;
}

/**
 * Tambah/ubah/hapus tamu. Sebelum pesanan disetujui admin, daftar tersimpan di pesanan
 * (`draftGuests`, kunci = indeks); setelah acara dibuat, langsung di tabel tamu acara.
 */
export function clientSaveGuest(clientId: string, orderId: string, key: string | null, g: ClientGuestInput): Result {
  const r = editableOrder(clientId, orderId);
  if (!r.ok) return r;
  const order = r.data!.order;
  const name = getClient(clientId)!.name;
  if (!order.eventId) {
    const row: DraftGuest = { name: g.name, phone: g.phone, institution: g.institution, category: g.category };
    if (key === null) order.draftGuests.push(row);
    else {
      const i = Number(key);
      if (!Number.isInteger(i) || !order.draftGuests[i]) return { ok: false, reason: "Tamu tidak ditemukan." };
      order.draftGuests[i] = row;
    }
  } else {
    const d = db();
    const ev = d.events.find((e) => e.id === order.eventId)!;
    const phone = normalizePhone(g.phone);
    const dup = d.guests.find((x) => x.eventId === ev.id && x.id !== key && ((phone && x.phone === phone) || (g.email && x.email === g.email)));
    if (dup) return { ok: false, reason: "Nomor atau email sudah dipakai tamu lain di acara ini.", fieldErrors: { phone: "Sudah terdaftar." } };
    const input: GuestInput = { name: g.name, institution: g.institution, phone, email: g.email, categoryId: categoryIdFor(ev.id, g.category), maxCompanions: ev.settings.defaultCompanions, notes: null };
    if (key === null) insertGuest(ev.id, input);
    else {
      const existing = d.guests.find((x) => x.id === key && x.eventId === ev.id && x.source === "invited");
      if (!existing) return { ok: false, reason: "Tamu tidak ditemukan." };
      const res = updateGuest(existing.id, { ...input, maxCompanions: existing.maxCompanions, notes: existing.notes }, name);
      if (!res.ok) return res;
    }
  }
  order.updatedAt = now();
  audit({ orderId, eventId: order.eventId, actor: name, action: key === null ? "client_guest_added" : "client_guest_updated", summary: `Klien ${key === null ? "menambah" : "mengubah"} tamu di ${order.orderNumber}.` });
  return { ok: true };
}

export function clientDeleteGuest(clientId: string, orderId: string, key: string): Result {
  const r = editableOrder(clientId, orderId);
  if (!r.ok) return r;
  const order = r.data!.order;
  const name = getClient(clientId)!.name;
  if (!order.eventId) {
    const i = Number(key);
    if (!Number.isInteger(i) || !order.draftGuests[i]) return { ok: false, reason: "Tamu tidak ditemukan." };
    order.draftGuests.splice(i, 1);
  } else {
    const g = db().guests.find((x) => x.id === key && x.eventId === order.eventId && x.source === "invited");
    if (!g) return { ok: false, reason: "Tamu tidak ditemukan." };
    const res = deleteGuest(g.id, name);
    if (!res.ok) return res;
  }
  audit({ orderId, eventId: order.eventId, actor: name, action: "client_guest_deleted", summary: `Klien menghapus tamu di ${order.orderNumber}.` });
  return { ok: true };
}

/** Kontak tamu yang sudah ada di pesanan (untuk deteksi duplikat impor). null = bukan milik klien. */
export function existingGuestContacts(clientId: string, orderId: string): { phone: string | null; email: string | null }[] | null {
  const order = ownedOrder(clientId, orderId);
  if (!order) return null;
  if (!order.eventId) return order.draftGuests.map((g) => ({ phone: normalizePhone(g.phone), email: null }));
  return db().guests.filter((g) => g.eventId === order.eventId).map((g) => ({ phone: g.phone, email: g.email }));
}

export function clientImportGuests(clientId: string, orderId: string, rows: ClientGuestInput[]): Result<{ imported: number }> {
  const r = editableOrder(clientId, orderId);
  if (!r.ok) return r;
  const order = r.data!.order;
  if (!order.eventId) {
    order.draftGuests.push(...rows.map((g) => ({ name: g.name, phone: g.phone, institution: g.institution, category: g.category })));
  } else {
    const ev = db().events.find((e) => e.id === order.eventId)!;
    for (const g of rows) insertGuest(ev.id, { name: g.name, institution: g.institution, phone: normalizePhone(g.phone), email: g.email, categoryId: categoryIdFor(ev.id, g.category), maxCompanions: ev.settings.defaultCompanions, notes: null });
  }
  audit({ orderId, eventId: order.eventId, actor: getClient(clientId)!.name, action: "client_guest_import", summary: `Klien mengimpor ${rows.length} tamu ke ${order.orderNumber}.` });
  return { ok: true, data: { imported: rows.length } };
}
