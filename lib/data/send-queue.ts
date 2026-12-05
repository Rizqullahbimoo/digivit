import "server-only";
import { broadcastEligibility } from "@/lib/domain/orders";
import { normalizePhone } from "@/lib/domain/phone";
import {
  DEFAULT_RULES,
  EMPTY_PACE,
  FAIL_REASONS,
  SALUTATIONS,
  applyConfirmation,
  buildSendLink,
  canTransition,
  checklistComplete,
  effectiveRules,
  hasErrors,
  joinLinks,
  joinNames,
  localDay,
  renderMessage,
  sendBlock,
  validateMessageText,
  validateClauseRecord,
  validateRules,
  type MessageVars,
  type SendBlock,
  type SendMode,
} from "@/lib/domain/send-queue";
import type { Broadcast, BroadcastRecipient, DigivitEvent, FailReason, Guest, NoticeOpening, Order, SendPace, SendRules, SendSession, WaClauseVia } from "@/lib/domain/types";
import { DEFAULT_REMINDER_BODY, NOTICE_OPENINGS } from "@/config/whatsapp";
import { formatDate, formatTime } from "@/lib/format";
import { APP_HOST, invitationLink, guestLink } from "@/lib/links";
import { audit, newId, now, setOrderStatus } from "./mutations";
import { db } from "./mock-db";

/**
 * Antrian Kirim WhatsApp semi-manual (Tahap 4b, M15) — operasi tulis DEMO.
 * Padanan Supabase: broadcasts (channel = whatsapp_manual), broadcast_recipients, send_sessions,
 * message_templates; RLS admin `vendor_id`, klien `client_id` (hanya bagian "kirim sendiri").
 *
 * PRINSIP (bagian 7.1): sistem TIDAK menyimpan kredensial/sesi/isi chat WhatsApp dan TIDAK
 * berinteraksi dengan WhatsApp Web; sistem hanya membentuk link chat dan mencatat konfirmasi manusia.
 */

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; reason: string; fieldErrors?: Record<string, string> };

const LOCK_MS = 3 * 60_000;

/* =============================== Bantuan =============================== */

export function queueOf(eventId: string) {
  return db().broadcasts.find((b) => b.eventId === eventId && b.channel === "whatsapp_manual") ?? null;
}

export function recipientsOf(queueId: string) {
  return db().recipients.filter((r) => r.broadcastId === queueId);
}

function eventCtx(eventId: string) {
  const d = db();
  const event = d.events.find((e) => e.id === eventId) ?? null;
  const order = event?.orderId ? d.orders.find((o) => o.id === event.orderId) ?? null : null;
  return { event, order };
}

/** Kunci batas harian per nomor WhatsApp klien: satu klien = satu nomor pengirim. */
export function clientKeyOf(event: DigivitEvent, order: Order | null) {
  return order ? `client:${order.clientId}` : `event:${event.id}`;
}

export function dailySentCount(clientKey: string, tz: DigivitEvent["timezone"], at: Date = new Date()) {
  const day = localDay(at, tz);
  return db().sendLogs.filter((l) => l.clientKey === clientKey && l.status === "sent" && localDay(l.at, tz) === day).length;
}

export function dailyUnlocked(clientKey: string, tz: DigivitEvent["timezone"], at: Date = new Date()) {
  const day = localDay(at, tz);
  return db().dailyUnlocks.some((u) => u.clientKey === clientKey && u.date === day);
}

export function runningSession(eventId: string) {
  return db().sendSessions.find((s) => s.eventId === eventId && s.status === "running") ?? null;
}

function guestById(id: string) {
  return db().guests.find((g) => g.id === id) ?? null;
}

export function recipientGuests(r: Pick<BroadcastRecipient, "guestId" | "mergedGuestIds">) {
  return [r.guestId, ...r.mergedGuestIds].map(guestById).filter((g): g is Guest => Boolean(g));
}

/** Variabel pesan untuk satu baris antrian (pesan gabungan: nama & link digabung). */
export function messageVarsFor(r: Pick<BroadcastRecipient, "guestId" | "mergedGuestIds" | "salutation">, event: DigivitEvent, order: Order | null, queue: Pick<Broadcast, "salutationByCategory">): MessageVars {
  const d = db();
  const guests = recipientGuests(r);
  const inv = d.invitations.find((i) => i.eventId === event.id);
  const host = inv?.content.hosts?.trim() || event.clientName;
  const client = order ? d.clients.find((c) => c.id === order.clientId) : null;
  const primary = guests[0];
  const salutation = guests.length > 1 ? "" : r.salutation ?? (primary?.categoryId ? queue.salutationByCategory[primary.categoryId] ?? "" : "");
  const start = new Date(event.startsAt);
  return {
    nama_tamu: joinNames(guests.map((g) => g.name)),
    sapaan: salutation,
    nama_acara: event.name,
    nama_mempelai: host,
    nama_penyelenggara: host,
    tanggal: formatDate(start, event.timezone),
    jam: formatTime(start, event.timezone),
    lokasi: [event.venueName, event.venueAddress].filter((x) => x && x !== "—").join(", "),
    link_undangan: joinLinks(guests.map((g) => ({ name: g.name, link: invitationLink(g.code) }))),
    link_qr: joinLinks(guests.map((g) => ({ name: g.name, link: guestLink(g.code) }))),
    nama_klien: client?.name ?? event.clientName,
  };
}

export function renderRecipient(r: BroadcastRecipient, event: DigivitEvent, order: Order | null, queue: Broadcast) {
  const body = r.kind === "reminder" ? queue.reminderBody : queue.messageBody;
  return renderMessage(body, messageVarsFor(r, event, order, queue), r.guestId);
}

function newRecipient(queue: Broadcast, g: Guest, assignedTo: "team" | "client" = "team"): BroadcastRecipient {
  const phone = normalizePhone(g.phone);
  return {
    id: newId("rcp"),
    broadcastId: queue.id,
    guestId: g.id,
    mergedGuestIds: [],
    status: phone ? "pending" : "needs_fix",
    providerMessageId: null,
    error: null,
    sentAt: null,
    failReason: null,
    sender: null,
    assignedTo,
    sentBy: null,
    sessionId: null,
    batchNo: null,
    attempt: 1,
    kind: "invitation",
    phoneUsed: null,
    salutation: null,
    lockedBy: null,
    lockedUntil: null,
    claimedAt: null,
    correctionRequestedAt: null,
    updatedAt: now(),
  };
}

