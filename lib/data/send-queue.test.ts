import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));
import { db, resetDb } from "./mock-db";
import { addGuest, updateGuest } from "./mutations";
import * as sq from "./send-queue";
import { clientSendStatus, getClientSelfSend } from "./send-queue-repo";

const ADMIN = "Admin Uji";
const TAB = "tab1";

beforeEach(() => resetDb());

const order = (key: string) => db().orders.find((o) => o.id === `order_${key}`)!;
const eventOf = (key: string) => order(key).eventId!;
const rows = (eventId: string) => sq.recipientsOf(sq.queueOf(eventId)!.id);
const pendingRow = (eventId: string) => rows(eventId).find((r) => r.status === "pending" && r.assignedTo === "team")!;
/** Lewati jeda antar pesan (ritme diuji terpisah di lib/domain/send-queue.test.ts). */
function skipDelay(eventId: string) {
  const s = sq.runningSession(eventId);
  if (s) s.pace = { ...s.pace, nextAllowedAt: null, breakUntil: null };
  const q = sq.queueOf(eventId)!;
  q.clientPace = { ...q.clientPace, nextAllowedAt: null, breakUntil: null };
}
function readyQueue() {
  const ev = eventOf("o7");
  expect(sq.createOrExtendQueue(ev, { mode: "all" }, {}, ADMIN).ok).toBe(true);
  expect(sq.startSession(ev, "Laptop Uji", ADMIN).ok).toBe(true);
  return ev;
}
function sendOne(ev: string, outcome: "sent" | "failed" = "sent") {
  skipDelay(ev);
  const r = pendingRow(ev);
  const c = sq.claimForTeam(ev, r.id, ADMIN, TAB, "web");
  if (!c.ok) throw new Error(c.reason);
  const res = sq.confirmForTeam(ev, r.id, outcome, outcome === "failed" ? "not_on_whatsapp" : null, "", ADMIN, TAB);
  if (!res.ok) throw new Error(res.reason);
  return r;
}

describe("membuat antrian (F-WAQ-10/11)", () => {
  it("hanya untuk pesanan Siap disebar/Disebar dengan teks disetujui", () => {
    expect(sq.createOrExtendQueue(eventOf("o5"), { mode: "all" }, {}, ADMIN).ok).toBe(false); // Diproses
    const o7 = order("o7");
    o7.wa = { ...o7.wa, status: "submitted" };
    expect(sq.createOrExtendQueue(eventOf("o7"), { mode: "all" }, {}, ADMIN).ok).toBe(false);
    o7.wa = { ...o7.wa, status: "approved" };
    expect(sq.createOrExtendQueue(eventOf("o7"), { mode: "all" }, {}, ADMIN).ok).toBe(true);
  });
  it("tamu tanpa nomor valid masuk Perlu perbaikan; per kategori; tidak ganda", () => {
    const ev = eventOf("o7");
    const cat = db().categories.find((c) => c.eventId === ev)!;
    const r1 = sq.createOrExtendQueue(ev, { mode: "categories", categoryIds: [cat.id] }, { [cat.id]: "Bapak/Ibu" }, ADMIN);
    expect(r1.ok).toBe(true);
    const n1 = rows(ev).length;
    expect(rows(ev).every((r) => db().guests.find((g) => g.id === r.guestId)!.categoryId === cat.id)).toBe(true);
    sq.createOrExtendQueue(ev, { mode: "all" }, {}, ADMIN);
    const all = db().guests.filter((g) => g.eventId === ev && g.source === "invited");
    expect(rows(ev).length).toBe(all.length);
    expect(rows(ev).length).toBeGreaterThan(n1);
    for (const r of rows(ev)) {
      const g = db().guests.find((x) => x.id === r.guestId)!;
      expect(r.status).toBe(g.phone ? "pending" : "needs_fix");
    }
    expect(sq.createOrExtendQueue(ev, { mode: "all" }, {}, ADMIN).ok).toBe(false);
  });
  it("tamu susulan otomatis masuk sebagai Belum (F-WAQ-20)", () => {
    const ev = readyQueue();
    const before = rows(ev).length;
    expect(addGuest(ev, { name: "Tamu Susulan", institution: null, phone: "6281299990000", email: null, categoryId: null, maxCompanions: 0, notes: null }, ADMIN).ok).toBe(true);
    expect(rows(ev).length).toBe(before + 1);
    expect(rows(ev).at(-1)!.status).toBe("pending");
  });
});

