import "server-only";
import { connection } from "next/server";
import { broadcastEligibility } from "@/lib/domain/orders";
import { formatPhone, maskPhone, normalizePhone } from "@/lib/domain/phone";
import {
  MESSAGE_VARIABLES,
  dailyQuota,
  dailyWarning,
  duplicatePhoneGroups,
  effectiveRules,
  estimateDays,
  queueOrder,
  renderMessage,
  scheduleWarnings,
  sendBlock,
  sessionOverdue,
  waClauseState,
  type MessageVars,
} from "@/lib/domain/send-queue";
import type { BroadcastRecipient, DigivitEvent, Guest, Order, SendSession } from "@/lib/domain/types";
import { requireAdmin } from "@/lib/auth";
import { db } from "./mock-db";
import { readAs, SERVICE_READER } from "./unit";

/** Baca panel admin: sesi admin diperiksa di sini, RLS vendor berlaku. */
async function adminView<T>(fn: () => T): Promise<T> {
  await connection();
  return readAs(await requireAdmin(), fn);
}

/** Baca portal klien SETELAH sesi klien diperiksa pemanggil (kepemilikan dicek per clientId). */
async function serverView<T>(fn: () => T): Promise<T> {
  await connection();
  return readAs(SERVICE_READER, fn);
}
import {
  clientKeyOf,
  dailySentCount,
  dailyUnlocked,
  messageVarsFor,
  queueOf,
  recipientGuests,
  recipientsOf,
  renderRecipient,
  runningSession,
  waTextEditable,
} from "./send-queue";

/** Lapisan baca Antrian Kirim (admin A20/A21, klien C10/C12/C13). */

export type OpenedState = { opened: boolean; via: "open" | "rsvp" | "checkin" | null; at: string | null };

/**
 * F-WAQ-50/55: "sudah membuka" = pembukaan link tercatat (Tahap 5), atau sudah RSVP, atau sudah check-in.
 * Pencatatan pembukaan link lewat sendBeacon menyusul bersama halaman undangan di Tahap 5.
 */
export function openedState(guestId: string): OpenedState {
  const d = db();
  const open = d.invitationOpens.find((o) => o.guestId === guestId);
  if (open) return { opened: true, via: "open", at: open.firstOpenedAt };
  const rsvp = d.rsvps.find((r) => r.guestId === guestId && r.status !== "pending");
  if (rsvp) return { opened: true, via: "rsvp", at: rsvp.respondedAt };
  const ci = d.checkins.find((c) => c.guestId === guestId && c.status === "valid");
  if (ci) return { opened: true, via: "checkin", at: ci.checkedInAt };
  return { opened: false, via: null, at: null };
}

function categoryInfo(eventId: string) {
  const cats = db().categories.filter((c) => c.eventId === eventId);
  return { cats, byId: new Map(cats.map((c, i) => [c.id, { ...c, index: i }])) };
}

function rowView(r: BroadcastRecipient, event: DigivitEvent, order: Order | null, dupIds: Set<string>) {
  const queue = queueOf(event.id)!;
  const guests = recipientGuests(r);
  const primary = guests[0];
  const { byId } = categoryInfo(event.id);
  const cat = primary?.categoryId ? byId.get(primary.categoryId) : undefined;
  const phone = normalizePhone(primary?.phone);
  const lockActive = Boolean(r.lockedBy && r.lockedUntil && Date.parse(r.lockedUntil) > Date.now());
  const opened = guests.map((g) => openedState(g.id));
  return {
    id: r.id,
    guestIds: guests.map((g) => g.id),
    name: guests.map((g) => g.name).join(" & "),
    names: guests.map((g) => g.name),
    institution: primary?.institution ?? null,
    category: cat ? { id: cat.id, name: cat.name, color: cat.color } : null,
    categoryIndex: cat ? cat.index : 999,
    phone,
    phoneLabel: phone ? formatPhone(phone) : primary?.phone ? `${primary.phone} (tidak valid)` : "Tanpa nomor",
    status: r.status,
    failReason: r.failReason,
    note: r.error,
    sender: r.sender,
    assignedTo: r.assignedTo,
    attempt: r.attempt,
    kind: r.kind,
    batchNo: r.batchNo,
    sentAt: r.sentAt,
    sentBy: r.sentBy,
    opened: { opened: opened.length > 0 && opened.every((o) => o.opened), via: opened.find((o) => o.via)?.via ?? null, at: opened.find((o) => o.at)?.at ?? null },
    lockedBy: lockActive ? r.lockedBy : null,
    correctionRequested: Boolean(r.correctionRequestedAt),
    salutation: r.salutation,
    defaultSalutation: guests.length > 1 ? "" : cat ? queue.salutationByCategory[cat.id] ?? "" : "",
    merged: guests.length > 1,
    duplicate: dupIds.has(r.id),
    text: renderRecipient(r, event, order, queue),
  };
}

