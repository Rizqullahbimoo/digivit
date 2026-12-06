import { describe, expect, it } from "vitest";
import { ORDER_STATUSES, ORDER_STATUS_TRANSITIONS } from "@/lib/status";
import { generateGuestCode, generatePin, hashPin, isValidGuestCode, SAFE_ALPHABET, verifyPin } from "./codes";
import { daysUntil, endOfLocalDay, fromLocalInput, hLabel, localDateKey, toLocalInput } from "./dates";
import { attendanceSummary, validateGuestRows } from "./guests";
import { availableAdminActions, broadcastEligibility, dpResolutionOnStop, formatOrderNumber, guardAdminAction, guardDpReview } from "./orders";
import { computeDp, computeRemaining, derivePaymentStatus, isUnpaidNearEvent, settlementDueDates } from "./payments";
import { formatPhone, maskPhone, normalizePhone } from "./phone";
import type { Checkin, Guest, Order, Payment, Rsvp } from "./types";

describe("kode tamu & PIN", () => {
  it("kode acak ≥10 karakter dari alfabet aman tanpa karakter ambigu", () => {
    const codes = new Set(Array.from({ length: 2000 }, generateGuestCode));
    expect(codes.size).toBe(2000);
    for (const c of codes) expect(isValidGuestCode(c)).toBe(true);
    for (const ch of "0O1lI") expect(SAFE_ALPHABET).not.toContain(ch);
  });
  it("PIN 6 digit, hanya hash yang disimpan dan bisa diverifikasi", () => {
    const pin = generatePin();
    expect(pin).toMatch(/^\d{6}$/);
    const h = hashPin(pin);
    expect(h).not.toContain(pin);
    expect(verifyPin(pin, h)).toBe(true);
    expect(verifyPin(pin === "000000" ? "111111" : "000000", h)).toBe(false);
  });
});

describe("nomor WhatsApp", () => {
  it.each([
    ["0812-3456-7890", "6281234567890"],
    ["+62 812 3456 7890", "6281234567890"],
    ["6281234567890", "6281234567890"],
    ["81234567890", "6281234567890"],
  ])("menormalkan %s", (input, out) => expect(normalizePhone(input)).toBe(out));
  it.each(["0812-34", "021-555-1234", "abc", "", "62712345678"])("menolak %s", (input) => expect(normalizePhone(input)).toBeNull());
  it("format & masking", () => {
    expect(formatPhone("6281234567890")).toBe("0812-3456-7890");
    expect(maskPhone("6281234567890")).toBe("0812-****-7890");
  });
});

describe("tanggal acara (WIB/WITA/WIT)", () => {
  const event = "2026-12-19T03:00:00Z"; // 10.00 WIB, 19 Des
  it("tanggal lokal", () => {
    expect(localDateKey("2026-12-18T18:00:00Z", "Asia/Jakarta")).toBe("2026-12-19");
    expect(localDateKey("2026-12-18T16:30:00Z", "Asia/Jayapura")).toBe("2026-12-19");
  });
  it("akhir hari lokal H-1 & H+1", () => {
    expect(endOfLocalDay(event, "Asia/Jakarta", -1)).toBe("2026-12-18T16:59:59.000Z");
    expect(endOfLocalDay(event, "Asia/Jakarta", 1)).toBe("2026-12-20T16:59:59.000Z");
  });
  it("H-n relatif", () => {
    expect(daysUntil(event, "Asia/Jakarta", new Date("2026-12-16T05:00:00Z"))).toBe(3);
    expect(hLabel(0)).toBe("Hari-H");
    expect(hLabel(3)).toBe("H-3");
    expect(hLabel(-1)).toBe("H+1");
  });
  it("input datetime-local bolak-balik", () => {
    expect(toLocalInput(event, "Asia/Makassar")).toBe("2026-12-19T11:00");
    expect(fromLocalInput("2026-12-19T11:00", "Asia/Makassar")).toBe("2026-12-19T03:00:00.000Z");
  });
});

const baseOrder = (p: Partial<Order> = {}): Order => ({
  id: "o", orderNumber: "DGV-2612-0001", vendorId: "v", clientId: "c", packageId: "p",
  packageSnapshot: { id: "p", name: "P", maxInvites: 100, features: [], price: 5_000_000 },
  totalAmount: 5_000_000, dpAmount: 2_500_000,
  eventDetails: { name: "E", type: "wedding", startsAt: "2026-12-19T03:00:00Z", timezone: "Asia/Jakarta", venueName: "", venueAddress: "", mapUrl: "", notes: "" },
  requestedTemplateId: null, requestedCultureId: null, musicRequest: null, draftGuests: [], status: "awaiting_verification", paymentStatus: "dp", resultsLocked: false,
  eventId: null, cancellationTermsAcceptedAt: null, previewApprovedAt: null, previewRevisionCount: 0, wa: { templateId: null, text: "", status: "none", note: null, submittedAt: null, approvedAt: null, approvedBy: null }, waClauseAcceptedAt: null, waClauseRecord: null, adminNotes: "", isNew: false,
  createdBy: "client", stoppedBy: null, dpResolution: null, dpResolutionNote: null, dpResolvedBy: null, dpResolvedAt: null,
  createdAt: "", updatedAt: "", ...p,
});