describe("kirim oleh tim", () => {
  it("Kirim hanya saat sesi berjalan; link berisi teks personal (F-WAQ-31/13)", () => {
    const ev = eventOf("o7");
    sq.createOrExtendQueue(ev, { mode: "all" }, {}, ADMIN);
    const r = pendingRow(ev);
    expect(sq.claimForTeam(ev, r.id, ADMIN, TAB, "web").ok).toBe(false);
    sq.startSession(ev, "Laptop Uji", ADMIN);
    const c = sq.claimForTeam(ev, r.id, ADMIN, TAB, "web");
    expect(c.ok).toBe(true);
    const g = db().guests.find((x) => x.id === r.guestId)!;
    if (c.ok) {
      expect(c.data!.link.startsWith(`https://web.whatsapp.com/send?phone=${g.phone}&text=`)).toBe(true);
      expect(c.data!.text).toContain(g.name);
      expect(c.data!.text).toContain(`/g/${g.code}`);
    }
    expect(r.status).toBe("pending"); // status tidak berubah tanpa konfirmasi (F-WAQ-15)
  });
  it("konfirmasi butuh Kirim lebih dulu; Gagal wajib alasan (F-WAQ-15/16)", () => {
    const ev = readyQueue();
    const r = pendingRow(ev);
    expect(sq.confirmForTeam(ev, r.id, "sent", null, "", ADMIN, TAB).ok).toBe(false);
    sq.claimForTeam(ev, r.id, ADMIN, TAB, "web");
    expect(sq.confirmForTeam(ev, r.id, "failed", null, "", ADMIN, TAB).ok).toBe(false);
    expect(sq.confirmForTeam(ev, r.id, "failed", "other", "", ADMIN, TAB).ok).toBe(false);
    expect(sq.confirmForTeam(ev, r.id, "failed", "wrong_number", "", ADMIN, TAB).ok).toBe(true);
    expect(r.status).toBe("failed");
    expect(r.failReason).toBe("wrong_number");
    expect(r.sender).toBe("team");
  });
  it("dua operator tidak bisa memproses tamu yang sama (F-WAQ-26)", () => {
    const ev = readyQueue();
    const r = pendingRow(ev);
    expect(sq.claimForTeam(ev, r.id, ADMIN, "tabA", "web").ok).toBe(true);
    const other = sq.claimForTeam(ev, r.id, "Operator Lain", "tabB", "web");
    expect(other.ok).toBe(false);
    expect(sq.confirmForTeam(ev, r.id, "sent", null, "", "Operator Lain", "tabB").ok).toBe(false);
  });
  it("jeda antar pesan ditegakkan server", () => {
    const ev = readyQueue();
    sendOne(ev);
    const next = pendingRow(ev);
    const c = sq.claimForTeam(ev, next.id, ADMIN, TAB, "web");
    expect(c.ok).toBe(false);
    if (!c.ok) expect(c.reason).toMatch(/jeda/);
  });
  it("lima Gagal beruntun menjeda sesi; dilanjutkan admin dengan catatan", () => {
    const ev = readyQueue();
    for (let i = 0; i < 5; i++) sendOne(ev, "failed");
    const s = sq.runningSession(ev)!;
    expect(s.pace.pausedAt).not.toBeNull();
    skipDelay(ev);
    expect(sq.claimForTeam(ev, pendingRow(ev).id, ADMIN, TAB, "web").ok).toBe(false);
    expect(sq.resumeSession(ev, "", ADMIN).ok).toBe(false);
    expect(sq.resumeSession(ev, "Nomor klien normal, daftar dicek.", ADMIN).ok).toBe(true);
    expect(sq.claimForTeam(ev, pendingRow(ev).id, ADMIN, TAB, "web").ok).toBe(true);
  });
  it("batas harian terkunci; dibuka admin dengan alasan & tercatat audit", () => {
    const ev = readyQueue();
    const q = sq.queueOf(ev)!;
    q.rules = { ...q.rules, dailyLimit: 20, batchSize: 30 };
    for (let i = 0; i < 20; i++) sendOne(ev);
    skipDelay(ev);
    const c = sq.claimForTeam(ev, pendingRow(ev).id, ADMIN, TAB, "web");
    expect(c.ok).toBe(false);
    expect(sq.unlockDailyLimit(ev, "", ADMIN).ok).toBe(false);
    expect(sq.unlockDailyLimit(ev, "Klien minta selesai hari ini", ADMIN).ok).toBe(true);
    expect(db().audit.some((a) => a.action === "send_daily_limit_unlocked")).toBe(true);
    expect(sq.claimForTeam(ev, pendingRow(ev).id, ADMIN, TAB, "web").ok).toBe(true);
  });
  it("sesi tidak bisa ditutup tanpa daftar periksa logout (F-WAQ-32); satu perangkat satu klien", () => {
    const ev = readyQueue();
    expect(sq.endSession(ev, { loggedOut: true, clientConfirmed: false, profileCleaned: true }, ADMIN).ok).toBe(false);
    // perangkat yang sama tidak bisa dipakai acara lain selama tertaut
    const ev8 = eventOf("o8");
    expect(sq.startSession(ev8, "laptop uji", ADMIN).ok).toBe(false);
    expect(sq.endSession(ev, { loggedOut: true, clientConfirmed: true, profileCleaned: true }, ADMIN).ok).toBe(true);
    expect(db().sendSessions.find((s) => s.eventId === ev && s.status === "ended")!.logoutChecklist).not.toBeNull();
    expect(sq.startSession(ev8, "laptop uji", ADMIN).ok).toBe(true);
  });
});