export type QueueRowView = ReturnType<typeof rowView>;

export function summarize(rows: { status: string; opened: { opened: boolean }; assignedTo: string }[]) {
  const c = (s: string) => rows.filter((r) => r.status === s).length;
  const sentRows = rows.filter((r) => r.status === "sent");
  return {
    total: rows.length,
    pending: c("pending"),
    sent: c("sent"),
    failed: c("failed"),
    needsFix: c("needs_fix"),
    opened: sentRows.filter((r) => r.opened.opened).length,
    client: rows.filter((r) => r.assignedTo === "client").length,
  };
}

function sessionView(s: SendSession, tz: DigivitEvent["timezone"]) {
  return {
    id: s.id,
    status: s.status,
    operator: s.operator,
    deviceLabel: s.deviceLabel,
    scheduledAt: s.scheduledAt,
    startedAt: s.startedAt,
    endedAt: s.endedAt,
    sentCount: s.sentCount,
    failedCount: s.failedCount,
    pace: s.pace,
    pausedReason: s.pausedReason,
    overdue: sessionOverdue(s, new Date(), tz),
    checklist: s.logoutChecklist,
  };
}

/** A20: seluruh data Antrian Kirim satu acara. */
export async function getQueueBoard(eventId: string) {
  return adminView(() => {
    const d = db();
    const event = d.events.find((e) => e.id === eventId);
    if (!event) return null;
    const order = event.orderId ? d.orders.find((o) => o.id === event.orderId) ?? null : null;
    const queue = queueOf(eventId);
    const eligibility = broadcastEligibility(order);
    const { cats } = categoryInfo(eventId);
    const nowDate = new Date();
    const key = clientKeyOf(event, order);
    const dailySent = dailySentCount(key, event.timezone, nowDate);
    const unlocked = dailyUnlocked(key, event.timezone, nowDate);

    let rows: QueueRowView[] = [];
    if (queue) {
      const raw = recipientsOf(queue.id);
      const dup = duplicatePhoneGroups(raw.filter((r) => r.status === "pending" || r.status === "needs_fix").map((r) => ({ id: r.id, phone: normalizePhone(recipientGuests(r)[0]?.phone) })));
      const dupIds = new Set([...dup.values()].flat());
      rows = queueOrder(raw.map((r) => rowView(r, event, order, dupIds)));
    }
    const inQueue = new Set(rows.flatMap((r) => r.guestIds));
    const notInQueue = d.guests.filter((g) => g.eventId === eventId && g.source === "invited" && !inQueue.has(g.id));
    const running = runningSession(eventId);
    const sessions = d.sendSessions.filter((s) => s.eventId === eventId).sort((a, z) => (z.startedAt ?? z.scheduledAt ?? "").localeCompare(a.startedAt ?? a.scheduledAt ?? ""));
    const rules = queue ? queue.rules : null;
    const summary = summarize(rows);
    return structuredClone({
      nowIso: nowDate.toISOString(),
      event: { id: event.id, name: event.name, startsAt: event.startsAt, timezone: event.timezone, noticeOpening: event.noticeOpening },
      order: order ? { id: order.id, orderNumber: order.orderNumber, status: order.status, wa: order.wa, clause: waClauseState(order) } : null,
      eligibility: eligibility.ok ? { ok: true as const, reason: null } : { ok: false as const, reason: eligibility.reason },
      textApproved: order?.wa.status === "approved",
      queue: queue
        ? {
            id: queue.id,
            messageBody: queue.messageBody,
            reminderBody: queue.reminderBody,
            rules: queue.rules,
            effective: effectiveRules(queue.rules),
            clientSelfSend: queue.clientSelfSend,
            salutationByCategory: queue.salutationByCategory,
            textHistory: queue.textHistory,
            status: queue.status,
          }
        : null,
      rows,
      summary,
      categories: cats.map((c) => ({ id: c.id, name: c.name, color: c.color, notInQueue: notInQueue.filter((g) => g.categoryId === c.id).length })),
      notInQueue: notInQueue.map((g) => ({ id: g.id, name: g.name, categoryId: g.categoryId, hasPhone: Boolean(normalizePhone(g.phone)) })),
      session: running ? sessionView(running, event.timezone) : null,
      scheduledSessions: sessions.filter((s) => s.status === "scheduled").map((s) => sessionView(s, event.timezone)),
      sessionHistory: sessions.filter((s) => s.status === "ended").map((s) => sessionView(s, event.timezone)),
      deviceLabels: [...new Set(d.sendSessions.map((s) => s.deviceLabel))],
      pacing: {
        block: running && rules ? sendBlock(running.pace, dailySent, rules, nowDate, unlocked) : null,
        dailySent,
        dailyLimit: rules ? effectiveRules(rules).dailyLimit : 0,
        dailyWarning: rules ? dailyWarning(dailySent, rules) : false,
        unlocked,
        quota: rules ? dailyQuota(dailySent, rules, unlocked, summary.pending) : null,
      },
      warnings: scheduleWarnings(nowDate, event.startsAt, event.timezone),
      estimateDays: rules ? estimateDays(summary.pending, rules) : 0,
      canMarkDistributed: Boolean(queue && order?.status === "ready_to_send" && summary.pending === 0 && summary.total > 0),
    });
  });
}

