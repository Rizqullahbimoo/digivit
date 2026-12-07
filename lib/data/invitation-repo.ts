import "server-only";
import { connection } from "next/server";
import QRCode from "qrcode";
import { isValidGuestCode } from "@/lib/domain/codes-shared";
import { dayLabel, timeLabel } from "@/lib/domain/invitation";
import { buildInvitationView } from "@/templates/undangan/_shared/build";
import { musicMeta } from "./invitation-music";
import { db } from "./mock-db";
import { readAs, SERVICE_READER } from "./unit";
import { getPublicVendorSettings } from "./vendor-store";

/**
 * Baca untuk halaman tamu publik: /g/[kode] (link pribadi) dan /i/[slug] (link umum).
 * Foto disajikan lewat /i/[slug]/foto/[id] hanya bila foto itu dipakai undangan yang terbit.
 */

/** QR = kode acak saja (CLAUDE.md). SVG untuk tampilan, PNG lewat /g/[kode]/qr. */
export async function guestQrSvg(code: string) {
  return QRCode.toString(code, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#14243A", light: "#FFFFFF" } });
}

const photoPath = (slug: string) => (id: string) => `/i/${slug}/foto/${id}`;
/** Musik unggahan untuk undangan publik (URL hanya berlaku saat undangan terbit). */
function publicMusic(slug: string, musicId: string | null) {
  const m = musicMeta(musicId);
  return m ? { ...m, src: `/i/${slug}/musik/${m.id}` } : null;
}

/** Kode tamu acak = akses ke undangan pribadinya; dibaca server (service role) setelah format kode dicek. */
export async function getGuestInvitation(code: string) {
  await connection();
  if (!isValidGuestCode(code)) return null;
  // QR & kontak vendor tidak bergantung data acara: disiapkan dulu (pembacaan data sinkron).
  const [svg, vendor] = await Promise.all([guestQrSvg(code), vendorContact()]);
  return readAs(SERVICE_READER, () => guestInvitation(code, svg, vendor));
}

function guestInvitation(code: string, svg: string, vendor: Awaited<ReturnType<typeof vendorContact>>) {
  const d = db();
  const guest = d.guests.find((g) => g.code === code && g.source === "invited");
  if (!guest) return null;
  const event = d.events.find((e) => e.id === guest.eventId);
  if (!event) return null;
  const inv = d.invitations.find((i) => i.eventId === event.id) ?? null;
  const checkin = d.checkins.find((c) => c.guestId === guest.id && c.status === "valid") ?? null;
  const rsvp = d.rsvps.find((r) => r.guestId === guest.id) ?? null;
  const qr = { svg, pngUrl: `/g/${code}/qr`, demo: false };
  const base = {
    guest: { name: guest.name },
    event: { name: event.name, timezone: event.timezone, day: dayLabel(event.startsAt, event.timezone), time: timeLabel(event.startsAt, event.timezone), venueName: event.venueName, venueAddress: event.venueAddress, mapUrl: event.mapUrl },
    checkin: checkin ? { time: timeLabel(checkin.checkedInAt, event.timezone), date: dayLabel(checkin.checkedInAt, event.timezone) } : null,
    qr,
    vendor,
    code,
  };
  if (!inv || inv.status !== "published") return structuredClone({ kind: "basic" as const, ...base });
  const view = buildInvitationView({
    mode: "live",
    templateId: inv.templateId,
    content: inv.content,
    event,
    rsvpDeadline: inv.rsvpDeadline,
    photoUrl: photoPath(inv.slug),
    musicFile: publicMusic(inv.slug, inv.content.musicId),
    guest: { name: guest.name, code, maxCompanions: guest.maxCompanions },
    rsvp,
    qr,
    checkin: checkin ? { at: checkin.checkedInAt } : null,
  });
  return structuredClone({ kind: "invitation" as const, ...base, slug: inv.slug, view });
}

export async function getPublicInvitation(slug: string) {
  await connection();
  return readAs(SERVICE_READER, () => publicInvitation(slug));
}

function publicInvitation(slug: string) {
  const d = db();
  const inv = d.invitations.find((i) => i.slug === slug && i.status === "published");
  if (!inv) return null;
  const event = d.events.find((e) => e.id === inv.eventId);
  if (!event) return null;
  return structuredClone({
    slug: inv.slug,
    view: buildInvitationView({ mode: "general", templateId: inv.templateId, content: inv.content, event, rsvpDeadline: inv.rsvpDeadline, photoUrl: photoPath(inv.slug), musicFile: publicMusic(inv.slug, inv.content.musicId) }),
  });
}

/** Foto undangan publik: hanya yang dipakai undangan terbit ini (sampul, galeri, logo). */
export function getInvitationPhoto(slug: string, photoId: string) {
  const d = db();
  const inv = d.invitations.find((i) => i.slug === slug && i.status === "published");
  if (!inv) return null;
  const used = new Set([inv.content.coverPhotoId, inv.content.logoPhotoId, ...inv.content.galleryPhotoIds].filter(Boolean));
  if (!used.has(photoId)) return null;
  const event = d.events.find((e) => e.id === inv.eventId);
  const p = d.orderPhotos.find((x) => x.id === photoId && event?.orderId && x.orderId === event.orderId);
  return p ?? null;
}

/** Ringkas untuk Open Graph (tanpa nama tamu). */
export function invitationOgInfo(slug: string) {
  const d = db();
  const inv = d.invitations.find((i) => i.slug === slug && i.status === "published");
  if (!inv) return null;
  const event = d.events.find((e) => e.id === inv.eventId);
  if (!event) return null;
  const first = [...inv.content.sessions].sort((a, z) => a.startsAt.localeCompare(z.startsAt))[0]?.startsAt ?? event.startsAt;
  return { hosts: inv.content.hosts || event.name, title: inv.content.title, day: dayLabel(first, event.timezone), venue: event.venueName, templateId: inv.templateId, paletteId: inv.content.paletteId, wedding: event.type === "wedding" };
}

/** Kontak vendor untuk halaman link tidak valid (PRD T7, pesan ramah + kontak). */
export async function vendorContact() {
  const s = await getPublicVendorSettings();
  return { name: s.vendorName, whatsapp: s.contactWhatsapp };
}