describe("kirim ulang, koreksi, gabung", () => {
  it("kirim ulang → Belum, percobaan naik, jenis pengingat (F-WAQ-19)", () => {
    const ev = readyQueue();
    const r = sendOne(ev);
    expect(sq.resendRecipients(ev, [r.id], "reminder", ADMIN).ok).toBe(true);
    expect(r.status).toBe("pending");
    expect(r.attempt).toBe(2);
    expect(r.kind).toBe("reminder");
    skipDelay(ev);
    const c = sq.claimForTeam(ev, r.id, ADMIN, TAB, "web");
    expect(c.ok && c.data!.text).toMatch(/mengingatkan/);
  });
  it("koreksi nomor Perlu perbaikan → Belum, tercatat audit (F-WAQ-21)", () => {
    const ev = readyQueue();
    const r = rows(ev).find((x) => x.status === "needs_fix")!;
    expect(sq.correctPhone(ev, r.id, "0812-0", ADMIN).ok).toBe(false);
    expect(sq.correctPhone(ev, r.id, "0812-7777-6666", ADMIN).ok).toBe(true);
    expect(r.status).toBe("pending");
    expect(db().guests.find((g) => g.id === r.guestId)!.phone).toBe("6281277776666");
    expect(db().audit.some((a) => a.action === "guest_phone_changed")).toBe(true);
  });
  it("ubah nomor tamu di daftar tamu menjadi kosong → Perlu perbaikan", () => {
    const ev = readyQueue();
    const r = pendingRow(ev);
    const g = db().guests.find((x) => x.id === r.guestId)!;
    updateGuest(g.id, { name: g.name, institution: g.institution, phone: null, email: "x@contoh.id", categoryId: g.categoryId, maxCompanions: g.maxCompanions, notes: null }, ADMIN);
    expect(r.status).toBe("needs_fix");
  });
  it("nomor sama bisa digabung jadi satu pesan berisi beberapa link (F-WAQ-12)", () => {
    const ev = readyQueue();
    const [a, b] = rows(ev).filter((r) => r.status === "pending");
    const ga = db().guests.find((g) => g.id === a.guestId)!;
    const gb = db().guests.find((g) => g.id === b.guestId)!;
    gb.phone = ga.phone;
    expect(sq.mergeRecipients(ev, [a.id, b.id], ADMIN).ok).toBe(true);
    expect(rows(ev).some((r) => r.id === b.id)).toBe(false);
    skipDelay(ev);
    const c = sq.claimForTeam(ev, a.id, ADMIN, TAB, "web");
    expect(c.ok).toBe(true);
    if (c.ok) {
      expect(c.data!.text).toContain(`${ga.name} dan ${gb.name}`);
      expect(c.data!.text).toContain(`/g/${ga.code}`);
      expect(c.data!.text).toContain(`/g/${gb.code}`);
    }
    expect(sq.splitRecipient(ev, a.id, ADMIN).ok).toBe(true);
    expect(rows(ev).filter((r) => r.guestId === gb.id)).toHaveLength(1);
  });
  it("teks yang dikunci bisa diubah admin dengan alasan; tercatat di riwayat (F-WAQ-04)", () => {
    const ev = readyQueue();
    expect(sq.editLockedText(ev, "invitation", "Halo {nama_tamu} {link_undangan}", "", ADMIN).ok).toBe(false);
    expect(sq.editLockedText(ev, "invitation", "Halo {nama_tamu}", "Perbaikan ejaan", ADMIN).ok).toBe(false);
    expect(sq.editLockedText(ev, "invitation", "Halo {nama_tamu}, undangan: {link_undangan}", "Perbaikan ejaan", ADMIN).ok).toBe(true);
    expect(sq.queueOf(ev)!.textHistory).toHaveLength(1);
  });
  it("Disebar hanya bila tidak ada lagi tamu Belum (F-WAQ-25)", () => {
    const ev = readyQueue();
    expect(sq.markDistributed(ev, ADMIN).ok).toBe(false);
    for (const r of rows(ev).filter((x) => x.status === "pending")) Object.assign(r, { status: "sent" });
    expect(sq.markDistributed(ev, ADMIN).ok).toBe(true);
    expect(order("o7").status).toBe("sent");
  });
});

