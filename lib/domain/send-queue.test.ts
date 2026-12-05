import { describe, expect, it } from "vitest";
import { DEMO_MESSAGE_TEMPLATES, DEFAULT_REMINDER_BODY, NOTICE_OPENINGS, NOTICE_OPENING_ORDER, NO_APP_SENTENCE, earlyNoticeText } from "@/config/whatsapp";
import { normalizePhone } from "./phone";
import {
  DEFAULT_RULES,
  EMPTY_PACE,
  applyConfirmation,
  buildSendLink,
  canTransition,
  checklistComplete,
  dailyQuota,
  dailyWarning,
  duplicatePhoneGroups,
  effectiveRules,
  estimateDays,
  hasErrors,
  joinLinks,
  joinNames,
  queueOrder,
  renderMessage,
  scheduleWarnings,
  sendBlock,
  sessionOverdue,
  validateMessageText,
  validateClauseRecord,
  validateRules,
  waClauseState,
  type MessageVars,
} from "./send-queue";

const HOST = "digivit.id";
const vars: MessageVars = {
  nama_tamu: "Budi Santoso",
  sapaan: "",
  nama_acara: "Pernikahan Anisa & Bima",
  nama_mempelai: "Anisa & Bima",
  nama_penyelenggara: "Keluarga Pratama",
  tanggal: "12 Desember 2026",
  jam: "11.00 WIB",
  lokasi: "Gedung Contoh, Jakarta",
  link_undangan: "https://digivit.id/g/AB3DE5GH7K",
  link_qr: "https://digivit.id/g/AB3DE5GH7K",
  nama_klien: "Keluarga Pratama",
};
const errorsOf = (t: string) => validateMessageText(t, HOST).filter((i) => i.level === "error").map((i) => i.message);

describe("validasi teks undangan", () => {
  it("teks bawaan DEMO lolos validasi dan memuat kalimat tanpa aplikasi (F-WAQ-62)", () => {
    for (const t of [...DEMO_MESSAGE_TEMPLATES.map((x) => x.body), DEFAULT_REMINDER_BODY]) {
      expect(errorsOf(t)).toEqual([]);
      expect(t).toContain(NO_APP_SENTENCE);
    }
  });
  it("wajib {nama_tamu} dan {link_undangan} (F-WAQ-05)", () => {
    expect(errorsOf("Halo semua, datang ya {link_undangan}").join()).toMatch(/nama_tamu/);
    expect(errorsOf("Halo {nama_tamu}, datang ya").join()).toMatch(/link_undangan/);
  });
  it("variabel tidak dikenal ditolak (F-WAQ-03)", () => {
    expect(errorsOf("Halo {nama_tamu} {namatamu} {link_undangan}").join()).toMatch(/\{namatamu\}/);
  });
  it("panjang > 1.500 karakter ditolak (F-WAQ-08)", () => {
    expect(hasErrors(validateMessageText(`{nama_tamu} {link_undangan} ${"a".repeat(1500)}`, HOST))).toBe(true);
  });
  it("link luar dan .apk ditolak; domain Digivit & peta boleh (F-WAQ-63)", () => {
    expect(errorsOf("{nama_tamu} {link_undangan} unduh di https://undangan-ku.xyz/app").join()).toMatch(/undangan-ku\.xyz/);
    expect(errorsOf("{nama_tamu} {link_undangan} bit.ly/abc").join()).toMatch(/bit\.ly/);
    expect(errorsOf("{nama_tamu} {link_undangan} pasang undangan.apk").join()).toMatch(/apk/);
    expect(errorsOf("{nama_tamu} {link_undangan} https://digivit.id/i/anisa peta https://maps.app.goo.gl/xyz atau https://www.google.com/maps/place/Monas")).toEqual([]);
    expect(errorsOf("{nama_tamu} {link_undangan} https://www.google.com/search?q=apa").join()).toMatch(/google\.com/);
  });
  it("varian harus 2 sampai 3 pilihan (F-WAQ-06)", () => {
    expect(errorsOf("[[Halo]] {nama_tamu} {link_undangan}").length).toBe(1);
    expect(errorsOf("[[a|b|c|d]] {nama_tamu} {link_undangan}").length).toBe(1);
    expect(errorsOf("[[Halo|Hai]] {nama_tamu} {link_undangan}")).toEqual([]);
    expect(errorsOf("[[Halo|Hai {nama_tamu} {link_undangan}").length).toBeGreaterThan(0);
  });
});