function findRecipient(eventId: string, recipientId: string) {
  const queue = queueOf(eventId);
  if (!queue) return null;
  const r = db().recipients.find((x) => x.id === recipientId && x.broadcastId === queue.id);
  return r ? { queue, r } : null;
}

const BLOCK_TEXT: Record<SendBlock["kind"], string> = {
  paused: "Sesi dijeda karena gagal beruntun. Periksa lalu lanjutkan sesi.",
  daily_limit: "Batas kirim harian nomor klien tercapai. Lanjutkan besok, atau admin membuka kunci dengan alasan.",
  break: "Sedang istirahat antar batch. Tunggu hitung mundur selesai.",
  delay: "Tunggu jeda antar pesan selesai.",
};

/* ============================ Teks bawaan (A21) ============================ */

export function saveMessageTemplate(input: { id?: string; title: string; body: string; active: boolean }, adminName: string): Result {
  const d = db();
  const issues = validateMessageText(input.body, APP_HOST);
  if (hasErrors(issues)) return { ok: false, reason: "Teks belum valid.", fieldErrors: { body: issues.filter((i) => i.level === "error").map((i) => i.message).join(" ") } };
  if (input.title.trim().length < 2) return { ok: false, reason: "Isi judul teks.", fieldErrors: { title: "Isi judul teks." } };
  if (input.id) {
    const t = d.messageTemplates.find((x) => x.id === input.id);
    if (!t) return { ok: false, reason: "Teks tidak ditemukan." };
    Object.assign(t, { title: input.title.trim(), body: input.body, active: input.active, updatedAt: now() });
  } else {
    d.messageTemplates.push({ id: newId("wat"), title: input.title.trim(), body: input.body, active: input.active, sortOrder: d.messageTemplates.length + 1, updatedAt: now() });
  }
  audit({ actor: adminName, action: "wa_template_saved", summary: `Teks undangan bawaan "${input.title.trim()}" disimpan.` });
  return { ok: true };
}

/* ======================= Teks pilihan klien (C12 / A16) ======================= */

/** Klien boleh memilih teks sejak acara dibuat sampai teks dikunci admin. */
export function waTextEditable(order: Order) {
  return Boolean(order.eventId) && !["rejected", "cancelled", "expired", "completed", "results_held"].includes(order.status) && order.wa.status !== "approved";
}

export function clientSaveWaText(clientId: string, orderId: string, input: { templateId: string | null; text: string; submit: boolean }): Result {
  const d = db();
  const order = d.orders.find((o) => o.id === orderId && o.clientId === clientId);
  if (!order) return { ok: false, reason: "Pesanan tidak ditemukan." };
  if (!waTextEditable(order)) return { ok: false, reason: order.wa.status === "approved" ? "Teks sudah disetujui dan dikunci admin. Hubungi admin bila perlu diubah." : "Teks undangan belum bisa dipilih untuk pesanan ini." };
  if (input.templateId && !d.messageTemplates.some((t) => t.id === input.templateId && t.active)) return { ok: false, reason: "Teks bawaan tidak tersedia." };
  if (input.text.length > 5000) return { ok: false, reason: "Teks terlalu panjang." };
  const issues = validateMessageText(input.text, APP_HOST);
  if (input.submit && hasErrors(issues)) return { ok: false, reason: "Perbaiki teks sebelum dikirim ke admin.", fieldErrors: { text: issues.filter((i) => i.level === "error").map((i) => i.message).join(" ") } };
  order.wa = { ...order.wa, templateId: input.templateId, text: input.text, status: input.submit ? "submitted" : "draft", submittedAt: input.submit ? now() : order.wa.submittedAt, note: input.submit ? null : order.wa.note };
  order.updatedAt = now();
  if (input.submit) audit({ orderId, eventId: order.eventId, actor: "klien", action: "wa_text_submitted", summary: `Klien mengirim teks undangan WhatsApp ${order.orderNumber} untuk disetujui.` });
  return { ok: true };
}

/** A16: admin menyetujui (mengunci) atau meminta perubahan. Admin boleh menyunting sebelum menyetujui. */
export function reviewWaText(orderId: string, decision: "approve" | "request_changes", note: string, text: string | null, adminName: string): Result {
  const order = db().orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, reason: "Pesanan tidak ditemukan." };
  if (!order.eventId) return { ok: false, reason: "Acara pesanan belum dibuat." };
  if (order.wa.status === "approved") return { ok: false, reason: "Teks sudah disetujui. Ubah lewat Antrian Kirim (tercatat di riwayat)." };
  if (decision === "request_changes") {
    if (note.trim().length < 5) return { ok: false, reason: "Tulis catatan perubahan untuk klien.", fieldErrors: { note: "Wajib diisi." } };
    order.wa = { ...order.wa, status: "changes_requested", note: note.trim() };
    audit({ orderId, eventId: order.eventId, actor: adminName, action: "wa_text_changes_requested", summary: `Admin meminta perubahan teks undangan: ${note.trim()}` });
    return { ok: true };
  }
  const finalText = text ?? order.wa.text;
  const issues = validateMessageText(finalText, APP_HOST);
  if (hasErrors(issues)) return { ok: false, reason: "Teks belum valid.", fieldErrors: { text: issues.filter((i) => i.level === "error").map((i) => i.message).join(" ") } };
  order.wa = { ...order.wa, text: finalText, status: "approved", note: null, approvedAt: now(), approvedBy: adminName, submittedAt: order.wa.submittedAt ?? now() };
  order.updatedAt = now();
  const q = queueOf(order.eventId);
  if (q) {
    q.messageBody = finalText;
    q.messageTextLockedAt = now();
  }
  audit({ orderId, eventId: order.eventId, actor: adminName, action: "wa_text_approved", summary: `Teks undangan WhatsApp ${order.orderNumber} disetujui dan dikunci.` });
  return { ok: true };
}

