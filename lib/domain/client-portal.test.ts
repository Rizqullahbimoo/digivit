import { describe, expect, it } from "vitest";
import {
  canClientEditGuests,
  clientNextAction,
  dpDueAt,
  guardClientCancel,
  guardClientPreviewDecision,
  isDpOverdue,
  MAX_PREVIEW_REVISIONS,
  orderProgress,
} from "./client-portal";
import { amountMatches, gatewayOrderId, gatewayPaidAt, gatewaySignature, isValidSignature, mapGatewayStatus, notificationKey } from "./gateway";
import { emptyOrderForm, firstInvalidStep, quotaWarning, toEventDetails, validateStep } from "./order-form";
import { hashPassword, hashResetToken, newResetToken, passwordProblem, verifyPassword } from "./password";

describe("kata sandi klien", () => {
  it("hash dan verifikasi", () => {
    const h = hashPassword("Rahasia123");
    expect(h).not.toContain("Rahasia123");
    expect(verifyPassword("Rahasia123", h)).toBe(true);
    expect(verifyPassword("rahasia123", h)).toBe(false);
    expect(verifyPassword("Rahasia123", null)).toBe(false);
    expect(verifyPassword("Rahasia123", "rusak")).toBe(false);
  });
  it("hash berbeda tiap kali (salt acak)", () => {
    expect(hashPassword("Rahasia123")).not.toBe(hashPassword("Rahasia123"));
  });
  it("aturan kata sandi", () => {
    expect(passwordProblem("pendek1")).toMatch(/minimal 8/);
    expect(passwordProblem("hanyahuruf")).toMatch(/huruf dan angka/);
    expect(passwordProblem("12345678")).toMatch(/huruf dan angka/);
    expect(passwordProblem("Rahasia123")).toBeNull();
  });
  it("token atur ulang hanya disimpan hash-nya", () => {
    const { token, tokenHash } = newResetToken();
    expect(token.length).toBeGreaterThanOrEqual(40);
    expect(tokenHash).toBe(hashResetToken(token));
    expect(tokenHash).not.toContain(token);
  });
});

describe("batas bayar DP 2 × 24 jam", () => {
  const submitted = new Date("2026-12-01T10:00:00Z");
  const due = dpDueAt(submitted);
  it("jatuh tempo tepat 48 jam", () => expect(due).toBe("2026-12-03T10:00:00.000Z"));
  it("kedaluwarsa hanya setelah lewat batas dan belum bayar", () => {
    const order = { status: "awaiting_dp" as const };
    expect(isDpOverdue(order, { status: "pending", dueAt: due }, new Date("2026-12-03T09:59:00Z"))).toBe(false);
    expect(isDpOverdue(order, { status: "pending", dueAt: due }, new Date("2026-12-03T10:01:00Z"))).toBe(true);
    expect(isDpOverdue(order, { status: "rejected", dueAt: due }, new Date("2026-12-04T00:00:00Z"))).toBe(true);
  });
  it("bukti yang menunggu verifikasi menahan kedaluwarsa", () => {
    expect(isDpOverdue({ status: "awaiting_dp" }, { status: "awaiting_verification", dueAt: due }, new Date("2026-12-09T00:00:00Z"))).toBe(false);
  });
  it("status selain Menunggu DP tidak kedaluwarsa", () => {
    expect(isDpOverdue({ status: "awaiting_verification" }, { status: "pending", dueAt: due }, new Date("2026-12-09T00:00:00Z"))).toBe(false);
  });
});

describe("pratinjau undangan", () => {
  const base = { status: "awaiting_client_approval" as const, paymentStatus: "dp" as const, previewRevisionCount: 0 };
  it("setujui", () => expect(guardClientPreviewDecision(base, "approve", "").ok).toBe(true));
  it("tidak bisa disetujui di status lain", () => expect(guardClientPreviewDecision({ ...base, status: "processing" }, "approve", "").ok).toBe(false));
  it("revisi wajib catatan", () => expect(guardClientPreviewDecision(base, "revise", "ganti").ok).toBe(false));
  it(`revisi maksimal ${MAX_PREVIEW_REVISIONS} kali`, () => {
    expect(guardClientPreviewDecision({ ...base, previewRevisionCount: 2 }, "revise", "Nama mempelai salah eja").ok).toBe(true);
    const r = guardClientPreviewDecision({ ...base, previewRevisionCount: 3 }, "revise", "Nama mempelai salah eja");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/Hubungi admin/);
  });
});

