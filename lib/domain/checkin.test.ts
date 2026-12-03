import { describe, expect, it } from "vitest";
import { checkinTime, evaluateScan, parseScannedCode, resolveIncomingCheckin, selfWalkinOpen, usherAccessState } from "./checkin";
import { RateLimiter } from "./rate-limit";
import { photoBytes, walkinSchema } from "./walkin";

const CODE = "9zug52vmbzce";

describe("isi QR", () => {
  it("menerima kode saja atau link pribadi tamu", () => {
    expect(parseScannedCode(CODE)).toBe(CODE);
    expect(parseScannedCode(`https://digivit.id/g/${CODE}`)).toBe(CODE);
    expect(parseScannedCode(`http://localhost:3000/g/${CODE}?utm=wa`)).toBe(CODE);
    expect(parseScannedCode(` ${CODE.toUpperCase()} `)).toBe(CODE);
  });
  it("menolak isi yang bukan kode acak sah", () => {
    expect(parseScannedCode("")).toBeNull();
    expect(parseScannedCode("Budi Santoso 0812")).toBeNull();
    expect(parseScannedCode("abc0O1lIxyz")).toBeNull(); // karakter ambigu
    expect(parseScannedCode("short")).toBeNull();
    expect(parseScannedCode("https://evil.example/x/" + CODE)).toBeNull();
  });
});

describe("hasil scan hijau/kuning/merah", () => {
  it("kode tak dikenal atau milik acara lain → merah", () => {
    expect(evaluateScan(null, "e1", null)).toBe("unknown");
    expect(evaluateScan({ eventId: "e2" }, "e1", null)).toBe("unknown");
  });
  it("belum check-in → hijau; sudah → kuning", () => {
    expect(evaluateScan({ eventId: "e1" }, "e1", null)).toBe("valid");
    expect(evaluateScan({ eventId: "e1" }, "e1", { checkedInAt: "2026-12-03T12:00:00Z" })).toBe("duplicate");
  });
});

describe("konflik check-in (PRD 9.4)", () => {
  const existing = { checkedInAt: "2026-12-03T12:05:00Z" };
  it("check-in pertama diterima", () => {
    expect(resolveIncomingCheckin(null, { checkedInAt: "2026-12-03T12:00:00Z", wasOffline: false })).toBe("accept");
  });
  it("scan kedua tidak mengubah jam pertama", () => {
    expect(resolveIncomingCheckin(existing, { checkedInAt: "2026-12-03T12:10:00Z", wasOffline: false })).toBe("duplicate");
    expect(resolveIncomingCheckin(existing, { checkedInAt: "2026-12-03T12:10:00Z", wasOffline: true })).toBe("duplicate");
  });
  it("dua perangkat offline: jam paling awal yang sah", () => {
    expect(resolveIncomingCheckin(existing, { checkedInAt: "2026-12-03T12:01:00Z", wasOffline: true })).toBe("replace");
  });
  it("jam online selalu dari server; jam offline dari perangkat kecuali jelas maju", () => {
    const now = new Date("2026-12-03T12:00:00Z");
    expect(checkinTime({ checkedInAt: "2026-12-03T10:00:00Z", wasOffline: false }, now)).toBe(now.toISOString());
    expect(checkinTime({ checkedInAt: "2026-12-03T11:30:00Z", wasOffline: true }, now)).toBe("2026-12-03T11:30:00.000Z");
    expect(checkinTime({ checkedInAt: "2026-12-03T13:00:00Z", wasOffline: true }, now)).toBe(now.toISOString());
    expect(checkinTime({ checkedInAt: "bukan-jam", wasOffline: true }, now)).toBe(now.toISOString());
  });
});

describe("akses usher H-1 s.d. H+1", () => {
  const u = { revokedAt: null, validFrom: "2026-12-02T17:00:00Z", validUntil: "2026-12-04T16:59:59Z" };
  const ev = { status: "active" as const };
  it("berlaku di dalam jendela waktu", () => {
    expect(usherAccessState(u, ev, new Date("2026-12-03T12:00:00Z"))).toBe("active");
    expect(usherAccessState(u, ev, new Date("2026-12-02T10:00:00Z"))).toBe("not_yet");
    expect(usherAccessState(u, ev, new Date("2026-12-05T00:00:00Z"))).toBe("expired");
  });
  it("dicabut atau acara diarsipkan → ditolak", () => {
    expect(usherAccessState({ ...u, revokedAt: "2026-12-03T00:00:00Z" }, ev, new Date("2026-12-03T12:00:00Z"))).toBe("revoked");
    expect(usherAccessState(u, { status: "archived" }, new Date("2026-12-03T12:00:00Z"))).toBe("event_closed");
  });
});

describe("form walk-in", () => {
  const base = { name: "Rina Tamu", consent: true as const };
  it("wajib nama, persetujuan, dan salah satu kontak", () => {
    expect(walkinSchema({ photoRequired: false }).safeParse({ ...base, phone: "0812 3456 7890" }).success).toBe(true);
    expect(walkinSchema({ photoRequired: false }).safeParse({ ...base, email: "rina@contoh.id" }).success).toBe(true);
    expect(walkinSchema({ photoRequired: false }).safeParse(base).success).toBe(false);
    expect(walkinSchema({ photoRequired: false }).safeParse({ name: "Rina", phone: "081234567890", consent: false }).success).toBe(false);
    expect(walkinSchema({ photoRequired: false }).safeParse({ ...base, phone: "0812-34" }).success).toBe(false);
  });
  it("foto wajib bila diatur acara; foto rusak atau terlalu besar ditolak", () => {
    const ok = { ...base, phone: "081234567890" };
    expect(walkinSchema({ photoRequired: true }).safeParse(ok).success).toBe(false);
    expect(walkinSchema({ photoRequired: true }).safeParse({ ...ok, photo: "data:image/jpeg;base64,/9j/4AAQ" }).success).toBe(true);
    expect(walkinSchema({ photoRequired: false }).safeParse({ ...ok, photo: "javascript:alert(1)" }).success).toBe(false);
    const big = "data:image/jpeg;base64," + "A".repeat(900_000);
    expect(photoBytes(big)).toBeGreaterThan(600 * 1024);
    expect(walkinSchema({ photoRequired: false }).safeParse({ ...ok, photo: big }).success).toBe(false);
  });
  it("form mandiri hanya terbuka bila diaktifkan dan acara aktif", () => {
    expect(selfWalkinOpen({ status: "active", settings: { selfWalkinEnabled: true, walkinPhotoRequired: false, defaultCompanions: 0 } })).toBe(true);
    expect(selfWalkinOpen({ status: "active", settings: { selfWalkinEnabled: false, walkinPhotoRequired: false, defaultCompanions: 0 } })).toBe(false);
    expect(selfWalkinOpen({ status: "finished", settings: { selfWalkinEnabled: true, walkinPhotoRequired: false, defaultCompanions: 0 } })).toBe(false);
  });
});

describe("pembatas laju", () => {
  it("menolak setelah batas lalu pulih setelah jendela lewat", () => {
    const rl = new RateLimiter(3, 60_000);
    expect([rl.take("a", 0), rl.take("a", 1), rl.take("a", 2), rl.take("a", 3)]).toEqual([true, true, true, false]);
    expect(rl.take("b", 3)).toBe(true);
    expect(rl.retryAfter("a", 30_000)).toBe(30);
    expect(rl.remaining("a", 30_000)).toBe(0);
    expect(rl.remaining("b", 30_000)).toBe(2);
    expect(rl.take("a", 60_001)).toBe(true);
  });
});
