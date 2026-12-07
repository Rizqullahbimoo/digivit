import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_GATEWAY_SERVER_KEY } from "@/config/demo";
import type { AdminSession } from "@/lib/auth";
import { setDatabaseForTests } from "@/lib/db";
import { gatewaySignature } from "@/lib/domain/gateway";
import { emptyOrderForm } from "@/lib/domain/order-form";
import type { OrderFormDraftData } from "@/lib/domain/types";
import { getSimulationGateway } from "@/lib/payments/gateway";
import { createTestPostgres, pgliteDatabase } from "@/supabase/tests/harness";
import * as cp from "./client-portal";
import { db, type MockDb } from "./mock-db";
import { applyOrderAction, resolveDp } from "./mutations";
import { buildSeed } from "./seed";
import { TABLES } from "./tables";
import { isRetryable, runUnit } from "./unit";

/**
 * Unit kerja Supabase di Postgres lokal (PGlite + semua migrasi + RLS):
 * data DEMO tersimpan & termuat tanpa kehilangan, alur pesanan → pembayaran → persetujuan
 * memakai logika yang sama dengan DEMO, RLS tetap membatasi admin, kegagalan dibatalkan utuh.
 */

const SVC = { kind: "service" } as const;
const PERSISTED = TABLES.filter((t) => !t.noTable && !t.pendingStorage);

let pg: PGlite;
let seed: MockDb;
let admin: AdminSession;
let otherAdmin: AdminSession;

/** Id DEMO (mis. "order_0001") → UUID, konsisten di seluruh data (termasuk isi JSON). */
function withUuids(src: MockDb): MockDb {
  const map = new Map<string, string>([[src.vendorId, crypto.randomUUID()]]);
  for (const [key, value] of Object.entries(src)) {
    if (!Array.isArray(value) || key === "processedNotifications") continue;
    if (key === "packages") for (const p of value as { id: string }[]) map.set(p.id, crypto.randomUUID());
    for (const item of value as { id?: unknown }[]) {
      if (typeof item?.id === "string" && /^[a-z][a-z0-9_-]*$/.test(item.id) && !map.has(item.id)) map.set(item.id, crypto.randomUUID());
    }
  }
  const walk = (v: unknown): unknown =>
    typeof v === "string" ? (map.get(v) ?? v) : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  return walk(src) as MockDb;
}

/** Bentuk yang diharapkan setelah dimuat: field yang tidak disimpan diisi nilai bawaan. */
function expected(d: MockDb, key: (typeof PERSISTED)[number]["key"]) {
  const spec = TABLES.find((t) => t.key === key)!;
  return (d[key] as unknown[]).map((item) => (typeof item === "string" ? item : { ...JSON.parse(JSON.stringify(item)), ...(spec.omit ?? {}) }));
}

async function sql<T = Record<string, unknown>>(text: string, params?: unknown[]) {
  return (await pg.query<T>(text, params)).rows;
}

function filledForm(packageId: string): OrderFormDraftData {
  const f = emptyOrderForm({ name: "Klien Uji", email: "uji@contoh.id", phone: "0812-3456-7890", institution: "" });
  const future = new Date(Date.now() + 40 * 86400_000).toISOString().slice(0, 10);
  f.event = { ...f.event, name: "Acara Uji (DEMO)", type: "formal", date: future, time: "10:00", venueName: "Aula Uji", venueAddress: "Jl. Uji No. 1, Jakarta" };
  f.packageId = packageId;
  f.templateId = "formal-corporate";
  f.music = { wanted: false, note: "" };
  f.guests = [
    { name: "Tamu Satu", phone: "081234567891", institution: null, category: "VIP" },
    { name: "Tamu Dua", phone: null, institution: "PT Contoh", category: null },
  ];
  return f;
}

async function submitNewOrder() {
  const { clientId, packageId } = await runUnit(SVC, () => ({ clientId: db().clients[0].id, packageId: db().packages.find((p) => p.isActive)!.id }));
  const saved = await runUnit(SVC, () => cp.saveDraft(clientId, null, 5, filledForm(packageId)));
  if (!saved.ok) throw new Error(saved.reason);
  const r = await runUnit(SVC, () => cp.submitOrder(clientId, saved.data!.draftId, true, true));
  if (!r.ok) throw new Error(r.reason);
  return { clientId, orderId: r.data!.orderId };
}