describe("pembentukan pesan", () => {
  it("variabel terisi; sapaan kosong tidak menyisakan spasi ganda (F-WAQ-07)", () => {
    const out = renderMessage("Yth. {sapaan} {nama_tamu},\nAcara: {nama_acara}\n{link_undangan}", vars, "g1");
    expect(out).toBe("Yth. Budi Santoso,\nAcara: Pernikahan Anisa & Bima\nhttps://digivit.id/g/AB3DE5GH7K");
    expect(renderMessage("Yth. {sapaan} {nama_tamu},", { ...vars, sapaan: "Bapak" }, "g1")).toBe("Yth. Bapak Budi Santoso,");
  });
  it("varian tetap untuk tamu yang sama, berbeda antar tamu", () => {
    const t = "[[Assalamu'alaikum|Selamat pagi|Halo]] {nama_tamu}";
    expect(renderMessage(t, vars, "gst_1")).toBe(renderMessage(t, vars, "gst_1"));
    const seen = new Set(Array.from({ length: 30 }, (_, i) => renderMessage(t, vars, `gst_${i}`).split(" ")[0]));
    expect(seen.size).toBeGreaterThan(1);
  });
  it("pesan gabungan nomor sama (F-WAQ-12)", () => {
    expect(joinNames(["A"])).toBe("A");
    expect(joinNames(["A", "B"])).toBe("A dan B");
    expect(joinNames(["A", "B", "C"])).toBe("A, B, dan C");
    expect(joinLinks([{ name: "A", link: "x" }])).toBe("x");
    expect(joinLinks([{ name: "A", link: "x" }, { name: "B", link: "y" }])).toBe("\nA: x\nB: y");
  });
  it("link kirim: baris baru, emoji, & dienkode UTF-8 (F-WAQ-13)", () => {
    const msg = "Halo Budi & Sari 🙏\nBaris 2: 100% #hadir?";
    const web = buildSendLink("6281234567890", msg, "web");
    expect(web.startsWith("https://web.whatsapp.com/send?phone=6281234567890&text=")).toBe(true);
    expect(new URL(web).searchParams.get("text")).toBe(msg);
    const mob = buildSendLink("6281234567890", msg, "mobile");
    expect(mob.startsWith("https://wa.me/6281234567890?text=")).toBe(true);
    expect(new URL(mob).searchParams.get("text")).toBe(msg);
    expect(mob).toContain("%0A");
    expect(mob).toContain("%F0%9F%99%8F");
  });
  it("nomor dinormalisasi ke 62… sebelum masuk antrian (F-WAQ-11)", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhone("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizePhone("0812-34")).toBeNull();
  });
});

describe("transisi status kirim (5.2)", () => {
  it("hanya jalur yang diizinkan", () => {
    expect(canTransition("pending", "sent", "confirm")).toBe(true);
    expect(canTransition("pending", "failed", "confirm")).toBe(true);
    expect(canTransition("needs_fix", "sent", "confirm")).toBe(false);
    expect(canTransition("sent", "failed", "confirm")).toBe(false);
    expect(canTransition("failed", "pending", "resend")).toBe(true);
    expect(canTransition("sent", "pending", "resend")).toBe(true);
    expect(canTransition("pending", "pending", "resend")).toBe(false);
    expect(canTransition("needs_fix", "pending", "fix_phone")).toBe(true);
    expect(canTransition("sent", "pending", "fix_phone")).toBe(false);
  });
});