/** F-WAQ-04: ubah teks setelah dikunci — hanya berlaku untuk pesan yang belum terkirim, tercatat. */
export function editLockedText(eventId: string, kind: "invitation" | "reminder", text: string, reason: string, adminName: string): Result {
  const queue = queueOf(eventId);
  if (!queue) return { ok: false, reason: "Antrian belum dibuat." };
  if (reason.trim().length < 5) return { ok: false, reason: "Tulis alasan perubahan.", fieldErrors: { reason: "Wajib diisi." } };
  const issues = validateMessageText(text, APP_HOST);
  if (hasErrors(issues)) return { ok: false, reason: "Teks belum valid.", fieldErrors: { text: issues.filter((i) => i.level === "error").map((i) => i.message).join(" ") } };
  if (kind === "invitation") {
    queue.messageBody = text;
    const { order } = eventCtx(eventId);
    if (order) order.wa = { ...order.wa, text };
  } else queue.reminderBody = text;
  queue.textHistory.push({ at: now(), by: adminName, reason: reason.trim(), kind });
  audit({ eventId, actor: adminName, action: "wa_text_changed_after_lock", summary: `Teks ${kind === "invitation" ? "undangan" : "pengingat"} diubah setelah dikunci: ${reason.trim()}. Berlaku untuk pesan yang belum terkirim.` });
  return { ok: true };
}

/* ============================== Antrian (A20) ============================== */

export type QueueSelection = { mode: "all" } | { mode: "categories"; categoryIds: string[] } | { mode: "guests"; guestIds: string[] };

/**
 * F-WAQ-10/11: buat antrian (sekali per acara) atau tambahkan tamu ke antrian yang ada.
 * Hanya untuk pesanan Siap disebar / Disebar dengan DP terverifikasi dan teks yang sudah disetujui.
 */
export function createOrExtendQueue(eventId: string, selection: QueueSelection, salutationByCategory: Record<string, string>, adminName: string): Result<{ added: number; needsFix: number }> {
  const d = db();
  const { event, order } = eventCtx(eventId);
  if (!event) return { ok: false, reason: "Acara tidak ditemukan." };
  const eligible = broadcastEligibility(order);
  if (!eligible.ok) return { ok: false, reason: eligible.reason };
  if (order!.wa.status !== "approved") return { ok: false, reason: "Teks undangan WhatsApp belum disetujui. Setujui teks di halaman pesanan terlebih dahulu." };
  for (const v of Object.values(salutationByCategory)) if (v && !(SALUTATIONS as readonly string[]).includes(v)) return { ok: false, reason: "Sapaan tidak dikenal." };

  let queue = queueOf(eventId);
  if (!queue) {
    queue = {
      id: newId("brd"),
      eventId,
      channel: "whatsapp_manual",
      providerTemplateName: "",
      messageBody: order!.wa.text,
      reminderBody: DEFAULT_REMINDER_BODY,
      messageTextLockedAt: order!.wa.approvedAt ?? now(),
      rules: { ...DEFAULT_RULES },
      clientSelfSend: false,
      clientPace: { ...EMPTY_PACE },
      salutationByCategory: {},
      textHistory: [],
      scheduledAt: null,
      status: "sending",
      createdBy: adminName,
      createdAt: now(),
    };
    d.broadcasts.push(queue);
  }
  Object.assign(queue.salutationByCategory, Object.fromEntries(Object.entries(salutationByCategory).filter(([, v]) => v !== undefined)));

  const inQueue = new Set(recipientsOf(queue.id).flatMap((r) => [r.guestId, ...r.mergedGuestIds]));
  const candidates = d.guests.filter((g) => g.eventId === eventId && g.source === "invited" && !inQueue.has(g.id));
  const chosen =
    selection.mode === "all"
      ? candidates
      : selection.mode === "categories"
        ? candidates.filter((g) => g.categoryId && selection.categoryIds.includes(g.categoryId))
        : candidates.filter((g) => selection.guestIds.includes(g.id));
  if (!chosen.length) return { ok: false, reason: "Tidak ada tamu baru untuk dimasukkan ke antrian." };
  let needsFix = 0;
  for (const g of chosen) {
    const r = newRecipient(queue, g);
    if (r.status === "needs_fix") needsFix++;
    d.recipients.push(r);
  }
  audit({ eventId, actor: adminName, action: "send_queue_created", summary: `${chosen.length} tamu masuk Antrian Kirim (${needsFix} perlu perbaikan nomor).` });
  return { ok: true, data: { added: chosen.length, needsFix } };
}

/**
 * Sinkron dengan perubahan tamu (dipanggil dari mutasi tamu):
 * F-WAQ-20 tamu susulan otomatis masuk sebagai Belum; nomor berubah → status dicek ulang.
 */
export function syncGuestToQueue(guestId: string, change: "insert" | "update" | "delete") {
  const d = db();
  if (change === "delete") {
    for (const r of d.recipients.filter((x) => x.guestId === guestId || x.mergedGuestIds.includes(guestId))) {
      if (r.guestId === guestId) {
        const [next, ...rest] = r.mergedGuestIds;
        if (next) Object.assign(r, { guestId: next, mergedGuestIds: rest, updatedAt: now() });
        else d.recipients = d.recipients.filter((x) => x.id !== r.id);
      } else r.mergedGuestIds = r.mergedGuestIds.filter((x) => x !== guestId);
    }
    return;
  }
  const g = guestById(guestId);
  if (!g || g.source !== "invited") return;
  const queue = queueOf(g.eventId);
  if (!queue || queue.channel !== "whatsapp_manual") return;
  const existing = d.recipients.find((r) => r.broadcastId === queue.id && (r.guestId === guestId || r.mergedGuestIds.includes(guestId)));
  if (!existing) {
    if (change === "insert") d.recipients.push(newRecipient(queue, g, queue.clientSelfSend && recipientsOf(queue.id).every((r) => r.assignedTo === "client") ? "client" : "team"));
    return;
  }
  if (existing.guestId !== guestId) return; // nomor tamu gabungan dikelola lewat baris utama
  const valid = Boolean(normalizePhone(g.phone));
  if (!valid && canTransition(existing.status, "needs_fix", "invalidate")) existing.status = "needs_fix";
  else if (valid && existing.status === "needs_fix") existing.status = "pending";
  existing.updatedAt = now();
}