async function payDp(clientId: string, orderId: string) {
  const paymentId = (await sql<{ id: string }>("select id from payments where order_id = $1 and type = 'dp'", [orderId]))[0].id;
  const start = await runUnit(SVC, () => cp.startGatewayPayment(clientId, paymentId));
  if (!start.ok) throw new Error(start.reason);
  const gid = (await sql<{ gateway_ref: string }>("select gateway_ref from payments where id = $1", [paymentId]))[0].gateway_ref;
  const remote = getSimulationGateway()!.simulate(gid, "settlement")!;
  const n = { ...remote, signature_key: gatewaySignature(remote.order_id, remote.status_code, remote.gross_amount, DEMO_GATEWAY_SERVER_KEY) };
  return { notification: n, outcome: await runUnit(SVC, () => cp.processGatewayNotification(n)) };
}

beforeAll(async () => {
  pg = await createTestPostgres();
  setDatabaseForTests(pgliteDatabase(pg));
  seed = withUuids(buildSeed(new Date()));

  const adminId = crypto.randomUUID();
  const otherAdminId = crypto.randomUUID();
  const otherVendor = crypto.randomUUID();
  admin = { id: adminId, name: "Admin Uji", email: "admin@contoh.test", vendorId: seed.vendorId, role: "owner", demo: false };
  otherAdmin = { id: otherAdminId, name: "Admin Lain", email: "lain@contoh.test", vendorId: otherVendor, role: "owner", demo: false };
  await pg.exec(`
    insert into vendors (id, name, created_at) values ('${seed.vendorId}', 'Digivit', now() - interval '1 day'), ('${otherVendor}', 'Vendor Lain', now());
    insert into vendor_settings (vendor_id, vendor_name) values ('${seed.vendorId}', 'Digivit'), ('${otherVendor}', 'Vendor Lain');
    insert into auth.users (id, email) values ('${adminId}', 'admin@contoh.test'), ('${otherAdminId}', 'lain@contoh.test');
    insert into admin_users (id, vendor_id, name, email) values ('${adminId}', '${seed.vendorId}', 'Admin Uji', 'admin@contoh.test'), ('${otherAdminId}', '${otherVendor}', 'Admin Lain', 'lain@contoh.test');
  `);
  await sql(
    `insert into packages (id, vendor_id, name, description, max_invites, features, price, is_active, is_recommended, sort_order)
     select id, vendor_id, name, description, max_invites, features, price, is_active, is_recommended, sort_order
     from jsonb_populate_recordset(null::packages, $1::jsonb)`,
    [JSON.stringify(seed.packages.map((p) => ({ id: p.id, vendor_id: p.vendorId, name: p.name, description: p.description, max_invites: p.maxInvites, features: p.features, price: p.price, is_active: p.isActive, is_recommended: p.isRecommended, sort_order: p.sortOrder })))],
  );

  // Seluruh data DEMO ditulis lewat penulis unit kerja itu sendiri (semua baris = sisipan baru).
  vi.stubEnv("DATA_STORE", "supabase");
  await runUnit(SVC, () => {
    for (const spec of PERSISTED) (db()[spec.key] as unknown[]).push(...structuredClone(seed[spec.key] as unknown[]));
  });
}, 120_000);

afterAll(() => {
  setDatabaseForTests(null);
  vi.unstubAllEnvs();
});

beforeEach(() => vi.stubEnv("DATA_STORE", "supabase"));

describe("simpan & muat data DEMO", () => {
  it("semua koleksi termuat kembali sama persis (urutan, waktu, JSON, angka)", async () => {
    const loaded = await runUnit(SVC, () => structuredClone(db()));
    for (const spec of PERSISTED) expect(loaded[spec.key], spec.key).toEqual(expected(seed, spec.key));
    expect(loaded.packages.map((p) => p.id)).toEqual(seed.packages.map((p) => p.id));
    expect(loaded.seq).toEqual(seed.seq);
  });

  it("unit tanpa perubahan tidak menulis apa pun", async () => {
    const before = await sql<{ n: number }>("select count(*)::int n from audit_logs");
    await runUnit(SVC, () => db().orders.length);
    expect(await sql<{ n: number }>("select count(*)::int n from audit_logs")).toEqual(before);
  });
});