describe("aturan batas kirim (bagian 6)", () => {
  const t0 = new Date("2026-12-05T02:00:00Z"); // 09.00 WIB
  const zero = () => 0;
  it("bawaan valid; di luar rentang ditolak", () => {
    expect(validateRules(DEFAULT_RULES)).toEqual({});
    expect(Object.keys(validateRules({ ...DEFAULT_RULES, batchSize: 60, delayMinSec: 3, breakMinSec: 60 }))).toEqual(["batchSize", "delayMinSec", "breakMinSec"]);
  });
  it("akun baru: batas harian 100, batch 30", () => {
    expect(effectiveRules({ ...DEFAULT_RULES, newAccount: true })).toMatchObject({ dailyLimit: 100, batchSize: 30 });
  });
  it("jeda antar pesan: 10 detik + acak 0–10 detik", () => {
    const p = applyConfirmation(EMPTY_PACE, "sent", DEFAULT_RULES, t0, zero);
    expect(Date.parse(p.nextAllowedAt!) - t0.getTime()).toBe(10_000);
    const p2 = applyConfirmation(EMPTY_PACE, "sent", DEFAULT_RULES, t0, () => 0.999);
    expect(Date.parse(p2.nextAllowedAt!) - t0.getTime()).toBeLessThan(20_000);
    expect(sendBlock(p, 1, DEFAULT_RULES, new Date(t0.getTime() + 5_000), false)?.kind).toBe("delay");
    expect(sendBlock(p, 1, DEFAULT_RULES, new Date(t0.getTime() + 10_000), false)).toBeNull();
  });
  it("batch penuh → istirahat ≥ 10 menit, nomor batch naik", () => {
    let p = EMPTY_PACE;
    for (let i = 0; i < 40; i++) p = applyConfirmation(p, "sent", DEFAULT_RULES, new Date(t0.getTime() + i * 20_000), zero);
    expect(p.batchNo).toBe(2);
    expect(p.batchCount).toBe(0);
    const last = t0.getTime() + 39 * 20_000;
    expect(Date.parse(p.breakUntil!) - last).toBe(600_000);
    expect(sendBlock(p, 40, DEFAULT_RULES, new Date(last + 300_000), false)?.kind).toBe("break");
    expect(sendBlock(p, 40, DEFAULT_RULES, new Date(last + 600_000), false)).toBeNull();
  });
  it("Gagal tidak mengisi batch tetapi tetap kena jeda", () => {
    const p = applyConfirmation(EMPTY_PACE, "failed", DEFAULT_RULES, t0, zero);
    expect(p.batchCount).toBe(0);
    expect(p.failStreak).toBe(1);
    expect(p.nextAllowedAt).not.toBeNull();
  });
  it("lima Gagal beruntun → dijeda; Terkirim mereset hitungan", () => {
    let p = EMPTY_PACE;
    for (let i = 0; i < 4; i++) p = applyConfirmation(p, "failed", DEFAULT_RULES, t0, zero);
    expect(p.pausedAt).toBeNull();
    const reset = applyConfirmation(p, "sent", DEFAULT_RULES, t0, zero);
    expect(reset.failStreak).toBe(0);
    p = applyConfirmation(p, "failed", DEFAULT_RULES, t0, zero);
    expect(p.pausedAt).not.toBeNull();
    expect(sendBlock(p, 0, DEFAULT_RULES, new Date(t0.getTime() + 3600_000), false)?.kind).toBe("paused");
  });
  it("batas harian: peringatan 80%, terkunci 100%, bisa dibuka admin", () => {
    expect(dailyWarning(199, DEFAULT_RULES)).toBe(false);
    expect(dailyWarning(200, DEFAULT_RULES)).toBe(true);
    expect(dailyWarning(250, DEFAULT_RULES)).toBe(false);
    expect(sendBlock(EMPTY_PACE, 250, DEFAULT_RULES, t0, false)?.kind).toBe("daily_limit");
    expect(sendBlock(EMPTY_PACE, 250, DEFAULT_RULES, t0, true)).toBeNull();
  });
  it("perkiraan hari untuk acara besar", () => {
    expect(estimateDays(0, DEFAULT_RULES)).toBe(0);
    expect(estimateDays(250, DEFAULT_RULES)).toBe(1);
    expect(estimateDays(600, DEFAULT_RULES)).toBe(3);
  });
});

describe("sesi kirim", () => {
  it("melewati batas: > 4 jam atau lewat tengah malam (F-WAQ-33)", () => {
    const start = "2026-12-05T02:00:00Z"; // 09.00 WIB
    expect(sessionOverdue({ status: "running", startedAt: start }, new Date("2026-12-05T05:00:00Z"), "Asia/Jakarta")).toBe(false);
    expect(sessionOverdue({ status: "running", startedAt: start }, new Date("2026-12-05T06:30:00Z"), "Asia/Jakarta")).toBe(true);
    expect(sessionOverdue({ status: "running", startedAt: "2026-12-05T16:30:00Z" }, new Date("2026-12-05T17:10:00Z"), "Asia/Jakarta")).toBe(true);
    expect(sessionOverdue({ status: "ended", startedAt: start }, new Date("2026-12-06T05:00:00Z"), "Asia/Jakarta")).toBe(false);
  });
  it("daftar periksa logout wajib lengkap (F-WAQ-32)", () => {
    expect(checklistComplete({ loggedOut: true, clientConfirmed: true, profileCleaned: false })).toBe(false);
    expect(checklistComplete({ loggedOut: true, clientConfirmed: true, profileCleaned: true })).toBe(true);
  });
  it("saran jam & jadwal kirim", () => {
    expect(scheduleWarnings(new Date("2026-12-05T14:00:00Z"), "2026-12-15T03:00:00Z", "Asia/Jakarta").join()).toMatch(/08\.00/);
    expect(scheduleWarnings(new Date("2026-12-05T03:00:00Z"), "2026-12-15T03:00:00Z", "Asia/Jakarta")).toEqual([]);
  });
});

