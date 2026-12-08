import "server-only";
import { FAIL_REASONS } from "@/lib/domain/send-queue";
import { connection } from "next/server";
import { localDateKey } from "@/lib/domain/dates";
import { attendanceSummary } from "@/lib/domain/guests";
import { isUnpaidNearEvent } from "@/lib/domain/payments";
import type { Client } from "@/lib/domain/types";
import { requireAdmin } from "@/lib/auth";
import { getVendorSettingsForAdmin, listPackagesForAdmin } from "./vendor-store";
import { db } from "./mock-db";
import { readAs, SERVICE_READER } from "./unit";

/**
 * Lapisan baca data untuk panel admin.
 * Implementasi sekarang: basis data DEMO di memori (lib/data/mock-db.ts).
 * Saat Supabase dipasang, ganti isi fungsi di file ini — tanda tangan fungsi tetap,
 * sehingga halaman tidak perlu diubah.
 *
 * `await connection()` menandai pembacaan sebagai data per-request (bukan prerender).
 */

/**
 * Pesanan kedaluwarsa ditutup otomatis di readAs sebelum data dibaca.
 */
/**
 * Waktu request di server. Halaman memanggil ini (bukan Date.now() langsung) setelah
 * data dibaca, sehingga render tetap murni dan waktu konsisten dalam satu request.
 */
/**
 * Setiap pembacaan admin memeriksa sesi admin di sini (dekat data), bukan hanya di layout:
 * pada navigasi sisi klien layout tidak dirender ulang. requireAdmin() di-cache per request.
 */
async function adminView<T>(fn: () => T): Promise<T> {
  await connection();
  const admin = await requireAdmin();
  return readAs(admin, fn);
}

export async function getRequestTime() {
  await connection();
  return Date.now();
}

export async function getSettings() {
  await connection();
  return getVendorSettingsForAdmin(await requireAdmin());
}

/* ---------------- Pesanan ---------------- */