describe("RLS tetap berlaku di unit kerja", () => {
  it("admin melihat data vendor-nya; admin vendor lain tidak melihat apa pun", async () => {
    const mine = await runUnit({ kind: "admin", admin }, () => ({ orders: db().orders.length, guests: db().guests.length }));
    expect(mine).toEqual({ orders: seed.orders.length, guests: seed.guests.length });
    const other = await runUnit({ kind: "admin", admin: otherAdmin }, () => ({ orders: db().orders.length, guests: db().guests.length, clients: db().clients.length }));
    expect(other).toEqual({ orders: 0, guests: 0, clients: 0 });
  });

  it("admin vendor lain tidak bisa menulis pesanan ke vendor Digivit", async () => {
    const order = structuredClone(seed.orders[0]);
    await expect(
      runUnit({ kind: "admin", admin: otherAdmin }, () => {
        db().orders.push({ ...order, id: crypto.randomUUID(), orderNumber: "DGV-9999-9999" });
      }),
    ).rejects.toThrow();
  });

  it("akses data di luar unit kerja ditolak", () => {
    expect(() => db()).toThrow(/unit kerja/);
  });
});

describe("alur pesanan di Supabase (logika sama dengan DEMO)", () => {
  it("kirim pesanan → tagihan & invoice DP dengan nomor berurutan", async () => {
    const [{ max: lastInvoice }] = await sql<{ max: number }>("select max(substring(invoice_number from '([0-9]+)$')::int) max from invoices");
    const { orderId } = await submitNewOrder();
    const [order] = await sql<{ status: string; payment_status: string; created_by: string }>("select status, payment_status, created_by from orders where id = $1", [orderId]);
    expect(order).toEqual({ status: "awaiting_dp", payment_status: "unpaid", created_by: "client" });
    const invoices = await sql<{ invoice_number: string; type: string; status: string }>("select invoice_number, type, status from invoices where order_id = $1", [orderId]);
    expect(invoices).toHaveLength(1);
    expect(invoices[0].invoice_number.endsWith(String(lastInvoice + 1).padStart(4, "0"))).toBe(true);
    const logs = await sql<{ to_status: string }>("select to_status from order_status_logs where order_id = $1 order by ord", [orderId]);
    expect(logs.map((l) => l.to_status)).toEqual(["draft", "awaiting_dp"]);
    expect(await sql("select 1 from order_drafts where client_id = (select client_id from orders where id = $1)", [orderId])).toHaveLength(0);
  });

  it("DP lewat webhook → invoice lunas & tagihan pelunasan; disetujui → acara, tamu, undangan", async () => {
    const { clientId, orderId } = await submitNewOrder();
    const { notification, outcome } = await payDp(clientId, orderId);
    expect(outcome.status).toBe(200);
    const [o] = await sql<{ status: string; payment_status: string }>("select status, payment_status from orders where id = $1", [orderId]);
    expect(o).toEqual({ status: "awaiting_verification", payment_status: "dp" });
    const pays = await sql<{ type: string; status: string }>("select type, status from payments where order_id = $1 order by ord", [orderId]);
    expect(pays).toEqual([{ type: "dp", status: "paid" }, { type: "settlement", status: "pending" }]);

    // Notifikasi yang sama dikirim ulang: idempoten.
    expect((await runUnit(SVC, () => cp.processGatewayNotification(notification))).status).toBe(200);
    expect(await sql("select 1 from processed_notifications where key like $1", [`${notification.order_id}:%`])).toHaveLength(1);
    expect(await sql("select 1 from payments where order_id = $1", [orderId])).toHaveLength(2);

    const r = await runUnit({ kind: "admin", admin }, () => applyOrderAction(orderId, "approve", "", admin.name));
    expect(r.ok).toBe(true);
    const [ev] = await sql<{ id: string; order_id: string; status: string }>("select e.id, e.order_id, e.status from events e join orders o on o.event_id = e.id where o.id = $1", [orderId]);
    expect(ev).toMatchObject({ order_id: orderId, status: "active" });
    const guests = await sql<{ name: string; category: string | null }>(
      "select g.name, c.name category from guests g left join guest_categories c on c.id = g.category_id where g.event_id = $1 order by g.ord",
      [ev.id],
    );
    expect(guests).toEqual([{ name: "Tamu Satu", category: "VIP" }, { name: "Tamu Dua", category: null }]);
    expect(await sql("select 1 from invitations where event_id = $1", [ev.id])).toHaveLength(1);
    expect(await sql("select 1 from audit_logs where order_id = $1 and action = 'order_approve'", [orderId])).toHaveLength(1);
  });

  it("pesanan ditolak: tagihan pending ditutup, invoice void, DP ditinjau lalu dikembalikan", async () => {
    const { clientId, orderId } = await submitNewOrder();
    await payDp(clientId, orderId);
    const r = await runUnit({ kind: "admin", admin }, () => applyOrderAction(orderId, "reject", "Jadwal bentrok dengan acara lain.", admin.name));
    expect(r.ok).toBe(true);
    const [o] = await sql<{ status: string; stopped_by: string; dp_resolution: string }>("select status, stopped_by, dp_resolution from orders where id = $1", [orderId]);
    expect(o).toEqual({ status: "rejected", stopped_by: "vendor", dp_resolution: "needs_review" });
    const settlement = await sql<{ status: string; inv: string }>(
      "select p.status, i.status inv from payments p join invoices i on i.payment_id = p.id where p.order_id = $1 and p.type = 'settlement'",
      [orderId],
    );
    expect(settlement).toEqual([{ status: "expired", inv: "void" }]);

    const d = await runUnit({ kind: "admin", admin }, () => resolveDp(orderId, "refund", "Dana dikembalikan penuh.", admin.name));
    expect(d.ok).toBe(true);
    expect(await sql("select status from payments where order_id = $1 and type = 'dp'", [orderId])).toEqual([{ status: "refunded" }]);
  });

  it("dua pesanan berturut-turut mendapat nomor berbeda dan berurutan", async () => {
    const a = await submitNewOrder();
    const b = await submitNewOrder();
    const nums = await sql<{ n: number }>("select substring(order_number from '([0-9]+)$')::int n from orders where id in ($1, $2) order by ord", [a.orderId, b.orderId]);
    expect(nums[1].n).toBe(nums[0].n + 1);
  });
});