describe("urutan & nomor ganda", () => {
  it("kategori prioritas dulu, perlu perbaikan di akhir", () => {
    const rows = [
      { id: "a", status: "needs_fix", categoryIndex: 0, name: "Andi" },
      { id: "b", status: "pending", categoryIndex: 2, name: "Budi" },
      { id: "c", status: "pending", categoryIndex: 0, name: "Citra" },
    ];
    expect(queueOrder(rows).map((r) => r.id)).toEqual(["c", "b", "a"]);
  });
  it("nomor sama ditandai", () => {
    const g = duplicatePhoneGroups([{ id: "1", phone: "62811" }, { id: "2", phone: "62811" }, { id: "3", phone: null }, { id: "4", phone: "62822" }]);
    expect([...g.values()]).toEqual([["1", "2"]]);
  });
});

describe("sisa kuota harian nomor klien", () => {
  it("menghitung sisa dan tamu yang tidak muat hari ini", () => {
    const q = dailyQuota(200, DEFAULT_RULES, false, 120);
    expect(q).toMatchObject({ limit: 250, used: 200, remaining: 50, shortfall: 70, percent: 80 });
  });
  it("tidak pernah negatif; akun baru memakai batas 100", () => {
    expect(dailyQuota(260, DEFAULT_RULES, false, 0).remaining).toBe(0);
    expect(dailyQuota(10, { ...DEFAULT_RULES, newAccount: true }, false, 0).remaining).toBe(90);
  });
  it("batas dibuka admin: sisa tidak dibatasi", () => {
    expect(dailyQuota(300, DEFAULT_RULES, true, 50)).toMatchObject({ remaining: null, shortfall: 0, unlocked: true });
  });
});

describe("persetujuan klausul 7.4", () => {
  const rec = { via: "whatsapp" as const, agreedOn: "2026-12-01", note: "Disetujui lewat chat", recordedBy: "Admin", recordedAt: "2026-12-01T03:00:00Z" };
  it("portal lebih dulu, lalu catatan admin, selain itu belum ada catatan", () => {
    expect(waClauseState({ waClauseAcceptedAt: "2026-12-01T00:00:00Z", waClauseRecord: null }).kind).toBe("portal");
    expect(waClauseState({ waClauseAcceptedAt: null, waClauseRecord: rec }).kind).toBe("recorded");
    expect(waClauseState({ waClauseAcceptedAt: null, waClauseRecord: null }).kind).toBe("none");
  });
  it("validasi cara, tanggal (tidak di masa depan), dan catatan", () => {
    expect(validateClauseRecord({ via: "in_person", agreedOn: "2026-12-05", note: "Tatap muka di kantor" }, "2026-12-05")).toEqual({});
    const e = validateClauseRecord({ via: "email", agreedOn: "2026-12-06", note: "ok" }, "2026-12-05");
    expect(Object.keys(e).sort()).toEqual(["agreedOn", "note", "via"]);
    expect(validateClauseRecord({ via: "other", agreedOn: "", note: "Lewat telepon" }, "2026-12-05").agreedOn).toBeTruthy();
  });
});

describe("pemberitahuan awal", () => {
  it("pembuka netral tidak memuat ungkapan keagamaan; semua versi memuat isi yang sama", () => {
    expect(earlyNoticeText("neutral")).not.toMatch(/Insya Allah|Assalamu/);
    expect(earlyNoticeText("neutral")).toContain(NOTICE_OPENINGS.neutral.text);
    for (const o of NOTICE_OPENING_ORDER) expect(earlyNoticeText(o)).toContain("tanpa file yang perlu diunduh");
  });
});
