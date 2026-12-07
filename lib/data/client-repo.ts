import "server-only";
import { connection } from "next/server";
import { canClientEditGuests, clientNextAction, orderProgress } from "@/lib/domain/client-portal";
import { attendanceSummary } from "@/lib/domain/guests";
import { TEMPLATES } from "@/lib/domain/templates";
import type { Order } from "@/lib/domain/types";
import { db } from "./mock-db";
import { readAs, SERVICE_READER } from "./unit";
import { getPublicVendorSettings } from "./vendor-store";
import { clientSendStatus, latestDeliveryByGuest, openedState } from "./send-queue-repo";
import { waTextEditable } from "./send-queue";

/**
 * Lapisan baca portal klien. Semua fungsi difilter `clientId` dari sesi (padanan RLS
 * `client_id`). Data internal admin (catatan internal, audit, data acara lain) tidak ikut.
 */

/**
 * Baca sebagai server (service role) SETELAH sesi klien/token diperiksa pemanggil;
 * setiap fungsi tetap memfilter clientId/token sendiri. Pesanan kedaluwarsa ditutup di readAs.
 */
async function serverView<T>(fn: () => T): Promise<T> {
  await connection();
  return readAs(SERVICE_READER, fn);
}

/** Status undangan per tamu dari Antrian Kirim (C10): Terkirim/Gagal/Belum/Perlu perbaikan + sudah membuka. */
function deliverySummary(eventId: string | null) {
  if (!eventId) return null;
  const d = db();
  const guests = d.guests.filter((g) => g.eventId === eventId && g.source === "invited");
  const latest = latestDeliveryByGuest(eventId);
  const st = (g: { id: string }) => latest.get(g.id)?.status ?? "";
  const count = (s: string[]) => guests.filter((g) => s.includes(st(g))).length;
  const sentGuests = guests.filter((g) => ["sent", "delivered", "read"].includes(st(g)));
  return {
    total: guests.length,
    sent: sentGuests.length,
    opened: sentGuests.filter((g) => openedState(g.id).opened).length,
    failed: count(["failed"]),
    needsFix: count(["needs_fix"]),
    pending: count(["pending", "queued"]),
    notSent: guests.filter((g) => !latest.has(g.id)).length,
  };
}

function orderCard(o: Order) {
  const d = db();
  const payments = d.payments.filter((p) => p.orderId === o.id);
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    paymentStatus: o.paymentStatus,
    resultsLocked: o.resultsLocked,
    eventDetails: o.eventDetails,
    packageName: o.packageSnapshot.name,
    totalAmount: o.totalAmount,
    createdAt: o.createdAt,
    progress: orderProgress(o),
    next: clientNextAction(o, payments),
    openBill: payments.find((p) => p.status === "pending" || p.status === "rejected" || p.status === "awaiting_verification") ?? null,
    delivery: deliverySummary(o.eventId),
    stats: o.eventId ? statsFor(o.eventId) : null,
  };
}

function statsFor(eventId: string) {
  const d = db();
  const guests = d.guests.filter((g) => g.eventId === eventId);
  const ids = new Set(guests.map((g) => g.id));
  return attendanceSummary(guests, d.checkins.filter((c) => c.eventId === eventId), d.rsvps.filter((r) => ids.has(r.guestId)));
}

export async function getClientHome(clientId: string) {
  return serverView(() => {
    const d = db();
    const client = d.clients.find((c) => c.id === clientId)!;
    const orders = d.orders.filter((o) => o.clientId === clientId).map(orderCard);
    const stopped = new Set(["rejected", "cancelled", "expired", "completed"]);
    const active = orders.filter((o) => !stopped.has(o.status)).sort((a, z) => a.eventDetails.startsAt.localeCompare(z.eventDetails.startsAt));
    return structuredClone({
      client: { name: client.name, email: client.email },
      active,
      past: orders.filter((o) => stopped.has(o.status)).sort((a, z) => z.createdAt.localeCompare(a.createdAt)),
      drafts: d.orderDrafts
        .filter((x) => x.clientId === clientId)
        .sort((a, z) => z.updatedAt.localeCompare(a.updatedAt))
        .map((x) => ({ id: x.id, name: x.data.event.name || "Pesanan tanpa nama", step: x.step, updatedAt: x.updatedAt })),
    });
  });
}

