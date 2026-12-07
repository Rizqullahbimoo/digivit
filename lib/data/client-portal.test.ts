import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_GATEWAY_SERVER_KEY } from "@/config/demo";
import { gatewaySignature } from "@/lib/domain/gateway";
import { emptyOrderForm } from "@/lib/domain/order-form";
import type { OrderFormDraftData } from "@/lib/domain/types";
import { getSimulationGateway } from "@/lib/payments/gateway";
import * as cp from "./client-portal";
import { verifyQrisPayment } from "./mutations";
import { db, resetDb } from "./mock-db";

/**
 * Tes alur portal klien di basis data DEMO: kepemilikan (padanan RLS), kirim pesanan,
 * pembayaran (webhook bertanda tangan, idempoten, nominal), kedaluwarsa DP, pratinjau, batal.
 */

const client = (i: number) => db().clients[i];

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

async function submitNew(clientIdx = 0) {
  const c = client(clientIdx);
  const pkg = db().packages.find((p) => p.isActive)!;
  const saved = cp.saveDraft(c.id, null, 5, filledForm(pkg.id));
  if (!saved.ok) throw new Error(saved.reason);
  const r = await cp.submitOrder(c.id, saved.data!.draftId, true, true);
  if (!r.ok) throw new Error(r.reason);
  return db().orders.find((o) => o.id === r.data!.orderId)!;
}

async function payViaGateway(clientId: string, paymentId: string, amountOverride?: string) {
  const start = await cp.startGatewayPayment(clientId, paymentId);
  if (!start.ok) throw new Error(start.reason);
  const gid = db().payments.find((p) => p.id === paymentId)!.gatewayRef!;
  const remote = getSimulationGateway()!.simulate(gid, "settlement")!;
  if (amountOverride) remote.gross_amount = amountOverride;
  const n = { ...remote, signature_key: gatewaySignature(remote.order_id, remote.status_code, remote.gross_amount, DEMO_GATEWAY_SERVER_KEY) };
  return cp.processGatewayNotification(n);
}

beforeEach(() => resetDb());

function draftIdOf(r: ReturnType<typeof cp.saveDraft>) {
  if (!r.ok) throw new Error(r.reason);
  return r.data!.draftId;
}

describe("akun klien", () => {
  it("akun DEMO bisa masuk; kata sandi salah ditolak", () => {
    expect(cp.authenticateClient("klien1@contoh.id", "Demo12345")?.id).toBe(client(0).id);
    expect(cp.authenticateClient("KLIEN1@contoh.id ", "Demo12345")?.id).toBe(client(0).id);
    expect(cp.authenticateClient("klien1@contoh.id", "salah123")).toBeNull();
    expect(cp.authenticateClient("tidakada@contoh.id", "Demo12345")).toBeNull();
  });
  it("email ganda ditolak saat daftar", () => {
    expect(cp.registerClient({ name: "X", email: "klien1@contoh.id", phone: "081234567890", institution: "", password: "Rahasia123" }).ok).toBe(false);
  });
  it("token atur ulang hanya sekali pakai", () => {
    const t = cp.requestPasswordReset("klien1@contoh.id")!.token;
    expect(cp.resetPassword(t, "BaruSekali9").ok).toBe(true);
    expect(cp.resetPassword(t, "LagiLagi99").ok).toBe(false);
    expect(cp.authenticateClient("klien1@contoh.id", "BaruSekali9")).not.toBeNull();
  });
});