describe("keamanan transaksi", () => {
  it("galat di tengah unit: tidak ada yang tersimpan", async () => {
    const before = await sql<{ n: number }>("select count(*)::int n from orders");
    await expect(
      runUnit(SVC, () => {
        db().orders[0].adminNotes = "tidak boleh tersimpan";
        throw new Error("gagal");
      }),
    ).rejects.toThrow("gagal");
    expect(await sql("select 1 from orders where admin_notes = 'tidak boleh tersimpan'")).toHaveLength(0);
    expect(await sql<{ n: number }>("select count(*)::int n from orders")).toEqual(before);
  });

  it("file yang belum dipindah ke Storage ditolak, bukan hilang diam-diam", async () => {
    await expect(
      runUnit(SVC, () => {
        db().paymentProofs.push({ id: crypto.randomUUID(), paymentId: db().payments[0].id, mime: "image/png", dataBase64: "", createdAt: new Date().toISOString() });
      }),
    ).rejects.toThrow(/belum bisa disimpan/);
  });

  it("konflik bersamaan diulang otomatis; galat lain tidak diulang", async () => {
    let calls = 0;
    const r = await runUnit(SVC, () => {
      calls++;
      if (calls === 1) throw Object.assign(new Error("serialization"), { code: "40001" });
      return "ok";
    });
    expect([r, calls]).toEqual(["ok", 2]);

    let other = 0;
    await expect(runUnit(SVC, () => { other++; throw new Error("biasa"); })).rejects.toThrow("biasa");
    expect(other).toBe(1);
    expect(isRetryable({ code: "23505" })).toBe(true);
    expect(isRetryable({ code: "23503" })).toBe(false);
  });

  it("baris diubah langsung (audit) hanya boleh ditambah", async () => {
    await expect(runUnit({ kind: "admin", admin }, () => { db().audit[0].summary = "diubah"; })).rejects.toThrow(/hanya boleh ditambah/);
  });
});