export type ClientHome = Awaited<ReturnType<typeof getClientHome>>;
export type ClientOrderCard = ClientHome["active"][number];

export async function getClientOrder(clientId: string, orderId: string) {
  return serverView(() => {
    const d = db();
    const order = d.orders.find((o) => o.id === orderId && o.clientId === clientId);
    if (!order) return null;
    const payments = d.payments.filter((p) => p.orderId === order.id).sort((a, z) => a.createdAt.localeCompare(z.createdAt));
    const event = order.eventId ? d.events.find((e) => e.id === order.eventId) ?? null : null;
    const { adminNotes: _internal, isNew: _n, ...safeOrder } = order;
    void _internal;
    void _n;
    return structuredClone({
      order: safeOrder,
      card: orderCard(order),
      logs: d.orderLogs.filter((l) => l.orderId === order.id).sort((a, z) => a.createdAt.localeCompare(z.createdAt)),
      payments: payments.map((p) => ({ ...p, proof: d.paymentProofs.some((x) => x.paymentId === p.id) })),
      invoices: d.invoices.filter((i) => i.orderId === order.id).sort((a, z) => a.issuedAt.localeCompare(z.issuedAt)),
      event: event ? { id: event.id, name: event.name, startsAt: event.startsAt, timezone: event.timezone, status: event.status } : null,
      invitation: event ? d.invitations.find((i) => i.eventId === event.id) ?? null : null,
      photos: d.orderPhotos.filter((p) => p.orderId === order.id).map((p) => p.id),
      canEditGuests: canClientEditGuests(order.status),
      template: TEMPLATES.find((t) => t.id === order.requestedTemplateId) ?? null,
      sendStatus: clientSendStatus(order),
      waTextEditable: waTextEditable(order),
    });
  });
}

export type ClientOrderDetail = NonNullable<Awaited<ReturnType<typeof getClientOrder>>>;

export async function getClientDraft(clientId: string, draftId: string) {
  return serverView(() => {
    const draft = db().orderDrafts.find((x) => x.id === draftId && x.clientId === clientId);
    return draft ? structuredClone(draft) : null;
  });
}

export { listActivePackages } from "./vendor-store";

export async function getVendorContact() {
  const s = await getPublicVendorSettings();
  return { name: s.vendorName, whatsapp: s.contactWhatsapp, qrisMerchantName: s.qrisMerchantName };
}

/** Daftar tamu pesanan untuk klien (desain 7.7). Sebelum acara dibuat: daftar di pesanan. */
export async function getClientGuests(clientId: string, orderId: string) {
  return serverView(() => {
    const d = db();
    const order = d.orders.find((o) => o.id === orderId && o.clientId === clientId);
    if (!order) return null;
    const base = { orderId: order.id, orderNumber: order.orderNumber, eventName: order.eventDetails.name, status: order.status, maxInvites: order.packageSnapshot.maxInvites, canEdit: canClientEditGuests(order.status), resultsLocked: order.resultsLocked };
    if (!order.eventId) {
      return structuredClone({
        ...base,
        mode: "draft" as const,
        timezone: order.eventDetails.timezone,
        rows: order.draftGuests.map((g, i) => ({ key: String(i), name: g.name, phone: g.phone, email: null as string | null, institution: g.institution, category: g.category, invite: null as string | null, rsvp: null as string | null, rsvpMessage: null as string | null, checkedInAt: null as string | null })),
        stats: null,
      });
    }
    const event = d.events.find((e) => e.id === order.eventId)!;
    const guests = d.guests.filter((g) => g.eventId === event.id && g.source === "invited");
    const cats = new Map(d.categories.filter((c) => c.eventId === event.id).map((c) => [c.id, c.name]));
    const rsvp = new Map(d.rsvps.map((r) => [r.guestId, r.status]));
    const rsvpMsg = new Map(d.rsvps.map((r) => [r.guestId, r.message]));
    const valid = new Map(d.checkins.filter((c) => c.eventId === event.id && c.status === "valid").map((c) => [c.guestId, c.checkedInAt]));
    const latest = latestDeliveryByGuest(event.id);
    const delivery = new Map([...latest].map(([gid, r]) => [gid, r.status as string]));
    return structuredClone({
      ...base,
      mode: "event" as const,
      timezone: event.timezone,
      rows: guests
        .map((g) => ({ key: g.id, name: g.name, phone: g.phone, email: g.email, institution: g.institution, category: g.categoryId ? cats.get(g.categoryId) ?? null : null, invite: delivery.get(g.id) ?? null, rsvp: rsvp.get(g.id) ?? "pending", rsvpMessage: rsvpMsg.get(g.id) ?? null, checkedInAt: valid.get(g.id) ?? null }))
        .sort((a, z) => a.name.localeCompare(z.name, "id")),
      stats: { ...statsFor(event.id), delivery: deliverySummary(event.id)! },
    });
  });
}