describe("kirim pesanan", () => {
  it("draf → Menunggu DP, DP 50% + invoice, nomor tamu dinormalisasi, draf dihapus", async () => {
    const order = await submitNew();
    expect(order.status).toBe("awaiting_dp");
    expect(order.dpAmount).toBe(order.totalAmount / 2);
    expect(order.cancellationTermsAcceptedAt).not.toBeNull();
    expect(order.draftGuests[0].phone).toBe("6281234567891");
    const dp = db().payments.find((p) => p.orderId === order.id && p.type === "dp")!;
    expect(Date.parse(dp.dueAt) - Date.parse(order.createdAt)).toBeGreaterThan(47 * 3600_000);
    expect(db().invoices.some((i) => i.paymentId === dp.id && i.type === "dp")).toBe(true);
    expect(db().orderDrafts.filter((x) => x.clientId === client(0).id)).toHaveLength(0);
  });
  it("tanpa persetujuan syarat ditolak", async () => {
    const c = client(0);
    const saved = cp.saveDraft(c.id, null, 5, filledForm(db().packages[0].id));
    expect((await cp.submitOrder(c.id, draftIdOf(saved), false, true)).ok).toBe(false);
  });
  it("draf klien lain tidak bisa dikirim/diubah (kepemilikan)", async () => {
    const saved = cp.saveDraft(client(0).id, null, 0, filledForm(db().packages[0].id));
    expect((await cp.submitOrder(client(1).id, draftIdOf(saved), true, true)).ok).toBe(false);
    expect(cp.saveDraft(client(1).id, draftIdOf(saved), 1, filledForm(db().packages[0].id)).ok).toBe(false);
  });
  it("data tidak lengkap ditolak di server walau browser mengirim", async () => {
    const c = client(0);
    const f = filledForm(db().packages[0].id);
    f.event.date = "2020-01-01";
    const saved = cp.saveDraft(c.id, null, 5, f);
    const r = await cp.submitOrder(c.id, draftIdOf(saved), true, true);
    expect(r.ok).toBe(false);
  });
});

describe("pembayaran", () => {
  it("gateway: notifikasi valid → DP lunas, Menunggu verifikasi, tagihan pelunasan terbit", async () => {
    const order = await submitNew();
    const dp = db().payments.find((p) => p.orderId === order.id && p.type === "dp")!;
    expect((await payViaGateway(order.clientId, dp.id)).status).toBe(200);
    expect(dp.status).toBe("paid");
    expect(order.paymentStatus).toBe("dp");
    expect(order.status).toBe("awaiting_verification");
    expect(db().payments.some((p) => p.orderId === order.id && p.type === "settlement")).toBe(true);
  });
  it("tanda tangan salah ditolak 401 dan status tidak berubah", async () => {
    const order = await submitNew();
    const dp = db().payments.find((p) => p.orderId === order.id && p.type === "dp")!;
    await cp.startGatewayPayment(order.clientId, dp.id);
    const remote = getSimulationGateway()!.simulate(dp.gatewayRef!, "settlement")!;
    const out = await cp.processGatewayNotification({ ...remote, signature_key: gatewaySignature(remote.order_id, remote.status_code, remote.gross_amount, "kunci-palsu") });
    expect(out.status).toBe(401);
    expect(dp.status).toBe("pending");
  });
  it("notifikasi sama dua kali hanya diproses sekali", async () => {
    const order = await submitNew();
    const dp = db().payments.find((p) => p.orderId === order.id && p.type === "dp")!;
    await payViaGateway(order.clientId, dp.id);
    const remote = (await getSimulationGateway()!.getStatus(dp.gatewayRef!))!;
    const again = await cp.processGatewayNotification({ ...remote, signature_key: gatewaySignature(remote.order_id, remote.status_code, remote.gross_amount, DEMO_GATEWAY_SERVER_KEY) });
    expect(again.message).toBe("Sudah diproses.");
    expect(db().payments.filter((p) => p.orderId === order.id && p.type === "settlement")).toHaveLength(1);
  });
  it("nominal tidak cocok tidak menandai lunas", async () => {
    const order = await submitNew();
    const dp = db().payments.find((p) => p.orderId === order.id && p.type === "dp")!;
    await payViaGateway(order.clientId, dp.id, "1000.00");
    expect(dp.status).toBe("pending");
  });
  it("klien lain tidak bisa membayar/mengunggah bukti tagihan ini", async () => {
    const order = await submitNew(0);
    const dp = db().payments.find((p) => p.orderId === order.id && p.type === "dp")!;
    expect((await cp.startGatewayPayment(client(1).id, dp.id)).ok).toBe(false);
    expect(cp.uploadPaymentProof(client(1).id, dp.id, "image/png", "AAAA").ok).toBe(false);
  });
  it("QRIS: unggah bukti → Menunggu verifikasi; status bayar TIDAK berubah jadi lunas", async () => {
    const order = await submitNew();
    const dp = db().payments.find((p) => p.orderId === order.id && p.type === "dp")!;
    expect(cp.uploadPaymentProof(order.clientId, dp.id, "image/png", "AAAA").ok).toBe(true);
    expect(dp.status).toBe("awaiting_verification");
    expect(order.status).toBe("awaiting_verification");
    expect(order.paymentStatus).toBe("unpaid");
  });
});