describe("hak ubah klien", () => {
  it("daftar tamu bisa diubah sampai pratinjau disetujui", () => {
    expect(canClientEditGuests("awaiting_dp")).toBe(true);
    expect(canClientEditGuests("awaiting_client_approval")).toBe(true);
    expect(canClientEditGuests("ready_to_send")).toBe(false);
    expect(canClientEditGuests("sent")).toBe(false);
    expect(canClientEditGuests("cancelled")).toBe(false);
  });
  it("pembatalan klien hanya dari Diproses, dengan pernyataan DP hangus", () => {
    expect(guardClientCancel({ status: "processing" }, "Acara ditunda", true).ok).toBe(true);
    expect(guardClientCancel({ status: "processing" }, "Acara ditunda", false).ok).toBe(false);
    expect(guardClientCancel({ status: "awaiting_dp" }, "Acara ditunda", true).ok).toBe(false);
  });
});

describe("timeline progres", () => {
  it("DP belum terverifikasi tidak dihitung selesai", () => {
    expect(orderProgress({ status: "awaiting_verification", paymentStatus: "unpaid" }).done).toBe(1);
    expect(orderProgress({ status: "awaiting_verification", paymentStatus: "dp" }).done).toBe(2);
  });
  it("langkah saat ini ditandai", () => {
    const p = orderProgress({ status: "awaiting_client_approval", paymentStatus: "dp" });
    expect(p.steps[4]).toEqual({ label: "Persetujuan pratinjau", state: "current" });
    expect(p.steps[3].state).toBe("done");
  });
  it("selesai = 8 langkah", () => expect(orderProgress({ status: "completed", paymentStatus: "paid" }).done).toBe(8));
  it("pesanan berhenti tidak punya langkah aktif", () => {
    const p = orderProgress({ status: "rejected", paymentStatus: "dp" });
    expect(p.stopped).toBe(true);
    expect(p.steps.some((s) => s.state === "current")).toBe(false);
  });
  it("aksi berikutnya", () => {
    expect(clientNextAction({ status: "awaiting_dp", paymentStatus: "unpaid", resultsLocked: false }, [{ type: "dp", status: "pending" }])?.kind).toBe("pay_dp");
    expect(clientNextAction({ status: "awaiting_verification", paymentStatus: "unpaid", resultsLocked: false }, [{ type: "dp", status: "rejected" }])?.kind).toBe("reupload_proof");
    expect(clientNextAction({ status: "results_held", paymentStatus: "dp", resultsLocked: true }, [])?.kind).toBe("unlock_results");
    expect(clientNextAction({ status: "sent", paymentStatus: "dp", resultsLocked: false }, [{ type: "settlement", status: "pending" }])?.kind).toBe("pay_settlement");
    // Tahap 4b: teks undangan WhatsApp
    expect(clientNextAction({ status: "processing", paymentStatus: "dp", resultsLocked: false, wa: { status: "none" } }, [])?.kind).toBe("choose_wa_text");
    expect(clientNextAction({ status: "processing", paymentStatus: "dp", resultsLocked: false, wa: { status: "submitted" } }, [])?.kind).toBe("wait");
    expect(clientNextAction({ status: "ready_to_send", paymentStatus: "dp", resultsLocked: false, wa: { status: "changes_requested" } }, [])?.label).toMatch(/Perbaiki/);
    expect(clientNextAction({ status: "awaiting_client_approval", paymentStatus: "dp", resultsLocked: false, wa: { status: "none" } }, [])?.kind).toBe("review_preview");
  });
});