export type ClientGuests = NonNullable<Awaited<ReturnType<typeof getClientGuests>>>;

/**
 * Pantau kehadiran read-only (PRD US-K01, desain 7.8) — dipakai portal klien dan link /c/[token].
 * Tanpa nomor HP/email. Bila hasil ditahan (belum lunas setelah acara), daftar tidak dikirim sama sekali.
 */
export function buildAttendanceView(eventId: string) {
  const d = db();
  const event = d.events.find((e) => e.id === eventId);
  if (!event) return null;
  const order = event.orderId ? d.orders.find((o) => o.id === event.orderId) ?? null : null;
  const locked = Boolean(order?.resultsLocked);
  const startMs = Date.parse(event.startsAt);
  // "Langsung" = sekitar hari-H: halaman memuat ulang otomatis tiap 10 detik.
  const live = Date.now() >= startMs - 3 * 3600_000 && Date.now() <= startMs + 24 * 3600_000;
  const meta = { eventId: event.id, name: event.name, startsAt: event.startsAt, timezone: event.timezone, venueName: event.venueName, orderId: order?.id ?? null, locked, live };
  if (locked) return { ...meta, stats: null, arrivals: [] };
  const guests = d.guests.filter((g) => g.eventId === eventId);
  const byId = new Map(guests.map((g) => [g.id, g]));
  const cats = new Map(d.categories.filter((c) => c.eventId === eventId).map((c) => [c.id, c]));
  const arrivals = d.checkins
    .filter((c) => c.eventId === eventId && c.status === "valid")
    .sort((a, z) => z.checkedInAt.localeCompare(a.checkedInAt))
    .map((c) => {
      const g = byId.get(c.guestId);
      const cat = g?.categoryId ? cats.get(g.categoryId) : null;
      return { id: c.id, name: g?.name ?? "Tamu", institution: g?.institution ?? null, category: cat ? { name: cat.name, color: cat.color } : null, walkin: g?.source === "walkin", at: c.checkedInAt, companions: c.companionsPresent ?? 0 };
    });
  return { ...meta, stats: statsFor(eventId), arrivals };
}

export type AttendanceView = NonNullable<ReturnType<typeof buildAttendanceView>>;

export async function getClientAttendance(clientId: string, orderId: string) {
  return serverView(() => {
    const order = db().orders.find((o) => o.id === orderId && o.clientId === clientId);
    if (!order?.eventId) return null;
    const view = buildAttendanceView(order.eventId);
    return view ? structuredClone({ ...view, canDownload: !order.resultsLocked, orderNumber: order.orderNumber }) : null;
  });
}

/** Link pantau /c/[token] (PRD F-CLT-01..04): token acak, bisa dicabut admin. */
export async function getAttendanceByToken(token: string) {
  return serverView(() => {
    const d = db();
    const access = d.clientAccess.find((a) => a.token === token && !a.revokedAt);
    if (!access) return null;
    const view = buildAttendanceView(access.eventId);
    return view ? structuredClone({ ...view, canDownload: access.canDownload && !view.locked }) : null;
  });
}
