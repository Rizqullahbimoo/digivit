import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_GATEWAY_SERVER_KEY } from "@/config/demo";
import type { AdminSession } from "@/lib/auth";
import { setDatabaseForTests } from "@/lib/db";
import { gatewaySignature } from "@/lib/domain/gateway";
import { emptyOrderForm } from "@/lib/domain/order-form";
import type { OrderFormDraftData } from "@/lib/domain/types";
import { getSimulationGateway } from "@/lib/payments/gateway";
import { createSeededDatabase, PERSISTED } from "@/supabase/tests/seeded";
import * as cp from "./client-portal";
import { db, type MockDb } from "./mock-db";
import { applyOrderAction, resolveDp } from "./mutations";
import { setFileStoreForTests, type FileStore } from "@/lib/storage/files";
import { TABLES } from "./tables";
import { stageFile } from "./unit-files";
import { isRetryable, runUnit } from "./unit";

/**
 * Unit kerja Supabase di Postgres lokal (PGlite + semua migrasi + RLS):
 * data DEMO tersimpan & termuat tanpa kehilangan, alur pesanan → pembayaran → persetujuan
 * memakai logika yang sama dengan DEMO, RLS tetap membatasi admin, kegagalan dibatalkan utuh.
 */

// Postgres WASM bisa lambat saat banyak berkas tes berjalan paralel.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

const SVC = { kind: "service" } as const;

let pg: PGlite;
let seed: MockDb;
let admin: AdminSession;
let otherAdmin: AdminSession;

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
  vi.stubEnv("DATA_STORE", "supabase");
  ({ pg, seed, admin, otherAdmin } = await createSeededDatabase());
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

/** Storage palsu: mencatat unggahan & penghapusan. */
function fakeStore(failPut = false) {
  const files = new Map<string, Uint8Array>();
  const removed: string[] = [];
  const store: FileStore = {
    signed: true,
    async put(bucket, path, bytes) {
      if (failPut) throw new Error("Storage mati");
      files.set(`${bucket}/${path}`, bytes);
    },
    async get(bucket, path) {
      return files.get(`${bucket}/${path}`) ?? null;
    },
    async signedUrl(bucket, path) {
      return `https://storage.test/${bucket}/${path}?token=x`;
    },
    async remove(bucket, paths) {
      for (const p of paths) {
        files.delete(`${bucket}/${p}`);
        removed.push(`${bucket}/${p}`);
      }
    },
  };
  setFileStoreForTests(store);
  return { files, removed };
}

const PNG = Buffer.from("iVBORw0KGgo=", "base64").toString("base64");

describe("file di Supabase Storage", () => {
  afterAll(() => setFileStoreForTests(null));

  it("bukti bayar diunggah bersama barisnya; bukti pengganti menghapus file lama setelah commit", async () => {
    const st = fakeStore();
    const { clientId, orderId } = await submitNewOrder();
    const [{ id: paymentId }] = await sql<{ id: string }>("select id from payments where order_id = $1 and type = 'dp'", [orderId]);
    expect((await runUnit(SVC, () => cp.uploadPaymentProof(clientId, paymentId, "image/png", PNG))).ok).toBe(true);
    const [first] = await sql<{ storage_path: string }>("select storage_path from payment_proofs where payment_id = $1", [paymentId]);
    expect(first.storage_path).toMatch(new RegExp(`^${orderId}/[0-9a-f-]{36}\.png$`));
    expect(st.files.has(`payment-proofs/${first.storage_path}`)).toBe(true);

    // Bukti ditolak admin lalu diunggah ulang: file lama dilepas.
    await sql("update payments set status = 'rejected' where id = $1", [paymentId]);
    expect((await runUnit(SVC, () => cp.uploadPaymentProof(clientId, paymentId, "image/png", PNG))).ok).toBe(true);
    const rows = await sql<{ storage_path: string }>("select storage_path from payment_proofs where payment_id = $1", [paymentId]);
    expect(rows).toHaveLength(1);
    expect(rows[0].storage_path).not.toBe(first.storage_path);
    expect(st.removed).toEqual([`payment-proofs/${first.storage_path}`]);
    expect([...st.files.keys()]).toEqual([`payment-proofs/${rows[0].storage_path}`]);
  });

  it("transaksi gagal saat commit: file yang sudah terunggah dihapus lagi", async () => {
    const st = fakeStore();
    await expect(
      runUnit(SVC, () => {
        // Relasi ke tagihan yang tidak ada baru dicek saat commit (FK deferrable).
        db().paymentProofs.push({ id: crypto.randomUUID(), paymentId: crypto.randomUUID(), mime: "image/png", storagePath: stageFile("payment-proofs", "uji", new Uint8Array([1]), "image/png"), createdAt: new Date().toISOString() });
      }),
    ).rejects.toThrow();
    expect(st.files.size).toBe(0);
    expect(st.removed).toHaveLength(1);
  });

  it("galat di logika: file tidak pernah diunggah", async () => {
    const st = fakeStore();
    await expect(
      runUnit(SVC, () => {
        stageFile("guest-photos", "uji", new Uint8Array([1]), "image/webp");
        throw new Error("gagal");
      }),
    ).rejects.toThrow("gagal");
    expect([st.files.size, st.removed.length]).toEqual([0, 0]);
  });

  it("Storage gagal: baris tidak tersimpan", async () => {
    fakeStore(true);
    const { clientId, orderId } = await submitNewOrder();
    const [{ id: paymentId }] = await sql<{ id: string }>("select id from payments where order_id = $1 and type = 'dp'", [orderId]);
    await expect(runUnit(SVC, () => cp.uploadPaymentProof(clientId, paymentId, "image/png", PNG))).rejects.toThrow(/Storage mati/);
    expect(await sql("select 1 from payment_proofs where payment_id = $1", [paymentId])).toHaveLength(0);
    expect(await sql("select status from payments where id = $1", [paymentId])).toEqual([{ status: "pending" }]);
  });

  it("menyimpan file saat membaca data ditolak", async () => {
    fakeStore();
    const { readAs, SERVICE_READER } = await import("./unit");
    await expect(readAs(SERVICE_READER, () => stageFile("guest-photos", "x", new Uint8Array([1]), "image/webp"))).rejects.toThrow(/membaca data/);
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