describe("pembayaran (PRD 4.4)", () => {
  it("DP 50% dan sisa", () => {
    expect(computeDp(5_000_000)).toBe(2_500_000);
    expect(computeDp(3_333_333)).toBe(1_666_667);
    expect(computeRemaining({ totalAmount: 5_000_000, dpAmount: 2_500_000 })).toBe(2_500_000);
  });
  it("pelunasan jatuh tempo H-1, batas akhir H+1", () => {
    const d = settlementDueDates("2026-12-19T03:00:00Z", "Asia/Jakarta");
    expect(localDateKey(d.dueAt, "Asia/Jakarta")).toBe("2026-12-18");
    expect(localDateKey(d.finalDueAt, "Asia/Jakarta")).toBe("2026-12-20");
  });
  it("status pembayaran hanya dari transaksi terverifikasi", () => {
    const p = (type: Payment["type"], status: Payment["status"]) => ({ type, status }) as Payment;
    expect(derivePaymentStatus([p("dp", "awaiting_verification")])).toBe("unpaid");
    expect(derivePaymentStatus([p("dp", "paid"), p("settlement", "pending")])).toBe("dp");
    expect(derivePaymentStatus([p("dp", "paid"), p("settlement", "paid")])).toBe("paid");
  });
  it("belum lunas ≤3 hari sebelum acara", () => {
    const now = new Date("2026-12-16T05:00:00Z");
    expect(isUnpaidNearEvent(baseOrder({ status: "sent" }), now)).toBe(true);
    expect(isUnpaidNearEvent(baseOrder({ status: "sent", paymentStatus: "paid" }), now)).toBe(false);
    expect(isUnpaidNearEvent(baseOrder({ status: "sent" }), new Date("2026-12-10T05:00:00Z"))).toBe(false);
    expect(isUnpaidNearEvent(baseOrder({ status: "cancelled" }), now)).toBe(false);
  });
});

describe("transisi pesanan (PRD 4.3)", () => {
  it("setiap status punya entri transisi", () => {
    for (const s of ORDER_STATUSES) expect(ORDER_STATUS_TRANSITIONS[s]).toBeDefined();
  });
  it("aksi admin mengikuti diagram", () => {
    expect(availableAdminActions({ status: "awaiting_verification" })).toEqual(["approve", "request_revision", "reject"]);
    expect(availableAdminActions({ status: "processing" })).toEqual(["send_preview", "cancel"]);
    expect(availableAdminActions({ status: "completed" })).toEqual([]);
  });
  it("revisi & tolak wajib catatan; setujui butuh DP terverifikasi", () => {
    expect(guardAdminAction(baseOrder(), "reject", "").ok).toBe(false);
    expect(guardAdminAction(baseOrder(), "reject", "Tanggal penuh").ok).toBe(true);
    expect(guardAdminAction(baseOrder({ paymentStatus: "unpaid" }), "approve", "").ok).toBe(false);
    expect(guardAdminAction(baseOrder(), "approve", "").ok).toBe(true);
    expect(guardAdminAction(baseOrder({ status: "draft" }), "approve", "").ok).toBe(false);
  });
  it("broadcast hanya untuk Siap Disebar dengan DP", () => {
    expect(broadcastEligibility(baseOrder({ status: "ready_to_send" })).ok).toBe(true);
    expect(broadcastEligibility(baseOrder({ status: "sent" })).ok).toBe(true);
    expect(broadcastEligibility(baseOrder({ status: "awaiting_client_approval" })).ok).toBe(false);
    expect(broadcastEligibility(baseOrder({ status: "ready_to_send", paymentStatus: "unpaid" })).ok).toBe(false);
    expect(broadcastEligibility(null).ok).toBe(false);
  });
  it("nomor pesanan", () => {
    expect(formatOrderNumber(new Date("2026-12-02T00:00:00Z"), 7)).toBe("DGV-2612-0007");
  });
});

describe("impor tamu", () => {
  it("validasi baris: nama wajib, nomor, duplikat", () => {
    const rows = validateGuestRows(
      [
        { name: "Budi", phone: "0812 3456 7890" },
        { name: "", phone: "0812 3456 7891" },
        { name: "Sari", phone: "0812-34" },
        { name: "Dewi", phone: "+6281234567890" },
        { name: "Andi", phone: "0811 1111 1111" },
        { name: "Tanpa Kontak" },
        { name: "Pendamping", companions: "x" },
      ],
      [{ phone: "6281111111111", email: null }],
      1,
    );
    expect(rows[0].errors).toEqual([]);
    expect(rows[0].phone).toBe("6281234567890");
    expect(rows[0].companions).toBe(1);
    expect(rows[1].errors).toContain("Nama wajib diisi.");
    expect(rows[2].errors[0]).toMatch(/tidak valid/);
    expect(rows[3].errors[0]).toMatch(/baris 2/);
    expect(rows[4].errors).toContain("Nomor sudah terdaftar di acara ini.");
    expect(rows[5].warnings.length).toBe(1);
    expect(rows[6].errors[0]).toMatch(/pendamping/);
  });
});