export type QueueBoard = NonNullable<Awaited<ReturnType<typeof getQueueBoard>>>;

/** Indeks Antrian Kirim (menggantikan indeks Broadcast). */
export async function listSendQueueOverview() {
  return adminView(() => {
    const d = db();
    return structuredClone(
      d.events
        .filter((e) => e.status !== "archived")
        .map((e) => {
          const order = e.orderId ? d.orders.find((o) => o.id === e.orderId) ?? null : null;
          const queue = queueOf(e.id);
          const rows = queue ? recipientsOf(queue.id) : [];
          const c = (s: string) => rows.filter((r) => r.status === s).length;
          return {
            event: e,
            orderStatus: order?.status ?? null,
            waStatus: order?.wa.status ?? null,
            eligible: broadcastEligibility(order).ok,
            hasQueue: Boolean(queue),
            total: rows.length,
            sent: c("sent"),
            failed: c("failed"),
            pending: c("pending"),
            needsFix: c("needs_fix"),
            running: Boolean(runningSession(e.id)),
          };
        })
        .sort((a, z) => a.event.startsAt.localeCompare(z.event.startsAt)),
    );
  });
}

/** F-WAQ-33: sesi berjalan yang melewati batas (peringatan dashboard). */
export function listOverdueSessions() {
  const d = db();
  return d.sendSessions
    .filter((s) => s.status === "running")
    .map((s) => {
      const ev = d.events.find((e) => e.id === s.eventId)!;
      return { id: s.id, eventId: s.eventId, eventName: ev.name, deviceLabel: s.deviceLabel, startedAt: s.startedAt, overdue: sessionOverdue(s, new Date(), ev.timezone) };
    })
    .filter((s) => s.overdue);
}