describe("notifikasi payment gateway", () => {
  const key = "SB-Mid-server-DEMO";
  const n = { order_id: "DGV-2612-0001-DP-1", status_code: "200", gross_amount: "2500000.00", transaction_status: "settlement" };
  it("tanda tangan valid diterima", () => {
    expect(isValidSignature({ ...n, signature_key: gatewaySignature(n.order_id, n.status_code, n.gross_amount, key) }, key)).toBe(true);
  });
  it("tanda tangan salah / kunci lain / nominal diubah ditolak", () => {
    const sig = gatewaySignature(n.order_id, n.status_code, n.gross_amount, key);
    expect(isValidSignature({ ...n, signature_key: sig }, "kunci-lain")).toBe(false);
    expect(isValidSignature({ ...n, gross_amount: "1.00", signature_key: sig }, key)).toBe(false);
    expect(isValidSignature({ ...n, signature_key: "abc" }, key)).toBe(false);
  });
  it("pemetaan status", () => {
    expect(mapGatewayStatus("settlement")).toBe("paid");
    expect(mapGatewayStatus("capture", "accept")).toBe("paid");
    expect(mapGatewayStatus("capture", "challenge")).toBe("pending");
    expect(mapGatewayStatus("pending")).toBe("pending");
    expect(mapGatewayStatus("expire")).toBe("expired");
    expect(mapGatewayStatus("deny")).toBe("failed");
  });
  it("nominal harus sama persis", () => {
    expect(amountMatches("2500000.00", 2_500_000)).toBe(true);
    expect(amountMatches("2499999.00", 2_500_000)).toBe(false);
    expect(amountMatches("abc", 2_500_000)).toBe(false);
  });
  it("kunci idempoten & order_id", () => {
    expect(notificationKey(n)).toBe("DGV-2612-0001-DP-1:settlement");
    expect(gatewayOrderId("DGV-2612-0001", "settlement", 2)).toBe("DGV-2612-0001-PL-2");
  });
  it("waktu bayar gateway (GMT+7) → UTC; format tak dikenal → null", () => {
    expect(gatewayPaidAt({ settlement_time: "2026-12-05 08:30:00" })).toBe("2026-12-05T01:30:00.000Z");
    expect(gatewayPaidAt({ transaction_time: "2026-12-05 00:10:00" })).toBe("2026-12-04T17:10:00.000Z");
    expect(gatewayPaidAt({ settlement_time: "kemarin" })).toBeNull();
    expect(gatewayPaidAt({})).toBeNull();
  });
});

describe("form pemesanan", () => {
  const booker = { name: "Keluarga Uji", email: "uji@contoh.id", phone: "0812-3456-7890", institution: "" };
  it("langkah pemesan", () => {
    const d = emptyOrderForm({ ...booker, phone: "123" });
    expect(validateStep(0, d)["booker.phone"]).toMatch(/tidak valid/);
    expect(validateStep(0, emptyOrderForm(booker))).toEqual({});
  });
  it("tanggal acara wajib di masa depan", () => {
    const d = emptyOrderForm(booker);
    d.event = { ...d.event, name: "Pernikahan Uji", type: "wedding", date: "2020-01-01", time: "10:00", venueName: "Gedung", venueAddress: "Jl. Contoh 1" };
    expect(validateStep(1, d)["event.date"]).toMatch(/masa depan/);
  });
  it("daftar tamu minimal 1 dan nomor valid", () => {
    const d = emptyOrderForm(booker);
    expect(validateStep(4, d).guests).toMatch(/minimal 1/);
    d.guests = [{ name: "Tamu", phone: "08xx", institution: null, category: null }];
    expect(validateStep(4, d).guests).toMatch(/baris 1/);
  });
  it("langkah pertama yang bermasalah", () => {
    expect(firstInvalidStep(emptyOrderForm(booker))).toBe(1);
  });
  it("waktu lokal acara → UTC sesuai zona", () => {
    const d = emptyOrderForm(booker);
    const e = { ...d.event, name: "Acara", type: "formal" as const, date: "2027-01-10", time: "19:00", timezone: "Asia/Makassar" as const, venueName: "Aula", venueAddress: "Jl. 1", sessions: [{ name: "Resepsi", date: "2027-01-10", time: "20:00", place: "" }] };
    const out = toEventDetails(e);
    expect(out.startsAt).toBe("2027-01-10T11:00:00.000Z");
    expect(out.sessions?.[0]).toEqual({ name: "Resepsi", startsAt: "2027-01-10T12:00:00.000Z", place: "Aula" });
  });
  it("kuota hanya peringatan", () => {
    expect(quotaWarning(100, 150)).toBeNull();
    expect(quotaWarning(160, 150)).toMatch(/tetap bisa dikirim/);
  });
});

describe("validasi gambar unggahan", async () => {
  const { parseImageDataUrl } = await import("./images");
  const png = "data:image/png;base64," + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).toString("base64");
  it("PNG asli diterima", () => expect(parseImageDataUrl(png)).toEqual({ mime: "image/png", base64: png.split(",")[1] }));
  it("isi bukan gambar ditolak walau prefiks image/png", () => {
    const fake = "data:image/png;base64," + Buffer.from("<script>alert(1)</script>").toString("base64");
    expect(parseImageDataUrl(fake)).toHaveProperty("error");
  });
  it("jenis lain (svg/pdf) ditolak", () => expect(parseImageDataUrl("data:image/svg+xml;base64,PHN2Zz4=")).toHaveProperty("error"));
  it("terlalu besar ditolak", () => expect(parseImageDataUrl(png, 4)).toHaveProperty("error"));
});