describe("ringkasan kehadiran", () => {
  it("hanya check-in valid yang dihitung, walk-in terpisah", () => {
    const g = (id: string, source: Guest["source"] = "invited") => ({ id, source }) as Guest;
    const c = (guestId: string, status: Checkin["status"]) => ({ guestId, status }) as Checkin;
    const r = (guestId: string, status: Rsvp["status"]) => ({ guestId, status }) as Rsvp;
    const s = attendanceSummary(
      [g("a"), g("b"), g("c"), g("d"), g("w", "walkin")],
      [c("a", "valid"), c("a", "duplicate"), c("b", "cancelled"), c("w", "valid")],
      [r("a", "attending"), r("b", "not_attending")],
    );
    expect(s).toMatchObject({ invited: 4, checkedIn: 2, walkin: 1, notArrived: 3, attendanceRate: 25, rsvpAttending: 1, rsvpNotAttending: 1, rsvpPending: 2 });
  });
});

describe("palet template", () => {
  it("teks di atas warna utama & latar memenuhi WCAG AA", async () => {
    const { TEMPLATES } = await import("./templates");
    const { contrastRatio } = await import("@/lib/contrast");
    for (const t of TEMPLATES) {
      for (const p of t.palettes) {
        expect(contrastRatio(p.onPrimary, p.primary), `${t.id} onPrimary`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.ink, p.background), `${t.id} ink`).toBeGreaterThanOrEqual(4.5);
        // Judul & tombol garis memakai warna utama di atas latar.
        expect(contrastRatio(p.primary, p.background), `${t.id}/${p.id} primary di latar`).toBeGreaterThanOrEqual(4.5);
      }
      expect(t.palettes.length, `${t.id} punya pilihan warna`).toBeGreaterThanOrEqual(2);
      expect(t.palettes[0].id).toBe("bawaan");
    }
  });
});

describe("filter tamu (tabel = ekspor)", () => {
  it("jam hadir dibandingkan di zona waktu acara", async () => {
    const { matchesGuestFilters, NO_GUEST_FILTERS } = await import("./guest-filter");
    const g = { categoryId: "c1", rsvpStatus: "attending", checkedInAt: "2026-12-19T03:30:00Z", source: "invited" };
    expect(matchesGuestFilters(g, { ...NO_GUEST_FILTERS, from: "10:00", to: "11:00" }, "Asia/Jakarta")).toBe(true);
    expect(matchesGuestFilters(g, { ...NO_GUEST_FILTERS, from: "10:00", to: "11:00" }, "Asia/Jayapura")).toBe(false);
    expect(matchesGuestFilters(g, { ...NO_GUEST_FILTERS, attendance: "absent" }, "Asia/Jakarta")).toBe(false);
    expect(matchesGuestFilters({ ...g, categoryId: null }, { ...NO_GUEST_FILTERS, category: "none" }, "Asia/Jakarta")).toBe(true);
  });
});

describe("DP saat pesanan dihentikan (keputusan founder 2026-12-03)", () => {
  it("tanpa DP terverifikasi tidak ada yang perlu ditinjau", () => {
    expect(dpResolutionOnStop({ paymentStatus: "unpaid" }, "reject", "vendor")).toBeNull();
    expect(dpResolutionOnStop({ paymentStatus: "unpaid" }, "cancel", "client")).toBeNull();
  });
  it("dibatalkan klien → DP hangus", () => {
    expect(dpResolutionOnStop({ paymentStatus: "dp" }, "cancel", "client")).toBe("forfeited");
  });
  it("ditolak admin / dibatalkan Digivit → perlu ditinjau, tidak otomatis hangus", () => {
    expect(dpResolutionOnStop({ paymentStatus: "dp" }, "reject", "vendor")).toBe("needs_review");
    expect(dpResolutionOnStop({ paymentStatus: "dp" }, "cancel", "vendor")).toBe("needs_review");
  });
  it("tinjauan: kembalikan tanpa alasan boleh, hangus wajib alasan, hanya untuk status perlu ditinjau", () => {
    expect(guardDpReview({ dpResolution: "needs_review" }, "refund", "").ok).toBe(true);
    expect(guardDpReview({ dpResolution: "needs_review" }, "forfeit", "").ok).toBe(false);
    expect(guardDpReview({ dpResolution: "needs_review" }, "forfeit", "Klien memberi data palsu").ok).toBe(true);
    expect(guardDpReview({ dpResolution: "forfeited" }, "refund", "").ok).toBe(false);
    expect(guardDpReview({ dpResolution: null }, "refund", "").ok).toBe(false);
  });
  it("pembatalan wajib menyebut pihak yang membatalkan dan alasannya", () => {
    const o = { status: "processing", paymentStatus: "dp" } as Order;
    expect(guardAdminAction(o, "cancel", "Klien batal menikah").ok).toBe(false);
    expect(guardAdminAction(o, "cancel", "", "client").ok).toBe(false);
    expect(guardAdminAction(o, "cancel", "Klien batal menikah", "client").ok).toBe(true);
  });
});