/* ================================ Klien ================================ */

function ownedOrder(clientId: string, orderId: string) {
  return db().orders.find((o) => o.id === orderId && o.clientId === clientId) ?? null;
}

const SAMPLE_VARS = Object.fromEntries(MESSAGE_VARIABLES.map((v) => [v.key, v.sample])) as MessageVars;

/** C12: pilih & sunting teks undangan. Pratinjau memakai tamu sungguhan (F-WAQ-03). */
export async function getClientWaText(clientId: string, orderId: string) {
  return serverView(() => {
    const d = db();
    const order = ownedOrder(clientId, orderId);
    if (!order) return null;
    const event = order.eventId ? d.events.find((e) => e.id === order.eventId) ?? null : null;
    const previewGuests: { id: string; name: string; vars: MessageVars }[] = [];
    if (event) {
      const q = queueOf(event.id) ?? { salutationByCategory: {} };
      const guests = d.guests.filter((g) => g.eventId === event.id && g.source === "invited").slice(0, 6);
      for (const g of guests) previewGuests.push({ id: g.id, name: g.name, vars: messageVarsFor({ guestId: g.id, mergedGuestIds: [], salutation: null }, event, order, q) });
    }
    return structuredClone({
      order: { id: order.id, orderNumber: order.orderNumber, status: order.status, eventName: order.eventDetails.name },
      wa: order.wa,
      editable: waTextEditable(order),
      hasEvent: Boolean(event),
      noticeOpening: event?.noticeOpening ?? ("neutral" as const),
      templates: d.messageTemplates.filter((t) => t.active).sort((a, z) => a.sortOrder - z.sortOrder).map((t) => ({ id: t.id, title: t.title, body: t.body })),
      sampleVars: previewGuests[0]?.vars ?? SAMPLE_VARS,
      previewGuests,
    });
  });
}

/** C10: ringkasan status undangan + daftar koreksi nomor yang diminta admin. */
export function clientSendStatus(order: Order) {
  const d = db();
  if (!order.eventId) return null;
  const queue = queueOf(order.eventId);
  if (!queue) return { hasQueue: false as const, waStatus: order.wa.status };
  const event = d.events.find((e) => e.id === order.eventId)!;
  const rows = recipientsOf(queue.id).map((r) => {
    const gs = recipientGuests(r);
    return { r, gs, opened: { opened: gs.length > 0 && gs.every((g) => openedState(g.id).opened) } };
  });
  const summary = summarize(rows.map((x) => ({ status: x.r.status, opened: x.opened, assignedTo: x.r.assignedTo })));
  return {
    hasQueue: true as const,
    waStatus: order.wa.status,
    summary,
    selfSend: queue.clientSelfSend,
    tz: event.timezone,
    corrections: rows
      .filter((x) => x.r.correctionRequestedAt && (x.r.status === "failed" || x.r.status === "needs_fix"))
      .map((x) => ({ id: x.r.id, name: x.gs.map((g) => g.name).join(" & "), phone: maskPhone(normalizePhone(x.gs[0]?.phone)), reason: x.r.status === "needs_fix" ? "Nomor kosong atau tidak valid" : x.r.failReason === "not_on_whatsapp" ? "Nomor tidak terdaftar di WhatsApp" : "Nomor salah / milik orang lain" })),
  };
}

export async function getClientSendStatus(clientId: string, orderId: string) {
  return serverView(() => {
    const order = ownedOrder(clientId, orderId);
    if (!order) return null;
    return structuredClone(clientSendStatus(order));
  });
}

