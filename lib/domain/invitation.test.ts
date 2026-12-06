import { describe, expect, it } from "vitest";
import { generateInvitationSlug } from "./codes";
import { countdownParts, dateParts, dayLabel, invalidPhotoRefs, isCorporateLayout, normalizeRsvp, RSVP_MESSAGE_MAX, rsvpOpen, timeLabel, validateRsvp } from "./invitation";
import { TEMPLATE_SCHEMAS } from "@/templates/undangan/schemas";
import { buildInvitationView } from "@/templates/undangan/_shared/build";
import { demoBuildInput } from "@/lib/demo/invitation";

describe("RSVP", () => {
  const ev = "2026-12-19T03:00:00.000Z";
  it("terbuka sampai batas waktu, atau sampai acara bila tanpa batas", () => {
    expect(rsvpOpen("2026-12-17T00:00:00.000Z", ev, new Date("2026-12-16T23:59:59Z"))).toBe(true);
    expect(rsvpOpen("2026-12-17T00:00:00.000Z", ev, new Date("2026-12-17T00:00:01Z"))).toBe(false);
    expect(rsvpOpen(null, ev, new Date("2026-12-19T02:59:00Z"))).toBe(true);
    expect(rsvpOpen(null, ev, new Date("2026-12-19T03:01:00Z"))).toBe(false);
  });
  it("pendamping maksimal sesuai kuota tamu, hanya bila hadir", () => {
    expect(validateRsvp({ status: "attending", companions: 2, message: "" }, 2)).toEqual({});
    expect(validateRsvp({ status: "attending", companions: 3, message: "" }, 2).companions).toMatch(/Maksimal 2/);
    expect(validateRsvp({ status: "attending", companions: 1, message: "" }, 0).companions).toMatch(/tanpa pendamping/);
    expect(validateRsvp({ status: "not_attending", companions: 5, message: "" }, 0)).toEqual({});
    expect(validateRsvp({ status: "attending", companions: -1, message: "" }, 2).companions).toBeDefined();
    expect(validateRsvp({ status: "pending" as never, companions: 0, message: "" }, 2).status).toBeDefined();
  });
  it("pesan opsional maksimal 300 karakter (setelah trim)", () => {
    expect(validateRsvp({ status: "attending", companions: 0, message: "a".repeat(RSVP_MESSAGE_MAX) }, 0)).toEqual({});
    expect(validateRsvp({ status: "attending", companions: 0, message: ` ${"a".repeat(RSVP_MESSAGE_MAX)} ` }, 0)).toEqual({});
    expect(validateRsvp({ status: "attending", companions: 0, message: "a".repeat(RSVP_MESSAGE_MAX + 1) }, 0).message).toBeDefined();
  });
  it("tidak hadir menyimpan pendamping 0 dan pesan di-trim", () => {
    expect(normalizeRsvp({ status: "not_attending", companions: 3, message: "  Selamat!  " })).toEqual({ status: "not_attending", companions: 0, message: "Selamat!" });
  });
});

describe("label waktu & hitung mundur", () => {
  it("tanggal & jam mengikuti zona acara", () => {
    const iso = "2026-12-19T17:30:00.000Z"; // 00.30 WIB tgl 20
    expect(dayLabel(iso, "Asia/Jakarta")).toBe("Minggu, 20 Desember 2026");
    expect(timeLabel(iso, "Asia/Jakarta")).toBe("00.30 WIB");
    expect(timeLabel(iso, "Asia/Makassar")).toBe("01.30 WITA");
    expect(timeLabel(iso, "Asia/Jayapura")).toBe("02.30 WIT");
    expect(dateParts(iso, "Asia/Jakarta").numeric).toBe("20.12.2026");
  });
  it("hitung mundur hari/jam/menit/detik, selesai saat acara mulai", () => {
    const t = Date.parse("2026-12-19T03:00:00Z");
    expect(countdownParts("2026-12-19T03:00:00Z", t - (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000)).toEqual({ done: false, days: 2, hours: 3, minutes: 4, seconds: 5 });
    expect(countdownParts("2026-12-19T03:00:00Z", t).done).toBe(true);
  });
});

describe("slug & foto", () => {
  it("slug link umum mudah dibaca + akhiran acak", () => {
    const a = generateInvitationSlug("Pernikahan Anisa & Bima (DEMO)");
    expect(a).toMatch(/^anisa-bima-[a-z0-9]{6}$/);
    expect(generateInvitationSlug("Pernikahan Anisa & Bima (DEMO)")).not.toBe(a);
    expect(generateInvitationSlug("!!!")).toMatch(/^undangan-/);
  });
  it("foto hanya dari unggahan pesanan yang sama", () => {
    const allowed = new Set(["a", "b"]);
    expect(invalidPhotoRefs({ coverPhotoId: "a", galleryPhotoIds: ["b"], logoPhotoId: null }, allowed)).toEqual([]);
    expect(invalidPhotoRefs({ coverPhotoId: "x", galleryPhotoIds: ["b", "y"], logoPhotoId: "z" }, allowed)).toEqual(["x", "z", "y"]);
  });
});

describe("template", () => {
  it("corporate memakai agenda; wedding non-corporate memakai jadwal mempelai", () => {
    expect(isCorporateLayout("formal-corporate", "wedding")).toBe(true);
    expect(isCorporateLayout("elegant-classic", "wedding")).toBe(false);
    expect(isCorporateLayout("elegant-classic", "formal")).toBe(true);
  });
  it("skema Formal Corporate menolak bagian mempelai", () => {
    const base = demoBuildInput("elegant-classic").content;
    expect(TEMPLATE_SCHEMAS["elegant-classic"].schema.safeParse(base).success).toBe(true);
    expect(TEMPLATE_SCHEMAS["formal-corporate"].schema.safeParse(base).success).toBe(false);
    expect(TEMPLATE_SCHEMAS["formal-corporate"].schema.safeParse({ ...base, couple: [] }).success).toBe(true);
  });
  it("link umum tanpa nama tamu, RSVP, dan QR; palet tidak dikenal kembali ke bawaan", () => {
    const input = demoBuildInput("floral-rustic");
    const general = buildInvitationView({ ...input, mode: "general", guest: null, qr: null, content: { ...input.content, paletteId: "tidak-ada" } });
    expect(general.guest).toBeNull();
    expect(general.rsvp).toBeNull();
    expect(general.qr).toBeNull();
    expect(general.palette.id).toBe("bawaan");
  });
  it("RSVP di link pribadi tertutup setelah batas waktu", () => {
    const input = demoBuildInput("elegant-classic");
    const late = buildInvitationView({ ...input, mode: "live", rsvpDeadline: "2020-01-01T00:00:00Z", guest: { name: "Tamu", code: "abcdefghjk", maxCompanions: 1 } });
    expect(late.rsvp?.open).toBe(false);
  });
});
