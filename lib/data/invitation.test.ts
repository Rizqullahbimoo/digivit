import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("server-only", () => ({}));
import { db, resetDb } from "./mock-db";
import { recordInvitationOpen, submitRsvp } from "./invitation";
import { getGuestInvitation, getInvitationPhoto, getPublicInvitation, invitationOgInfo } from "./invitation-repo";
import { applyOrderAction, saveInvitation, setInvitationPublished } from "./mutations";

beforeEach(() => resetDb());

/** Tamu undangan di acara yang undangannya sudah terbit. */
function publishedGuest() {
  const d = db();
  const inv = d.invitations.find((i) => i.status === "published")!;
  const guest = d.guests.find((g) => g.eventId === inv.eventId && g.source === "invited")!;
  return { d, inv, guest };
}

describe("RSVP tamu (data DEMO)", () => {
  it("menyimpan lalu memperbarui RSVP + pesan privat", () => {
    const { d, inv, guest } = publishedGuest();
    inv.rsvpDeadline = null;
    d.events.find((e) => e.id === inv.eventId)!.startsAt = new Date(Date.now() + 86400_000).toISOString();
    guest.maxCompanions = 1;
    expect(submitRsvp(guest.code, { status: "attending", companions: 1, message: "  Selamat ya!  " })).toEqual({ ok: true });
    expect(d.rsvps.find((r) => r.guestId === guest.id)).toMatchObject({ status: "attending", companions: 1, message: "Selamat ya!" });
    expect(submitRsvp(guest.code, { status: "not_attending", companions: 1, message: "" })).toEqual({ ok: true });
    const rows = d.rsvps.filter((r) => r.guestId === guest.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "not_attending", companions: 0, message: null });
  });
  it("menolak pendamping melebihi kuota, kode salah, undangan draf, dan setelah batas waktu", () => {
    const { d, inv, guest } = publishedGuest();
    inv.rsvpDeadline = null;
    d.events.find((e) => e.id === inv.eventId)!.startsAt = new Date(Date.now() + 86400_000).toISOString();
    guest.maxCompanions = 0;
    const over = submitRsvp(guest.code, { status: "attending", companions: 1, message: "" });
    expect(over.ok).toBe(false);
    expect(submitRsvp("zzzzzzzzzzzz", { status: "attending", companions: 0, message: "" }).ok).toBe(false);
    inv.rsvpDeadline = new Date(Date.now() - 1000).toISOString();
    expect(submitRsvp(guest.code, { status: "attending", companions: 0, message: "" })).toMatchObject({ ok: false, reason: expect.stringMatching(/Batas waktu/) });
    inv.rsvpDeadline = null;
    inv.status = "draft";
    expect(submitRsvp(guest.code, { status: "attending", companions: 0, message: "" }).ok).toBe(false);
  });
});

describe("pencatatan membuka undangan", () => {
  it("pertama kali membuat baris, berikutnya menambah hitungan", () => {
    const { d, guest } = publishedGuest();
    d.invitationOpens = d.invitationOpens.filter((o) => o.guestId !== guest.id);
    expect(recordInvitationOpen(guest.code)).toBe(true);
    expect(recordInvitationOpen(guest.code)).toBe(true);
    expect(d.invitationOpens.find((o) => o.guestId === guest.id)?.openCount).toBe(2);
    expect(recordInvitationOpen("bukan-kode")).toBe(false);
  });
});

describe("halaman tamu & link umum", () => {
  it("/g undangan lengkap saat terbit, halaman QR sederhana saat draf; QR tanpa nama", async () => {
    const { inv, guest } = publishedGuest();
    const live = await getGuestInvitation(guest.code);
    expect(live?.kind).toBe("invitation");
    if (live?.kind === "invitation") {
      expect(live.view.guest?.name).toBe(guest.name);
      expect(live.view.qr?.svg).toContain("<svg");
      expect(live.view.qr?.svg).not.toContain(guest.name);
    }
    inv.status = "draft";
    expect((await getGuestInvitation(guest.code))?.kind).toBe("basic");
    expect(await getGuestInvitation("zzzzzzzzzzzz")).toBeNull();
  });
  it("/i hanya untuk undangan terbit dan tanpa data tamu; OG tanpa nama tamu", async () => {
    const { inv, guest } = publishedGuest();
    const pub = await getPublicInvitation(inv.slug);
    expect(pub?.view.guest).toBeNull();
    expect(pub?.view.qr).toBeNull();
    expect(JSON.stringify(invitationOgInfo(inv.slug))).not.toContain(guest.name);
    inv.status = "draft";
    expect(await getPublicInvitation(inv.slug)).toBeNull();
  });
  it("foto publik hanya yang dipakai undangan terbit dan milik pesanannya", () => {
    const { d, inv } = publishedGuest();
    const used = inv.content.coverPhotoId ?? inv.content.galleryPhotoIds[0];
    expect(used).toBeTruthy();
    expect(getInvitationPhoto(inv.slug, used!)).not.toBeNull();
    const foreign = d.orderPhotos.find((p) => ![inv.content.coverPhotoId, ...inv.content.galleryPhotoIds, inv.content.logoPhotoId].includes(p.id));
    if (foreign) expect(getInvitationPhoto(inv.slug, foreign.id)).toBeNull();
    inv.status = "draft";
    expect(getInvitationPhoto(inv.slug, used!)).toBeNull();
  });
});