/** C13: daftar tamu bagian klien (nomor lengkap karena klien memang perlu mengirim, 7.3). */
export async function getClientSelfSend(clientId: string, orderId: string) {
  return serverView(() => {
    const d = db();
    const order = ownedOrder(clientId, orderId);
    if (!order?.eventId) return null;
    const queue = queueOf(order.eventId);
    const event = d.events.find((e) => e.id === order.eventId)!;
    if (!queue || !queue.clientSelfSend) return structuredClone({ active: false as const, order: { id: order.id, orderNumber: order.orderNumber, eventName: event.name } });
    const key = clientKeyOf(event, order);
    const nowDate = new Date();
    const dailySent = dailySentCount(key, event.timezone, nowDate);
    const unlocked = dailyUnlocked(key, event.timezone, nowDate);
    const raw = recipientsOf(queue.id).filter((r) => r.assignedTo === "client");
    const rows = queueOrder(raw.map((r) => rowView(r, event, order, new Set()))).map((r) => ({ ...r, sentBy: r.sender === "client" ? "Anda" : r.sentBy }));
    return structuredClone({
      active: true as const,
      nowIso: nowDate.toISOString(),
      order: { id: order.id, orderNumber: order.orderNumber, eventName: event.name },
      rows,
      summary: summarize(rows),
      rules: effectiveRules(queue.rules),
      pacing: {
        block: sendBlock(queue.clientPace, dailySent, queue.rules, nowDate, unlocked),
        pace: queue.clientPace,
        dailySent,
        dailyLimit: effectiveRules(queue.rules).dailyLimit,
        dailyWarning: dailyWarning(dailySent, queue.rules),
      },
      warnings: scheduleWarnings(nowDate, event.startsAt, event.timezone),
    });
  });
}

export type ClientSelfSend = NonNullable<Awaited<ReturnType<typeof getClientSelfSend>>>;

/** Ringkasan kirim untuk kartu beranda/tamu klien & tabel tamu admin: status terbaru per tamu. */
export function latestDeliveryByGuest(eventId: string) {
  const d = db();
  const ids = new Set(d.broadcasts.filter((b) => b.eventId === eventId).map((b) => b.id));
  const out = new Map<string, BroadcastRecipient>();
  for (const r of d.recipients) {
    if (!ids.has(r.broadcastId)) continue;
    for (const gid of [r.guestId, ...r.mergedGuestIds]) out.set(gid, r);
  }
  return out;
}

export function guestDelivery(g: Guest, latest: Map<string, BroadcastRecipient>) {
  const r = latest.get(g.id);
  return r ? { status: r.status, error: r.failReason ? r.failReason : r.error } : null;
}

/** A16: judul teks bawaan + contoh teks untuk tamu pertama (atau data contoh bila belum ada tamu). */
export function waTextInfo(orderId: string) {
  const d = db();
  const order = d.orders.find((o) => o.id === orderId);
  const templateTitle = order?.wa.templateId ? d.messageTemplates.find((t) => t.id === order.wa.templateId)?.title ?? null : null;
  const event = order?.eventId ? d.events.find((e) => e.id === order.eventId) ?? null : null;
  return { templateTitle, sample: order ? waTextSampleFor(order) : "", noticeOpening: event?.noticeOpening ?? null };
}

function waTextSampleFor(order: Order) {
  const d = db();
  if (!order.wa.text) return "";
  const event = order.eventId ? d.events.find((e) => e.id === order.eventId) : null;
  const g = event ? d.guests.find((x) => x.eventId === event.id && x.source === "invited") : null;
  const vars = event && g ? messageVarsFor({ guestId: g.id, mergedGuestIds: [], salutation: null }, event, order, queueOf(event.id) ?? { salutationByCategory: {} }) : SAMPLE_VARS;
  return renderMessage(order.wa.text, vars, g?.id ?? "contoh");
}

/** A21: teks undangan bawaan (aktif & nonaktif). */
export async function listMessageTemplates() {
  return adminView(() => {
    const d = db();
    return structuredClone(
      [...d.messageTemplates]
        .sort((a, z) => a.sortOrder - z.sortOrder)
        .map((t) => ({ ...t, usedBy: d.orders.filter((o) => o.wa.templateId === t.id).length, sample: renderMessage(t.body, SAMPLE_VARS, t.id) })),
    );
  });
}