export function updateRules(eventId: string, rules: SendRules, adminName: string): Result {
  const queue = queueOf(eventId);
  if (!queue) return { ok: false, reason: "Antrian belum dibuat." };
  const errors = validateRules(rules);
  if (Object.keys(errors).length) return { ok: false, reason: "Periksa aturan kirim.", fieldErrors: errors };
  queue.rules = { ...rules };
  audit({ eventId, actor: adminName, action: "send_rules_updated", summary: `Aturan kirim diubah: batch ${rules.batchSize}, jeda ${rules.delayMinSec}+${rules.delayJitterSec} dtk, istirahat ${Math.round(rules.breakMinSec / 60)} mnt, batas harian ${rules.dailyLimit}${rules.newAccount ? " (akun baru)" : ""}.` });
  return { ok: true };
}

/* ------------------------------ Kirim (tim) ------------------------------ */

function lockedByOther(r: BroadcastRecipient, me: string, at = Date.now()) {
  return r.lockedBy && r.lockedBy !== me && r.lockedUntil && Date.parse(r.lockedUntil) > at ? r.lockedBy.split("#")[0] : null;
}

/**
 * F-WAQ-13/14/26/31: operator menekan Kirim. Server memeriksa sesi, ritme, batas harian, dan kunci
 * baris, lalu mengembalikan link chat. Status TIDAK berubah di sini (F-WAQ-15).
 */
export function claimForTeam(eventId: string, recipientId: string, operator: string, tabId: string, mode: SendMode): Result<{ link: string; text: string; phone: string }> {
  const found = findRecipient(eventId, recipientId);
  if (!found) return { ok: false, reason: "Baris antrian tidak ditemukan." };
  const { queue, r } = found;
  const { event, order } = eventCtx(eventId);
  if (r.assignedTo !== "team") return { ok: false, reason: "Tamu ini bagian klien (kirim sendiri)." };
  if (r.status !== "pending") return { ok: false, reason: "Hanya tamu berstatus Belum yang bisa dikirim." };
  const session = runningSession(eventId);
  if (!session) return { ok: false, reason: "Mulai sesi kirim terlebih dahulu (setelah WhatsApp klien tertaut)." };
  const key = clientKeyOf(event!, order);
  const block = sendBlock(session.pace, dailySentCount(key, event!.timezone), queue.rules, new Date(), dailyUnlocked(key, event!.timezone));
  if (block) return { ok: false, reason: BLOCK_TEXT[block.kind] };
  const me = `${operator}#${tabId}`;
  const other = lockedByOther(r, me);
  if (other) return { ok: false, reason: `Tamu ini sedang diproses ${other}.` };
  const phone = normalizePhone(recipientGuests(r)[0]?.phone);
  if (!phone) return { ok: false, reason: "Nomor tamu tidak valid." };
  // Lepas kunci lain milik tab ini (satu tamu aktif per operator).
  for (const x of recipientsOf(queue.id)) if (x.lockedBy === me && x.id !== r.id) Object.assign(x, { lockedBy: null, lockedUntil: null });
  const t = Date.now();
  Object.assign(r, { lockedBy: me, lockedUntil: new Date(t + LOCK_MS).toISOString(), claimedAt: new Date(t).toISOString() });
  const text = renderRecipient(r, event!, order, queue);
  return { ok: true, data: { link: buildSendLink(phone, text, mode), text, phone } };
}

function applyOutcome(p: {
  eventId: string;
  queue: Broadcast;
  r: BroadcastRecipient;
  outcome: "sent" | "failed";
  reason: FailReason | null;
  note: string;
  actor: string;
  sender: "team" | "client";
  pace: SendPace;
  session: SendSession | null;
  event: DigivitEvent;
  order: Order | null;
}) {
  const { r, queue } = p;
  const at = new Date();
  const batchNo = p.pace.batchNo;
  const phone = normalizePhone(recipientGuests(r)[0]?.phone);
  Object.assign(r, {
    status: p.outcome,
    failReason: p.outcome === "failed" ? p.reason : null,
    error: p.outcome === "failed" ? (p.reason === "other" ? p.note.trim() : p.note.trim() || null) : null,
    sender: p.sender,
    sentBy: p.actor,
    sentAt: at.toISOString(),
    sessionId: p.session?.id ?? null,
    batchNo,
    phoneUsed: phone,
    lockedBy: null,
    lockedUntil: null,
    correctionRequestedAt: null,
    updatedAt: at.toISOString(),
  });
  db().sendLogs.push({ id: newId("slog"), recipientId: r.id, broadcastId: queue.id, eventId: p.eventId, clientKey: clientKeyOf(p.event, p.order), status: p.outcome, failReason: r.failReason, sender: p.sender, actor: p.actor, sessionId: p.session?.id ?? null, batchNo, attempt: r.attempt, kind: r.kind, phoneUsed: phone, at: at.toISOString() });
  return applyConfirmation(p.pace, p.outcome, queue.rules, at);
}

function validateOutcome(outcome: "sent" | "failed", reason: FailReason | null, note: string): string | null {
  if (outcome === "failed") {
    if (!reason || !(reason in FAIL_REASONS)) return "Pilih alasan gagal.";
    if (reason === "other" && note.trim().length < 3) return "Tulis catatan untuk alasan Lainnya.";
  }
  return null;
}