describe("tanggal bayar & pelunasan lebih awal (founder 2026-12-05)", () => {
  it("pelunasan jauh sebelum H-1 diterima; invoice langsung lunas dengan waktu settlement gateway", async () => {
    const order = await submitNew();
    const dp = db().payments.find((p) => p.orderId === order.id && p.type === "dp")!;
    await payViaGateway(order.clientId, dp.id);
    const pl = db().payments.find((p) => p.orderId === order.id && p.type === "settlement")!;
    expect(Date.parse(pl.dueAt)).toBeGreaterThan(Date.now() + 7 * 24 * 3600_000); // masih jauh dari H-1
    const start = await cp.startGatewayPayment(order.clientId, pl.id);
    expect(start.ok).toBe(true);
    const remote = getSimulationGateway()!.simulate(pl.gatewayRef!, "settlement")!;
    remote.settlement_time = "2026-12-05 09:15:00";
    const out = await cp.processGatewayNotification({ ...remote, signature_key: gatewaySignature(remote.order_id, remote.status_code, remote.gross_amount, DEMO_GATEWAY_SERVER_KEY) });
    expect(out.status).toBe(200);
    const inv = db().invoices.find((i) => i.paymentId === pl.id)!;
    expect(inv.status).toBe("paid");
    expect(inv.paidAt).toBe("2026-12-05T02:15:00.000Z");
    expect(order.paymentStatus).toBe("paid");
  });
  it("QRIS: tanggal bayar = waktu unggah bukti, bukan waktu admin memverifikasi", async () => {
    const order = await submitNew();
    const dp = db().payments.find((p) => p.orderId === order.id && p.type === "dp")!;
    cp.uploadPaymentProof(order.clientId, dp.id, "image/png", "AAAA");
    const proof = db().paymentProofs.find((x) => x.paymentId === dp.id)!;
    proof.createdAt = "2026-12-01T03:00:00.000Z";
    expect(verifyQrisPayment(dp.id, "approve", "", "Admin Uji").ok).toBe(true);
    const inv = db().invoices.find((i) => i.paymentId === dp.id)!;
    expect(inv.status).toBe("paid");
    expect(inv.paidAt).toBe("2026-12-01T03:00:00.000Z");
    expect(dp.confirmedAt).not.toBe(proof.createdAt);
  });
});

describe("kedaluwarsa DP (2 × 24 jam)", () => {
  it("Menunggu DP lewat batas → Kedaluwarsa, invoice void", async () => {
    const order = await submitNew();
    const dp = db().payments.find((p) => p.orderId === order.id && p.type === "dp")!;
    cp.expireOverdueOrders(new Date(Date.now() + 47 * 3600_000));
    expect(order.status).toBe("awaiting_dp");
    cp.expireOverdueOrders(new Date(Date.now() + 49 * 3600_000));
    expect(order.status).toBe("expired");
    expect(dp.status).toBe("expired");
    expect(db().invoices.find((i) => i.paymentId === dp.id)!.status).toBe("void");
  });
  it("bukti QRIS sudah diunggah → tidak kedaluwarsa", async () => {
    const order = await submitNew();
    const dp = db().payments.find((p) => p.orderId === order.id && p.type === "dp")!;
    cp.uploadPaymentProof(order.clientId, dp.id, "image/png", "AAAA");
    cp.expireOverdueOrders(new Date(Date.now() + 72 * 3600_000));
    expect(order.status).toBe("awaiting_verification");
  });
});

