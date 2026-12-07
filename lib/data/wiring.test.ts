import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { AdminSession } from "@/lib/auth";
import { setDatabaseForTests } from "@/lib/db";
import { createSeededDatabase } from "@/supabase/tests/seeded";
import type { MockDb } from "./mock-db";

/**
 * Penyambungan Tahap 6 bagian 2c: setiap fungsi baca halaman dijalankan pada data yang SAMA
 * di mode DEMO (memori) dan mode Supabase (Postgres lokal + RLS + salinan beku). Hasil harus
 * identik, dan tidak ada fungsi baca yang mengubah data diam-diam (salinan beku → galat).
 */

vi.setConfig({ testTimeout: 600_000, hookTimeout: 120_000 });

const h = vi.hoisted(() => ({ admin: null as AdminSession | null, settings: null as unknown }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/auth", () => ({ requireAdmin: async () => h.admin!, getAdminSession: async () => h.admin }));
// Paket & identitas usaha diuji di bagian 1 (vendor-store, Supabase REST); di sini nilai tetap.
vi.mock("./vendor-store", async (orig) => ({
  ...(await orig<typeof import("./vendor-store")>()),
  getPublicVendorSettings: async () => h.settings,
}));

const g = globalThis as typeof globalThis & { __digivitMockDb?: MockDb };
let state: MockDb;
let pg: PGlite;
let admin: AdminSession;

async function load() {
  const repo = await import("./repo");
  const clientRepo = await import("./client-repo");
  const sqRepo = await import("./send-queue-repo");
  const invRepo = await import("./invitation-repo");
  const checkins = await import("./checkins");
  const music = await import("./invitation-music");
  const unit = await import("./unit");
  return { repo, clientRepo, sqRepo, invRepo, checkins, music, unit };
}
type Mods = Awaited<ReturnType<typeof load>>;
let m: Mods;

/** Jalankan fn di mode DEMO (memori berisi `state`) lalu di mode Supabase; kembalikan keduanya. */
async function both<T>(fn: () => Promise<T>): Promise<[T, T]> {
  vi.stubEnv("DATA_STORE", "demo");
  g.__digivitMockDb = structuredClone(state);
  const demo = await fn();
  vi.stubEnv("DATA_STORE", "supabase");
  const supa = await fn();
  // "nowIso"/"generatedAt" = jam saat dibaca (berbeda beberapa milidetik antar-mode), bukan data.
  const plain = (v: unknown) => JSON.parse(JSON.stringify(v, (k, x) => (k === "nowIso" || k === "generatedAt" ? "<jam baca>" : x)));
  return [plain(demo), plain(supa)];
}

beforeAll(async () => {
  vi.stubEnv("DATA_STORE", "supabase");
  const seeded = await createSeededDatabase();
  pg = seeded.pg;
  admin = seeded.admin;
  h.admin = admin;
  h.settings = seeded.seed.settings;
  m = await load();
  // Pesanan DEMO yang sudah lewat batas DP ditutup dulu, agar kedua mode mulai dari keadaan yang sama.
  const { expireOverdueOrders } = await import("./client-portal");
  await m.unit.serviceUnit(() => expireOverdueOrders());
  // Keadaan Supabase saat ini = data memori mode DEMO (file & akun yang belum pindah: kosong).
  state = await m.unit.runUnit({ kind: "service" }, async () => structuredClone((await import("./mock-db")).db()));
});

afterAll(() => {
  setDatabaseForTests(null);
  g.__digivitMockDb = undefined;
  vi.unstubAllEnvs();
});

describe("baca panel admin: DEMO = Supabase", () => {
  it("daftar & dashboard", async () => {
    for (const fn of <Array<() => Promise<unknown>>>[m.repo.listOrders, m.repo.listEvents, m.repo.listPayments, m.repo.listClients, m.repo.getDashboard, m.repo.getNavCounts, m.repo.listInvitationOverview, m.sqRepo.listSendQueueOverview, m.sqRepo.listMessageTemplates]) {
      const [demo, supa] = await both(() => fn());
      expect(supa, fn.name).toEqual(demo);
    }
  });

  it("detail setiap pesanan, acara, dan antrian kirim", async () => {
    for (const o of state.orders) {
      const [demo, supa] = await both(() => m.repo.getOrderDetail(o.id));
      expect(supa, o.orderNumber).toEqual(demo);
      const [wd, ws] = await both(() => m.unit.readAs(admin, () => m.sqRepo.waTextInfo(o.id)));
      expect(ws).toEqual(wd);
    }
    for (const e of state.events) {
      for (const fn of <Array<(id: string) => Promise<unknown>>>[m.repo.getEventHeader, m.repo.getEventBundle, m.sqRepo.getQueueBoard]) {
        const [demo, supa] = await both(() => fn(e.id));
        expect(supa, `${fn.name} ${e.name}`).toEqual(demo);
      }
      const [md, ms] = await both(() => m.unit.readAs(admin, () => m.music.listEventMusic(e.id)));
      expect(ms).toEqual(md);
    }
    const [od, os] = await both(() => m.unit.readAs(admin, () => m.sqRepo.listOverdueSessions()));
    expect(os).toEqual(od);
  });
});

describe("baca portal klien & link publik: DEMO = Supabase", () => {
  it("setiap klien dan pesanannya", async () => {
    for (const c of state.clients) {
      const [home, homeS] = await both(() => m.clientRepo.getClientHome(c.id));
      expect(homeS, c.name).toEqual(home);
      for (const o of state.orders.filter((x) => x.clientId === c.id)) {
        for (const fn of <Array<(c: string, o: string) => Promise<unknown>>>[m.clientRepo.getClientOrder, m.clientRepo.getClientGuests, m.clientRepo.getClientAttendance, m.sqRepo.getClientWaText, m.sqRepo.getClientSendStatus, m.sqRepo.getClientSelfSend]) {
          const [demo, supa] = await both(() => fn(c.id, o.id));
          expect(supa, `${fn.name} ${o.orderNumber}`).toEqual(demo);
        }
      }
      for (const d of state.orderDrafts.filter((x) => x.clientId === c.id)) {
        const [demo, supa] = await both(() => m.clientRepo.getClientDraft(c.id, d.id));
        expect(supa).toEqual(demo);
      }
    }
  });

  it("link tamu, undangan umum, link pantau, usher, walk-in", async () => {
    for (const a of state.clientAccess) {
      const [demo, supa] = await both(() => m.clientRepo.getAttendanceByToken(a.token));
      expect(supa).toEqual(demo);
    }
    for (const guest of state.guests.filter((x) => x.source === "invited").slice(0, 40)) {
      const [demo, supa] = await both(() => m.invRepo.getGuestInvitation(guest.code));
      expect(supa, guest.name).toEqual(demo);
    }
    for (const inv of state.invitations) {
      const [demo, supa] = await both(() => m.invRepo.getPublicInvitation(inv.slug));
      expect(supa).toEqual(demo);
      const [od, os] = await both(() => m.unit.readAs(m.unit.SERVICE_READER, () => m.invRepo.invitationOgInfo(inv.slug)));
      expect(os).toEqual(od);
    }
    for (const u of state.ushers) {
      const [demo, supa] = await both(() =>
        m.unit.readAs(m.unit.SERVICE_READER, () => {
          const f = m.checkins.findUsherByToken(u.token);
          return f ? { manifest: m.checkins.buildManifest(f.usher, f.event), search: m.checkins.searchCodesByPhone(f.event.id, "0812") } : null;
        }),
      );
      expect(supa).toEqual(demo);
    }
    for (const e of state.events) {
      const [demo, supa] = await both(() => m.unit.readAs(m.unit.SERVICE_READER, () => m.checkins.findEventByWalkinToken(e.walkinToken)?.id ?? null));
      expect(supa).toEqual(demo);
    }
  });
});

describe("pengaman salinan baca", () => {
  it("mengubah data saat membaca langsung gagal (tidak hilang diam-diam)", async () => {
    vi.stubEnv("DATA_STORE", "supabase");
    const { db } = await import("./mock-db");
    await expect(
      m.unit.readAs(m.unit.SERVICE_READER, () => {
        db().orders[0].adminNotes = "tidak boleh";
      }),
    ).rejects.toThrow(TypeError);
  });

  it("pesanan lewat batas DP ditutup otomatis sebelum dibaca (sebagai sistem)", async () => {
    vi.stubEnv("DATA_STORE", "supabase");
    const cp = await import("./client-portal");
    const { emptyOrderForm } = await import("@/lib/domain/order-form");
    const { db } = await import("./mock-db");
    const form = emptyOrderForm({ name: "Klien Uji", email: "uji@contoh.id", phone: "0812-3456-7890", institution: "" });
    form.event = { ...form.event, name: "Acara Kedaluwarsa (DEMO)", type: "formal", date: new Date(Date.now() + 40 * 86400_000).toISOString().slice(0, 10), time: "10:00", venueName: "Aula", venueAddress: "Jl. Uji 1" };
    form.templateId = "formal-corporate";
    form.music = { wanted: false, note: "" };
    form.guests = [{ name: "Tamu Satu", phone: "081234567891", institution: null, category: null }];
    const orderId = await m.unit.serviceUnit(async () => {
      const client = db().clients[0];
      form.packageId = db().packages.find((p) => p.isActive)!.id;
      const saved = cp.saveDraft(client.id, null, 5, form);
      if (!saved.ok) throw new Error(saved.reason);
      const r = await cp.submitOrder(client.id, saved.data!.draftId, true, true);
      if (!r.ok) throw new Error(r.reason);
      return r.data!.orderId;
    });
    await pg.query("update payments set due_at = now() - interval '1 hour' where order_id = $1 and type = 'dp'", [orderId]);
    const list = await m.repo.listOrders();
    expect(list.find((o) => o.id === orderId)?.status).toBe("expired");
    const rows = await pg.query<{ status: string }>("select status from orders where id = $1", [orderId]);
    expect(rows.rows[0].status).toBe("expired");
  });
});