/** F-WAQ-15/16: operator mengonfirmasi Terkirim / Gagal (dengan alasan) setelah menekan Kirim. */
export function confirmForTeam(eventId: string, recipientId: string, outcome: "sent" | "failed", reason: FailReason | null, note: string, operator: string, tabId: string): Result<{ paused: boolean }> {
  const found = findRecipient(eventId, recipientId);
  if (!found) return { ok: false, reason: "Baris antrian tidak ditemukan." };
  const { queue, r } = found;
  if (!canTransition(r.status, outcome, "confirm")) return { ok: false, reason: "Status tamu ini sudah berubah. Muat ulang antrian." };
  if (r.assignedTo !== "team") return { ok: false, reason: "Tamu ini bagian klien (kirim sendiri)." };
  if (r.lockedBy !== `${operator}#${tabId}`) return { ok: false, reason: "Tekan Kirim untuk tamu ini terlebih dahulu (atau tamu sedang diproses operator lain)." };
  const bad = validateOutcome(outcome, reason, note);
  if (bad) return { ok: false, reason: bad, fieldErrors: { reason: bad } };
  const session = runningSession(eventId);
  if (!session) return { ok: false, reason: "Tidak ada sesi kirim berjalan." };
  const { event, order } = eventCtx(eventId);
  session.pace = applyOutcome({ eventId, queue, r, outcome, reason, note, actor: operator, sender: "team", pace: session.pace, session, event: event!, order });
  if (outcome === "sent") session.sentCount++;
  else session.failedCount++;
  const paused = Boolean(session.pace.pausedAt) && !session.pausedReason;
  if (paused) {
    session.pausedReason = `${queue.rules.failStreakLimit} pesan gagal berturut-turut. Kemungkinan nomor klien dibatasi WhatsApp atau daftar nomor bermasalah.`;
    audit({ eventId, actor: "Sistem", action: "send_session_paused", summary: `Sesi kirim dijeda otomatis: ${session.pausedReason}` });
  }
  return { ok: true, data: { paused } };
}

/** Lanjutkan sesi yang dijeda karena gagal beruntun (setelah admin memeriksa). */
export function resumeSession(eventId: string, note: string, adminName: string): Result {
  const s = runningSession(eventId);
  if (!s) return { ok: false, reason: "Tidak ada sesi berjalan." };
  if (!s.pace.pausedAt) return { ok: false, reason: "Sesi tidak sedang dijeda." };
  if (note.trim().length < 5) return { ok: false, reason: "Tulis hasil pemeriksaan.", fieldErrors: { note: "Wajib diisi." } };
  s.pace = { ...s.pace, pausedAt: null, failStreak: 0 };
  s.pausedReason = null;
  audit({ eventId, actor: adminName, action: "send_session_resumed", summary: `Sesi kirim dilanjutkan: ${note.trim()}` });
  return { ok: true };
}

/** Buka kunci batas harian (dengan alasan, tercatat). Berlaku sampai akhir hari. */
export function unlockDailyLimit(eventId: string, reason: string, adminName: string): Result {
  const { event, order } = eventCtx(eventId);
  if (!event) return { ok: false, reason: "Acara tidak ditemukan." };
  if (reason.trim().length < 5) return { ok: false, reason: "Tulis alasan membuka kunci.", fieldErrors: { reason: "Wajib diisi." } };
  const key = clientKeyOf(event, order);
  const date = localDay(new Date(), event.timezone);
  if (db().dailyUnlocks.some((u) => u.clientKey === key && u.date === date)) return { ok: false, reason: "Kunci hari ini sudah dibuka." };
  db().dailyUnlocks.push({ clientKey: key, date, reason: reason.trim(), by: adminName, at: now() });
  audit({ eventId, actor: adminName, action: "send_daily_limit_unlocked", summary: `Batas kirim harian dibuka untuk hari ini: ${reason.trim()}` });
  return { ok: true };
}

/* ------------------------------ Sesi kirim ------------------------------ */

export function scheduleSession(eventId: string, scheduledAt: string, deviceLabel: string, adminName: string): Result {
  const queue = queueOf(eventId);
  if (!queue) return { ok: false, reason: "Buat antrian terlebih dahulu." };
  if (!deviceLabel.trim()) return { ok: false, reason: "Isi nama perangkat.", fieldErrors: { deviceLabel: "Wajib diisi." } };
  db().sendSessions.push({ id: newId("ses"), eventId, broadcastId: queue.id, operator: adminName, deviceLabel: deviceLabel.trim(), status: "scheduled", scheduledAt, startedAt: null, endedAt: null, sentCount: 0, failedCount: 0, pace: { ...EMPTY_PACE }, pausedReason: null, logoutChecklist: null });
  audit({ eventId, actor: adminName, action: "send_session_scheduled", summary: `Sesi kirim dijadwalkan (${deviceLabel.trim()}).` });
  return { ok: true };
}

/** F-WAQ-30: mulai sesi setelah klien memindai QR. Satu sesi berjalan per acara; satu klien per perangkat. */
export function startSession(eventId: string, deviceLabel: string, adminName: string): Result {
  const d = db();
  const queue = queueOf(eventId);
  if (!queue) return { ok: false, reason: "Buat antrian terlebih dahulu." };
  if (runningSession(eventId)) return { ok: false, reason: "Sudah ada sesi berjalan untuk acara ini." };
  const label = deviceLabel.trim();
  if (!label) return { ok: false, reason: "Isi nama perangkat/laptop.", fieldErrors: { deviceLabel: "Wajib diisi." } };
  const busy = d.sendSessions.find((s) => s.status === "running" && s.deviceLabel.toLowerCase() === label.toLowerCase());
  if (busy) {
    const ev = d.events.find((e) => e.id === busy.eventId);
    return { ok: false, reason: `${label} masih tertaut untuk acara "${ev?.name ?? "lain"}". Satu sesi = satu klien: akhiri sesi itu dan logout dulu.`, fieldErrors: { deviceLabel: "Perangkat sedang dipakai." } };
  }
  const scheduled = d.sendSessions.find((s) => s.eventId === eventId && s.status === "scheduled");
  const t = now();
  if (scheduled) Object.assign(scheduled, { status: "running", startedAt: t, operator: adminName, deviceLabel: label });
  else d.sendSessions.push({ id: newId("ses"), eventId, broadcastId: queue.id, operator: adminName, deviceLabel: label, status: "running", scheduledAt: null, startedAt: t, endedAt: null, sentCount: 0, failedCount: 0, pace: { ...EMPTY_PACE }, pausedReason: null, logoutChecklist: null });
  audit({ eventId, actor: adminName, action: "send_session_started", summary: `Sesi kirim dimulai di ${label}.` });
  return { ok: true };
}