describe("pratinjau, tamu, dan batal", () => {
  const approvalOrder = () => db().orders.find((o) => o.status === "awaiting_client_approval")!;

  it("setujui → Siap disebar + waktu persetujuan; daftar tamu terkunci", () => {
    const o = approvalOrder();
    expect(cp.clientPreviewDecision(o.clientId, o.id, "approve", "").ok).toBe(true);
    expect(o.status).toBe("ready_to_send");
    expect(o.previewApprovedAt).not.toBeNull();
    expect(cp.clientSaveGuest(o.clientId, o.id, null, { name: "Baru", phone: null, email: null, institution: null, category: null }).ok).toBe(false);
  });
  it("revisi maksimal 3 kali", () => {
    const o = approvalOrder();
    o.previewRevisionCount = 2;
    expect(cp.clientPreviewDecision(o.clientId, o.id, "revise", "Ganti ejaan nama mempelai.").ok).toBe(true);
    expect(o.previewRevisionCount).toBe(3);
    o.status = "awaiting_client_approval";
    expect(cp.clientPreviewDecision(o.clientId, o.id, "revise", "Ganti lagi warna latar belakang.").ok).toBe(false);
  });
  it("klien lain tidak bisa memutuskan pratinjau", () => {
    const o = approvalOrder();
    const other = db().clients.find((c) => c.id !== o.clientId)!;
    expect(cp.clientPreviewDecision(other.id, o.id, "approve", "").ok).toBe(false);
    expect(o.status).toBe("awaiting_client_approval");
  });
  it("tambah tamu sebelum disetujui masuk ke acara dengan kode unik", () => {
    const o = approvalOrder();
    const before = db().guests.filter((g) => g.eventId === o.eventId).length;
    expect(cp.clientSaveGuest(o.clientId, o.id, null, { name: "Tamu Susulan", phone: "+6281299990000", email: null, institution: null, category: "Keluarga" }).ok).toBe(true);
    const after = db().guests.filter((g) => g.eventId === o.eventId);
    expect(after).toHaveLength(before + 1);
    expect(after.at(-1)!.code.length).toBeGreaterThanOrEqual(10);
  });
  it("batal oleh klien hanya saat Diproses dan DP hangus", () => {
    const o = db().orders.find((x) => x.status === "processing")!;
    expect(cp.clientCancelOrder(o.clientId, o.id, "Acara ditunda", false).ok).toBe(false);
    expect(cp.clientCancelOrder(o.clientId, o.id, "Acara ditunda", true).ok).toBe(true);
    expect(o.status).toBe("cancelled");
    expect(o.dpResolution).toBe("forfeited");
    const approval = approvalOrder();
    expect(cp.clientCancelOrder(approval.clientId, approval.id, "Acara ditunda", true).ok).toBe(false);
  });
});

describe("permintaan musik & budaya di pesanan", () => {
  it("tersimpan dari form pemesanan", async () => {
    const c = client(0);
    const pkg = db().packages.find((p) => p.isActive)!;
    const f = { ...filledForm(pkg.id), templateId: "adat-nusantara" as const, cultureId: "minang", music: { wanted: true, note: "Instrumental saluang" } };
    const saved = cp.saveDraft(c.id, null, 5, f);
    if (!saved.ok) throw new Error(saved.reason);
    const r = await cp.submitOrder(c.id, draftIdOf(saved), true, true);
    if (!r.ok) throw new Error(r.reason);
    const order = db().orders.find((o) => o.id === r.data!.orderId)!;
    expect(order.requestedCultureId).toBe("minang");
    expect(order.musicRequest).toEqual({ wanted: true, note: "Instrumental saluang" });
  });
});