describe("klien", () => {
  it("teks: klien memilih & mengirim; teks tanpa {link_undangan} ditolak; admin mengunci", () => {
    const o = order("o5"); // Diproses, acara sudah ada
    expect(sq.clientSaveWaText(o.clientId, o.id, { templateId: "wat_formal", text: "Halo {nama_tamu}", submit: true }).ok).toBe(false);
    expect(sq.clientSaveWaText(o.clientId, o.id, { templateId: "wat_formal", text: "Halo {nama_tamu}", submit: false }).ok).toBe(true);
    expect(sq.clientSaveWaText("client_1", o.id, { templateId: null, text: "Halo {nama_tamu} {link_undangan}", submit: true }).ok).toBe(o.clientId === "client_1");
    expect(sq.clientSaveWaText(o.clientId, o.id, { templateId: null, text: "Halo {nama_tamu} {link_undangan}", submit: true }).ok).toBe(true);
    expect(o.wa.status).toBe("submitted");
    expect(sq.reviewWaText(o.id, "request_changes", "", null, ADMIN).ok).toBe(false);
    expect(sq.reviewWaText(o.id, "approve", "", null, ADMIN).ok).toBe(true);
    expect(o.wa.status).toBe("approved");
    expect(sq.clientSaveWaText(o.clientId, o.id, { templateId: null, text: "Halo {nama_tamu} {link_undangan}", submit: true }).ok).toBe(false);
  });
  it("kirim sendiri: hanya tamu bagian klien; tidak ada di dua daftar (F-WAQ-40..44)", () => {
    const ev = readyQueue();
    const o = order("o7");
    const [a, b] = rows(ev).filter((r) => r.status === "pending");
    expect(sq.claimForClient(o.clientId, o.id, a.id, "ktab").ok).toBe(false); // belum aktif
    expect(sq.assignRecipients(ev, [a.id], "client", ADMIN).ok).toBe(true);
    expect(sq.claimForTeam(ev, a.id, ADMIN, TAB, "web").ok).toBe(false); // bagian klien
    expect(sq.claimForClient(o.clientId, o.id, b.id, "ktab").ok).toBe(false); // bagian tim
    expect(sq.claimForClient("client_1", o.id, a.id, "ktab").ok).toBe(false); // bukan pemilik
    const c = sq.claimForClient(o.clientId, o.id, a.id, "ktab");
    expect(c.ok && c.data!.link.startsWith("https://wa.me/")).toBe(true);
    expect(sq.confirmForClient(o.clientId, o.id, a.id, "sent", null, "", "ktab").ok).toBe(true);
    expect(a.sender).toBe("client");
    expect(sq.assignRecipients(ev, [a.id], "team", ADMIN).ok).toBe(false); // yang terkirim tidak dipindah
  });
  it("kirim sendiri: halaman klien hanya berisi baris bagiannya", async () => {
    const ev = readyQueue();
    const o = order("o7");
    const [a] = rows(ev).filter((r) => r.status === "pending");
    sq.assignRecipients(ev, [a.id], "client", ADMIN);
    const view = await getClientSelfSend(o.clientId, o.id);
    expect(view?.active).toBe(true);
    if (view?.active) expect(view.rows.map((r) => r.id)).toEqual([a.id]);
  });
  it("koreksi nomor oleh klien hanya bila diminta admin", () => {
    const ev = readyQueue();
    const o = order("o7");
    const r = rows(ev).find((x) => x.status === "needs_fix")!;
    expect(sq.clientCorrectPhone(o.clientId, o.id, r.id, "0812-5555-4444").ok).toBe(false);
    sq.requestCorrection(ev, [r.id], ADMIN);
    expect(clientSendStatus(o)!.hasQueue && (clientSendStatus(o) as { corrections: unknown[] }).corrections.length).toBeGreaterThan(0);
    expect(sq.clientCorrectPhone("client_1", o.id, r.id, "0812-5555-4444").ok).toBe(o.clientId === "client_1");
    expect(sq.clientCorrectPhone(o.clientId, o.id, r.id, "0812-5555-4444").ok).toBe(true);
    expect(r.status).toBe("pending");
  });
});