/** F-WAQ-32: sesi hanya bisa ditutup bila daftar periksa logout lengkap. */
export function endSession(eventId: string, checklist: { loggedOut: boolean; clientConfirmed: boolean; profileCleaned: boolean }, adminName: string): Result {
  const s = runningSession(eventId);
  if (!s) return { ok: false, reason: "Tidak ada sesi berjalan." };
  if (!checklistComplete(checklist)) return { ok: false, reason: "Centang seluruh daftar periksa logout sebelum menutup sesi." };
  const t = now();
  Object.assign(s, { status: "ended", endedAt: t, logoutChecklist: { ...checklist, at: t } });
  const queue = queueOf(eventId)!;
  for (const r of recipientsOf(queue.id)) if (r.lockedBy) Object.assign(r, { lockedBy: null, lockedUntil: null });
  audit({ eventId, actor: adminName, action: "send_session_ended", summary: `Sesi kirim diakhiri: ${s.sentCount} terkirim, ${s.failedCount} gagal. Logout WhatsApp Web dikonfirmasi.` });
  return { ok: true };
}

/* ----------------------- Kirim ulang, koreksi, gabung ----------------------- */

/** F-WAQ-19: kembali ke Belum, percobaan naik; jenis undangan ulang atau pengingat. */
export function resendRecipients(eventId: string, recipientIds: string[], kind: "invitation" | "reminder", adminName: string): Result<{ count: number }> {
  const queue = queueOf(eventId);
  if (!queue) return { ok: false, reason: "Antrian belum dibuat." };
  let count = 0;
  for (const r of recipientsOf(queue.id)) {
    if (!recipientIds.includes(r.id) || !canTransition(r.status, "pending", "resend")) continue;
    Object.assign(r, { status: "pending", attempt: r.attempt + 1, kind, failReason: null, error: null, lockedBy: null, lockedUntil: null, claimedAt: null, updatedAt: now() });
    count++;
  }
  if (!count) return { ok: false, reason: "Pilih tamu berstatus Terkirim atau Gagal untuk dikirim ulang." };
  audit({ eventId, actor: adminName, action: "send_resend", summary: `${count} tamu dimasukkan lagi ke antrian sebagai ${kind === "reminder" ? "pengingat" : "undangan ulang"}.` });
  return { ok: true, data: { count } };
}

function applyPhoneFix(eventId: string, r: BroadcastRecipient, phoneInput: string, actor: string, via: "admin" | "klien"): Result {
  const d = db();
  const phone = normalizePhone(phoneInput);
  if (!phone) return { ok: false, reason: "Nomor WhatsApp tidak valid.", fieldErrors: { phone: "Contoh: 0812-3456-7890." } };
  if (!canTransition(r.status, "pending", "fix_phone")) return { ok: false, reason: "Nomor hanya bisa dikoreksi untuk tamu Belum, Gagal, atau Perlu perbaikan." };
  const g = guestById(r.guestId);
  if (!g) return { ok: false, reason: "Tamu tidak ditemukan." };
  if (d.guests.some((x) => x.eventId === g.eventId && x.id !== g.id && x.phone === phone)) return { ok: false, reason: "Nomor ini sudah dipakai tamu lain di acara ini. Gabungkan pesannya bila memang satu orang.", fieldErrors: { phone: "Nomor sudah dipakai." } };
  const old = g.phone;
  g.phone = phone;
  g.updatedAt = now();
  const wasFailed = r.status === "failed";
  Object.assign(r, { status: "pending", failReason: null, error: null, correctionRequestedAt: null, attempt: wasFailed ? r.attempt + 1 : r.attempt, updatedAt: now() });
  audit({ eventId, actor, action: "guest_phone_changed", summary: `Nomor tamu "${g.name}" dikoreksi oleh ${via}${old ? "" : " (sebelumnya kosong)"}; masuk lagi ke antrian.` });
  return { ok: true };
}

/** F-WAQ-21: admin mengoreksi nomor dari baris Gagal/Perlu perbaikan. */
export function correctPhone(eventId: string, recipientId: string, phone: string, adminName: string): Result {
  const found = findRecipient(eventId, recipientId);
  if (!found) return { ok: false, reason: "Baris antrian tidak ditemukan." };
  return applyPhoneFix(eventId, found.r, phone, adminName, "admin");
}

/** F-WAQ-21: minta klien mengoreksi nomor (tampil di Status Undangan portal klien). */
export function requestCorrection(eventId: string, recipientIds: string[], adminName: string): Result<{ count: number }> {
  const queue = queueOf(eventId);
  if (!queue) return { ok: false, reason: "Antrian belum dibuat." };
  let count = 0;
  for (const r of recipientsOf(queue.id)) {
    if (!recipientIds.includes(r.id) || !(r.status === "failed" || r.status === "needs_fix")) continue;
    r.correctionRequestedAt = now();
    count++;
  }
  if (!count) return { ok: false, reason: "Pilih tamu Gagal atau Perlu perbaikan." };
  audit({ eventId, actor: adminName, action: "send_correction_requested", summary: `Klien diminta mengoreksi ${count} nomor tamu.` });
  return { ok: true, data: { count } };
}

export function setSalutation(eventId: string, recipientId: string, salutation: string | null): Result {
  const found = findRecipient(eventId, recipientId);
  if (!found) return { ok: false, reason: "Baris antrian tidak ditemukan." };
  if (salutation && !(SALUTATIONS as readonly string[]).includes(salutation)) return { ok: false, reason: "Sapaan tidak dikenal." };
  found.r.salutation = salutation || null;
  found.r.updatedAt = now();
  return { ok: true };
}