export async function listOrders() {
  return adminView(() => {
    const d = db();
    return d.orders
      .map((o) => ({
        ...o,
        client: publicClient(d.clients.find((c) => c.id === o.clientId)!),
        unpaidNearEvent: isUnpaidNearEvent(o),
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });
}

export type OrderListItem = Awaited<ReturnType<typeof listOrders>>[number];

export async function getOrderDetail(id: string) {
  return adminView(() => {
    const d = db();
    const order = d.orders.find((o) => o.id === id);
    if (!order) return null;
    return structuredClone({
      order,
      client: publicClient(d.clients.find((c) => c.id === order.clientId)!),
      logs: d.orderLogs.filter((l) => l.orderId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      payments: d.payments.filter((p) => p.orderId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      invoices: d.invoices.filter((i) => i.orderId === id),
      photos: d.orderPhotos.filter((p) => p.orderId === id).map((p) => p.id),
      event: order.eventId ? d.events.find((e) => e.id === order.eventId) ?? null : null,
      audit: d.audit.filter((a) => a.orderId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    });
  });
}

export type OrderDetail = NonNullable<Awaited<ReturnType<typeof getOrderDetail>>>;

/** Data klien untuk admin TANPA hash kata sandi & id akun Auth (jangan pernah dikirim ke browser). */
function publicClient(c: Client): Omit<Client, "passwordHash" | "authUserId"> {
  const { passwordHash: _hash, authUserId: _auth, ...rest } = c;
  void _hash;
  void _auth;
  return rest;
}

/* ---------------- Acara ---------------- */

function eventStats(eventId: string) {
  const d = db();
  const guests = d.guests.filter((g) => g.eventId === eventId);
  const checkins = d.checkins.filter((c) => c.eventId === eventId);
  const rsvps = d.rsvps.filter((r) => guests.some((g) => g.id === r.guestId));
  return attendanceSummary(guests, checkins, rsvps);
}

export async function listEvents() {
  return adminView(() => {
    const d = db();
    return d.events
      .map((e) => ({
        ...e,
        order: e.orderId ? d.orders.find((o) => o.id === e.orderId) ?? null : null,
        stats: eventStats(e.id),
        hasStarted: Date.parse(e.startsAt) <= Date.now(),
      }))
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  });
}

export type EventListItem = Awaited<ReturnType<typeof listEvents>>[number];

export async function getEventHeader(id: string) {
  return adminView(() => {
    const d = db();
    const event = d.events.find((e) => e.id === id);
    if (!event) return null;
    return structuredClone({
      event,
      order: event.orderId ? d.orders.find((o) => o.id === event.orderId) ?? null : null,
    });
  });
}

export async function getEventBundle(id: string) {
  return adminView(() => eventBundle(id));
}

/**
 * Bundel acara untuk server SETELAH akses diperiksa pemanggil (klien pemilik pesanan atau
 * link /c bertoken). Dipakai ekspor kehadiran; jangan dipanggil tanpa pemeriksaan akses.
 */
export async function getEventBundleForVerifiedAccess(id: string) {
  await connection();
  return readAs(SERVICE_READER, () => eventBundle(id));
}

function eventBundle(id: string) {
  {
    const d = db();
    const event = d.events.find((e) => e.id === id);
    if (!event) return null;
    const guests = d.guests.filter((g) => g.eventId === id);
    const guestIds = new Set(guests.map((g) => g.id));
    const checkins = d.checkins.filter((c) => c.eventId === id);
    const rsvps = d.rsvps.filter((r) => guestIds.has(r.guestId));
    const broadcasts = d.broadcasts.filter((b) => b.eventId === id);
    const broadcastIds = new Set(broadcasts.map((b) => b.id));
    return structuredClone({
      event,
      order: event.orderId ? d.orders.find((o) => o.id === event.orderId) ?? null : null,
      /** Foto unggahan klien untuk pesanan ini (pilihan sampul/galeri/logo undangan). */
      orderPhotoIds: event.orderId ? d.orderPhotos.filter((p) => p.orderId === event.orderId).map((p) => p.id) : [],
      categories: d.categories.filter((c) => c.eventId === id),
      guests,
      rsvps,
      checkins,
      invitation: d.invitations.find((i) => i.eventId === id) ?? null,
      broadcasts,
      recipients: d.recipients.filter((r) => broadcastIds.has(r.broadcastId)),
      ushers: d.ushers.filter((u) => u.eventId === id),
      clientAccess: d.clientAccess.filter((c) => c.eventId === id),
      audit: d.audit.filter((a) => a.eventId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      stats: attendanceSummary(guests, checkins, rsvps),
    });
  }
}

export type EventBundle = NonNullable<Awaited<ReturnType<typeof getEventBundle>>>;

/* ---------------- Pembayaran ---------------- */

export async function listPayments() {
  return adminView(() => {
    const d = db();
    return d.payments
      .map((p) => {
        const order = d.orders.find((o) => o.id === p.orderId)!;
        return {
          ...p,
          order,
          client: publicClient(d.clients.find((c) => c.id === order.clientId)!),
          invoice: d.invoices.find((i) => i.paymentId === p.id) ?? null,
          hasProof: d.paymentProofs.some((x) => x.paymentId === p.id),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });
}

export type PaymentListItem = Awaited<ReturnType<typeof listPayments>>[number];

/* ---------------- Klien ---------------- */

export async function listClients() {
  return adminView(() => {
    return structuredClone(db().clients.map(publicClient)).sort((a, b) => a.name.localeCompare(b.name, "id"));
  });
}

/* ---------------- Paket ---------------- */

export async function listPackages() {
  const packages = await listPackagesForAdmin();
  return adminView(() => {
    const d = db();
    return packages.map((p) => ({ ...p, orderCount: d.orders.filter((o) => o.packageId === p.id).length }));
  });
}

/* ---------------- Dashboard ---------------- */

export async function getDashboard() {
  return adminView(() => {
    const d = db();
    const now = new Date();
    const todayKey = localDateKey(now.toISOString(), "Asia/Jakarta");
    const activeOrders = d.orders.filter((o) => !["cancelled", "rejected", "expired", "completed"].includes(o.status));
    const todaysCheckins = d.checkins.filter((c) => c.status === "valid" && localDateKey(c.checkedInAt, "Asia/Jakarta") === todayKey);
    const upcoming = d.events
      .filter((e) => Date.parse(e.endsAt ?? e.startsAt) >= now.getTime() && e.status !== "archived")
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .slice(0, 5)
      .map((e) => ({ ...e, stats: eventStats(e.id) }));

    const activity = [
      ...d.orderLogs.map((l) => ({
        id: l.id,
        at: l.createdAt,
        kind: "order" as const,
        orderId: l.orderId,
        orderNumber: d.orders.find((o) => o.id === l.orderId)?.orderNumber ?? "",
        toStatus: l.toStatus,
        actor: l.actor,
      })),
    ]
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 8);

    return {
      totals: {
        orders: d.orders.length,
        activeOrders: activeOrders.length,
        awaitingVerification: d.orders.filter((o) => o.status === "awaiting_verification").length,
        activeEvents: d.events.filter((e) => e.status === "active").length,
        guests: d.guests.length,
        checkinsToday: todaysCheckins.length,
        unpaid: activeOrders.filter((o) => o.paymentStatus !== "paid" && o.status !== "draft").length,
        paymentsToVerify: d.payments.filter((p) => p.status === "awaiting_verification").length,
      },
      attention: {
        newOrders: d.orders.filter((o) => o.isNew),
        paymentsToVerify: d.payments
          .filter((p) => p.status === "awaiting_verification")
          .map((p) => ({ ...p, order: d.orders.find((o) => o.id === p.orderId)! })),
        unpaidNearEvent: d.orders.filter((o) => isUnpaidNearEvent(o, now)),
        dpToReview: d.orders.filter((o) => o.dpResolution === "needs_review"),
      },
      upcoming,
      activity,
    };
  });
}

/** Jumlah untuk lencana navigasi. */
export async function getNavCounts() {
  return adminView(() => {
    const d = db();
    return {
      orders: d.orders.filter((o) => o.status === "awaiting_verification").length,
      payments: d.payments.filter((p) => p.status === "awaiting_verification").length,
    };
  });
}

/* ---------------- Ringkasan lintas acara ---------------- */

export async function listInvitationOverview() {
  return adminView(() => {
    const d = db();
    return d.events.map((e) => ({
      event: e,
      order: e.orderId ? d.orders.find((o) => o.id === e.orderId) ?? null : null,
      invitation: d.invitations.find((i) => i.eventId === e.id) ?? null,
    }));
  });
}

/* ---------------- Baris tamu (tab Tamu, ekspor, broadcast) ---------------- */

export function buildGuestRows(b: EventBundle) {
  const catById = new Map(b.categories.map((c) => [c.id, c]));
  const rsvpBy = new Map(b.rsvps.map((r) => [r.guestId, r]));
  const brdTime = new Map(b.broadcasts.map((x) => [x.id, x.createdAt]));
  return b.guests.map((g) => {
    const checkins = b.checkins.filter((c) => c.guestId === g.id).sort((a, z) => a.checkedInAt.localeCompare(z.checkedInAt));
    const valid = checkins.find((c) => c.status === "valid") ?? null;
    const deliveries = b.recipients
      .filter((r) => r.guestId === g.id || r.mergedGuestIds.includes(g.id))
      .sort((a, z) => (brdTime.get(z.broadcastId) ?? "").localeCompare(brdTime.get(a.broadcastId) ?? ""));
    const rsvp = rsvpBy.get(g.id);
    return {
      ...g,
      category: g.categoryId ? catById.get(g.categoryId) ?? null : null,
      rsvpStatus: rsvp?.status ?? "pending",
      /** Pesan RSVP untuk penyelenggara (privat: hanya admin & klien). */
      rsvpMessage: rsvp?.message ?? null,
      rsvpCompanions: rsvp?.companions ?? 0,
      delivery: deliveries[0] ? { status: deliveries[0].status, error: deliveries[0].failReason ? FAIL_REASONS[deliveries[0].failReason] : deliveries[0].error } : null,
      checkedInAt: valid?.checkedInAt ?? null,
      checkinMethod: valid?.method ?? null,
      checkinHistory: checkins.map((c) => ({ id: c.id, at: c.checkedInAt, status: c.status, method: c.method, wasOffline: c.wasOffline, cancelledBy: c.cancelledBy })),
    };
  });
}

export type GuestRow = ReturnType<typeof buildGuestRows>[number];