describe("isi undangan (admin)", () => {
  it("menolak foto dari pesanan lain", () => {
    const { d, inv } = publishedGuest();
    const ev = d.events.find((e) => e.id === inv.eventId)!;
    const other = d.orderPhotos.find((p) => p.orderId !== ev.orderId)!;
    const res = saveInvitation(inv.eventId, inv.templateId, { ...inv.content, galleryPhotoIds: [other.id] }, inv.rsvpDeadline, "Admin Uji");
    expect(res.ok).toBe(false);
  });
  it("persetujuan pesanan membuat acara + undangan draf terisi otomatis dari pesanan (F-INV-07)", () => {
    const d = db();
    const order = d.orders.find((o) => !o.eventId && applyOrderAction(o.id, "approve", "", "Admin Uji").ok);
    expect(order).toBeTruthy();
    const inv = d.invitations.find((i) => i.eventId === order!.eventId)!;
    expect(inv.status).toBe("draft");
    expect(inv.slug).toMatch(/-[a-z0-9]{6}$/);
    expect(inv.templateId).toBe(order!.requestedTemplateId ?? inv.templateId);
    expect(inv.content.sessions.length).toBeGreaterThan(0);
    const photos = d.orderPhotos.filter((p) => p.orderId === order!.id).map((p) => p.id);
    if (photos.length) expect(inv.content.coverPhotoId).toBe(photos[0]);
    expect(setInvitationPublished(order!.eventId!, true, "Admin Uji").ok).toBe(true);
  });
});

describe("musik unggahan & budaya (Tahap 5 lanjutan)", () => {
  const mp3 = () => {
    const b = new Uint8Array(2048);
    b.set([0x49, 0x44, 0x33]);
    return b;
  };
  it("musik hanya bisa dipakai acara pemiliknya dan hanya publik saat undangan terbit", async () => {
    const { addEventMusic, musicFileForPublic, removeEventMusic } = await import("./invitation-music");
    const { d, inv } = publishedGuest();
    const r = addEventMusic(inv.eventId, { title: "", fileName: "Lagu Kita.mp3", kind: { mime: "audio/mpeg", ext: "mp3" }, bytes: mp3() }, "Admin Uji");
    expect(r.ok).toBe(true);
    const musicId = r.ok ? r.data!.id : "";
    expect(d.invitationMusic.find((f) => f.id === musicId)?.title).toBe("Lagu Kita");
    // Belum dipakai undangan → tidak publik.
    expect(musicFileForPublic(inv.slug, musicId)).toBeNull();
    expect(saveInvitation(inv.eventId, inv.templateId, { ...inv.content, musicId }, inv.rsvpDeadline, "Admin Uji").ok).toBe(true);
    expect(musicFileForPublic(inv.slug, musicId)).not.toBeNull();
    const view = await getPublicInvitation(inv.slug);
    expect(view?.view.music).toMatchObject({ kind: "file", src: `/i/${inv.slug}/musik/${musicId}` });
    // Acara lain tidak boleh memakai file ini.
    const other = d.invitations.find((i) => i.eventId !== inv.eventId)!;
    expect(saveInvitation(other.eventId, other.templateId, { ...other.content, musicId }, other.rsvpDeadline, "Admin Uji").ok).toBe(false);
    // Hapus file → undangan kembali tanpa musik.
    expect(removeEventMusic(inv.eventId, musicId, "Admin Uji").ok).toBe(true);
    expect(d.invitations.find((i) => i.id === inv.id)?.content.musicId).toBeNull();
  });
  it("Adat: budaya disimpan dan palet budaya lain diganti", () => {
    const d = db();
    const inv = d.invitations.find((i) => i.templateId === "adat-nusantara")!;
    expect(saveInvitation(inv.eventId, "adat-nusantara", { ...inv.content, cultureId: "batak", paletteId: "bawaan" }, inv.rsvpDeadline, "Admin Uji").ok).toBe(true);
    expect(inv.content).toMatchObject({ cultureId: "batak", paletteId: "batak-gorga" });
    expect(saveInvitation(inv.eventId, "elegant-classic", { ...inv.content, cultureId: "batak", paletteId: "bawaan" }, inv.rsvpDeadline, "Admin Uji").ok).toBe(true);
    expect(inv.content.cultureId).toBeNull();
  });
});

describe("satu file musik per acara (founder 2026-12-06)", () => {
  const mp3 = () => {
    const b = new Uint8Array(1024);
    b.set([0x49, 0x44, 0x33]);
    return b;
  };
  it("unggahan kedua menggantikan file lama, undangan ikut memakai file baru", async () => {
    const { addEventMusic, listEventMusic } = await import("./invitation-music");
    const { d, inv } = publishedGuest();
    const kind = { mime: "audio/mpeg", ext: "mp3" } as const;
    const a = addEventMusic(inv.eventId, { title: "Lagu A", fileName: "a.mp3", kind, bytes: mp3() }, "Admin Uji");
    const firstId = a.ok ? a.data!.id : "";
    expect(saveInvitation(inv.eventId, inv.templateId, { ...inv.content, musicId: firstId }, inv.rsvpDeadline, "Admin Uji").ok).toBe(true);
    const b = addEventMusic(inv.eventId, { title: "Lagu B", fileName: "b.mp3", kind, bytes: mp3() }, "Admin Uji");
    const secondId = b.ok ? b.data!.id : "";
    expect(listEventMusic(inv.eventId).map((f) => f.title)).toEqual(["Lagu B"]);
    expect(d.invitations.find((i) => i.id === inv.id)?.content.musicId).toBe(secondId);
  });
});