describe("klausul 7.4 & pemberitahuan awal (keputusan founder 2026-12-05)", () => {
  it("pesanan lama tanpa persetujuan: belum ada catatan, tidak diisi mundur; admin mencatat sekali", () => {
    const o = order("o3"); // dibuat admin, tanpa persetujuan portal
    expect(o.waClauseAcceptedAt).toBeNull();
    expect(o.waClauseRecord).toBeNull();
    const bad = sq.recordWaClause(o.id, { via: "whatsapp", agreedOn: "2999-01-01", note: "x" }, ADMIN);
    expect(bad.ok).toBe(false);
    expect(o.waClauseRecord).toBeNull();
    expect(sq.recordWaClause(o.id, { via: "in_person", agreedOn: "2026-01-02", note: "Disetujui saat rapat persiapan" }, ADMIN).ok).toBe(true);
    expect(o.waClauseRecord).toMatchObject({ via: "in_person", agreedOn: "2026-01-02", recordedBy: ADMIN });
    expect(db().audit.some((a) => a.action === "wa_clause_recorded" && a.orderId === o.id)).toBe(true);
    expect(sq.recordWaClause(o.id, { via: "other", agreedOn: "2026-01-03", note: "Catatan kedua" }, ADMIN).ok).toBe(false);
  });
  it("pesanan yang sudah setuju lewat portal tidak bisa dicatat ulang", () => {
    expect(sq.recordWaClause(order("o7").id, { via: "whatsapp", agreedOn: "2026-01-02", note: "Lewat chat klien" }, ADMIN).ok).toBe(false);
  });
  it("pembuka pemberitahuan awal bawaan netral; admin bisa mengganti per acara", () => {
    const ev = db().events.find((e) => e.id === eventOf("o7"))!;
    expect(ev.noticeOpening).toBe("neutral");
    expect(sq.setNoticeOpening(ev.id, "islami", ADMIN).ok).toBe(true);
    expect(ev.noticeOpening).toBe("islami");
  });
});