/** F-WAQ-12: gabung tamu bernomor sama menjadi satu pesan berisi beberapa link. */
export function mergeRecipients(eventId: string, recipientIds: string[], adminName: string): Result {
  const queue = queueOf(eventId);
  if (!queue) return { ok: false, reason: "Antrian belum dibuat." };
  const rows = recipientsOf(queue.id).filter((r) => recipientIds.includes(r.id));
  if (rows.length < 2) return { ok: false, reason: "Pilih minimal dua tamu bernomor sama." };
  if (rows.some((r) => r.status !== "pending")) return { ok: false, reason: "Hanya tamu berstatus Belum yang bisa digabung." };
  const phones = new Set(rows.map((r) => normalizePhone(guestById(r.guestId)?.phone)));
  if (phones.size !== 1 || phones.has(null)) return { ok: false, reason: "Tamu yang digabung harus memakai nomor yang sama." };
  const [primary, ...others] = rows;
  primary.mergedGuestIds = [...primary.mergedGuestIds, ...others.flatMap((o) => [o.guestId, ...o.mergedGuestIds])];
  primary.salutation = null;
  primary.updatedAt = now();
  const drop = new Set(others.map((o) => o.id));
  db().recipients = db().recipients.filter((r) => !drop.has(r.id));
  audit({ eventId, actor: adminName, action: "send_merged", summary: `${rows.length} tamu bernomor sama digabung menjadi satu pesan.` });
  return { ok: true };
}

export function splitRecipient(eventId: string, recipientId: string, adminName: string): Result {
  const found = findRecipient(eventId, recipientId);
  if (!found) return { ok: false, reason: "Baris antrian tidak ditemukan." };
  const { queue, r } = found;
  if (!r.mergedGuestIds.length) return { ok: false, reason: "Baris ini bukan pesan gabungan." };
  if (r.status !== "pending") return { ok: false, reason: "Hanya pesan gabungan berstatus Belum yang bisa dipisah." };
  for (const gid of r.mergedGuestIds) {
    const g = guestById(gid);
    if (g) db().recipients.push({ ...newRecipient(queue, g, r.assignedTo), attempt: r.attempt, kind: r.kind });
  }
  r.mergedGuestIds = [];
  r.updatedAt = now();
  audit({ eventId, actor: adminName, action: "send_split", summary: "Pesan gabungan dipisah kembali per tamu." });
  return { ok: true };
}

/* --------------------------- Klien kirim sendiri --------------------------- */

/** F-WAQ-40/43: tugaskan baris ke klien atau tim; tidak ada baris di dua daftar sekaligus. */
export function assignRecipients(eventId: string, recipientIds: string[] | "all_unsent", to: "team" | "client", adminName: string): Result<{ count: number }> {
  const queue = queueOf(eventId);
  if (!queue) return { ok: false, reason: "Antrian belum dibuat." };
  let count = 0;
  for (const r of recipientsOf(queue.id)) {
    const picked = recipientIds === "all_unsent" ? r.status !== "sent" : recipientIds.includes(r.id);
    if (!picked || r.status === "sent" || r.assignedTo === to) continue;
    if (r.lockedBy && r.lockedUntil && Date.parse(r.lockedUntil) > Date.now()) continue;
    r.assignedTo = to;
    r.updatedAt = now();
    count++;
  }
  queue.clientSelfSend = recipientsOf(queue.id).some((r) => r.assignedTo === "client");
  if (!count) return { ok: false, reason: "Tidak ada baris yang dipindahkan (yang sudah Terkirim atau sedang diproses tidak dipindah)." };
  audit({ eventId, actor: adminName, action: "send_assigned", summary: `${count} tamu dipindahkan ke ${to === "client" ? "klien (kirim sendiri)" : "tim Digivit"}.` });
  return { ok: true, data: { count } };
}

function clientQueue(clientId: string, orderId: string) {
  const order = db().orders.find((o) => o.id === orderId && o.clientId === clientId);
  if (!order?.eventId) return null;
  const queue = queueOf(order.eventId);
  if (!queue || !queue.clientSelfSend) return null;
  const event = db().events.find((e) => e.id === order.eventId)!;
  return { order, queue, event };
}

/** C13: klien menekan Kirim (wa.me). Aturan jeda/batch/batas harian yang sama (F-WAQ-42). */
export function claimForClient(clientId: string, orderId: string, recipientId: string, tabId: string): Result<{ link: string; text: string; phone: string }> {
  const ctx = clientQueue(clientId, orderId);
  if (!ctx) return { ok: false, reason: "Kirim sendiri tidak aktif untuk pesanan ini." };
  const r = db().recipients.find((x) => x.id === recipientId && x.broadcastId === ctx.queue.id);
  if (!r || r.assignedTo !== "client") return { ok: false, reason: "Tamu tidak ada di daftar Anda." };
  if (r.status !== "pending") return { ok: false, reason: "Hanya tamu berstatus Belum yang bisa dikirim." };
  const key = clientKeyOf(ctx.event, ctx.order);
  const block = sendBlock(ctx.queue.clientPace, dailySentCount(key, ctx.event.timezone), ctx.queue.rules, new Date(), dailyUnlocked(key, ctx.event.timezone));
  if (block) return { ok: false, reason: BLOCK_TEXT[block.kind].replace("admin membuka", "hubungi admin untuk membuka") };
  const phone = normalizePhone(recipientGuests(r)[0]?.phone);
  if (!phone) return { ok: false, reason: "Nomor tamu tidak valid." };
  const me = `klien#${tabId}`;
  const t = Date.now();
  Object.assign(r, { lockedBy: me, lockedUntil: new Date(t + LOCK_MS).toISOString(), claimedAt: new Date(t).toISOString() });
  const text = renderRecipient(r, ctx.event, ctx.order, ctx.queue);
  return { ok: true, data: { link: buildSendLink(phone, text, "mobile"), text, phone } };
}

export function confirmForClient(clientId: string, orderId: string, recipientId: string, outcome: "sent" | "failed", reason: FailReason | null, note: string, tabId: string): Result<{ paused: boolean }> {
  const ctx = clientQueue(clientId, orderId);
  if (!ctx) return { ok: false, reason: "Kirim sendiri tidak aktif untuk pesanan ini." };
  const r = db().recipients.find((x) => x.id === recipientId && x.broadcastId === ctx.queue.id);
  if (!r || r.assignedTo !== "client") return { ok: false, reason: "Tamu tidak ada di daftar Anda." };
  if (!canTransition(r.status, outcome, "confirm")) return { ok: false, reason: "Status tamu ini sudah berubah. Muat ulang halaman." };
  if (r.lockedBy !== `klien#${tabId}`) return { ok: false, reason: "Tekan Kirim untuk tamu ini terlebih dahulu." };
  const bad = validateOutcome(outcome, reason, note);
  if (bad) return { ok: false, reason: bad, fieldErrors: { reason: bad } };
  const client = db().clients.find((c) => c.id === clientId)!;
  ctx.queue.clientPace = applyOutcome({ eventId: ctx.event.id, queue: ctx.queue, r, outcome, reason, note, actor: `${client.name} (klien)`, sender: "client", pace: ctx.queue.clientPace, session: null, event: ctx.event, order: ctx.order });
  return { ok: true, data: { paused: Boolean(ctx.queue.clientPace.pausedAt) } };
}

/** Klien melanjutkan setelah jeda gagal beruntun (diminta memeriksa nomor & akun). */
export function clientResume(clientId: string, orderId: string): Result {
  const ctx = clientQueue(clientId, orderId);
  if (!ctx) return { ok: false, reason: "Kirim sendiri tidak aktif untuk pesanan ini." };
  ctx.queue.clientPace = { ...ctx.queue.clientPace, pausedAt: null, failStreak: 0 };
  audit({ orderId, eventId: ctx.event.id, actor: "klien", action: "send_client_resumed", summary: "Klien melanjutkan kirim sendiri setelah jeda gagal beruntun." });
  return { ok: true };
}

/** F-WAQ-21: klien mengoreksi nomor yang diminta admin. */
export function clientCorrectPhone(clientId: string, orderId: string, recipientId: string, phone: string): Result {
  const order = db().orders.find((o) => o.id === orderId && o.clientId === clientId);
  if (!order?.eventId) return { ok: false, reason: "Pesanan tidak ditemukan." };
  const found = findRecipient(order.eventId, recipientId);
  if (!found || !found.r.correctionRequestedAt) return { ok: false, reason: "Koreksi nomor untuk tamu ini tidak diminta admin." };
  const client = db().clients.find((c) => c.id === clientId)!;
  return applyPhoneFix(order.eventId, found.r, phone, `${client.name} (klien)`, "klien");
}

/* ------------------------------ Disebar ------------------------------ */

/** F-WAQ-25: admin menandai pesanan Disebar bila tidak ada lagi tamu berstatus Belum. */
export function markDistributed(eventId: string, adminName: string): Result {
  const { order } = eventCtx(eventId);
  const queue = queueOf(eventId);
  if (!queue || !order) return { ok: false, reason: "Antrian belum dibuat." };
  if (order.status !== "ready_to_send") return { ok: false, reason: "Pesanan tidak berstatus Siap disebar." };
  const rows = recipientsOf(queue.id);
  const pending = rows.filter((r) => r.status === "pending").length;
  if (pending) return { ok: false, reason: `Masih ada ${pending} tamu berstatus Belum.` };
  const sent = rows.filter((r) => r.status === "sent").length;
  setOrderStatus(order, "sent", "admin", `Undangan dikirim lewat Antrian Kirim: ${sent} terkirim, ${rows.filter((r) => r.status === "failed").length} gagal, ${rows.filter((r) => r.status === "needs_fix").length} perlu perbaikan.`);
  queue.status = "done";
  audit({ orderId: order.id, eventId, actor: adminName, action: "order_distributed", summary: `Pesanan ${order.orderNumber} ditandai Disebar.` });
  return { ok: true };
}

/** F-WAQ-61: admin memilih kalimat pembuka pemberitahuan awal untuk acara ini. */
export function setNoticeOpening(eventId: string, opening: NoticeOpening, adminName: string): Result {
  const ev = db().events.find((e) => e.id === eventId);
  if (!ev) return { ok: false, reason: "Acara tidak ditemukan." };
  if (ev.noticeOpening === opening) return { ok: true };
  ev.noticeOpening = opening;
  ev.updatedAt = now();
  audit({ eventId, orderId: ev.orderId, actor: adminName, action: "notice_opening_set", summary: `Pembuka pemberitahuan awal diganti ke "${NOTICE_OPENINGS[opening].label}".` });
  return { ok: true };
}

/**
 * Klausul 7.4 disetujui klien di luar portal (WhatsApp/tatap muka/lainnya), dicatat admin.
 * Hanya untuk pesanan tanpa persetujuan portal dan belum punya catatan; tidak diisi mundur otomatis.
 */
export function recordWaClause(orderId: string, input: { via: WaClauseVia; agreedOn: string; note: string }, adminName: string): Result {
  const d = db();
  const order = d.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, reason: "Pesanan tidak ditemukan." };
  if (order.waClauseAcceptedAt) return { ok: false, reason: "Klien sudah menyetujui klausul lewat portal." };
  if (order.waClauseRecord) return { ok: false, reason: "Persetujuan klausul sudah dicatat." };
  const tz = order.eventDetails.timezone;
  const errors = validateClauseRecord(input, localDay(new Date(), tz));
  if (Object.keys(errors).length) return { ok: false, reason: "Periksa kembali isian persetujuan.", fieldErrors: errors };
  order.waClauseRecord = { via: input.via, agreedOn: input.agreedOn, note: input.note.trim(), recordedBy: adminName, recordedAt: now() };
  order.updatedAt = now();
  audit({ orderId, eventId: order.eventId, actor: adminName, action: "wa_clause_recorded", summary: `Persetujuan klausul pengiriman WhatsApp (draf) dicatat untuk ${order.orderNumber}: lewat ${input.via}, ${input.agreedOn}.` });
  return { ok: true };
}

/** Rules efektif untuk tampilan. */
export const rulesView = (r: SendRules) => effectiveRules(r);
