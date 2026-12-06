import { getMusic } from "@/config/music";
import { dateParts, dayLabel, isCorporateLayout, rsvpOpen, timeLabel } from "@/lib/domain/invitation";
import { getTemplate, resolvePalette } from "@/lib/domain/templates";
import { getCulture } from "../adat-nusantara/cultures";
import type { EventType, InvitationContent, TemplateId } from "@/lib/domain/types";
import type { EventTimezone } from "@/lib/format";
import type { RsvpStatus } from "@/lib/status";
import type { InvitationMode, InvitationView } from "./view";

export type BuildInput = {
  mode: InvitationMode;
  templateId: TemplateId;
  content: InvitationContent;
  event: { name: string; clientName?: string; type: EventType; timezone: EventTimezone; venueName: string; venueAddress: string; mapUrl: string; startsAt: string };
  rsvpDeadline: string | null;
  /** Ubah id foto menjadi URL (beda route untuk publik, admin, klien). */
  photoUrl: (id: string) => string;
  guest?: { name: string; code: string; maxCompanions: number } | null;
  rsvp?: { status: RsvpStatus; companions: number; message: string | null } | null;
  qr?: InvitationView["qr"];
  checkin?: { at: string } | null;
  now?: Date;
  /** Musik unggahan admin (judul + URL sesuai route pemanggil); lagu DEMO bawaan tidak perlu ini. */
  musicFile?: { id: string; title: string; src: string } | null;
};

/** Susun data tampilan undangan (murni, dipakai server & editor admin). */
export function buildInvitationView(i: BuildInput): InvitationView {
  const tz = i.event.timezone;
  const tpl = getTemplate(i.templateId);
  const palette = resolvePalette(tpl, i.content.paletteId, i.content.cultureId);
  const sessions = [...i.content.sessions].filter((s) => s.startsAt).sort((a, z) => a.startsAt.localeCompare(z.startsAt));
  const first = sessions[0]?.startsAt ?? i.event.startsAt;
  const parts = dateParts(first, tz);
  const hostsAlt = i.content.hosts || i.event.name;
  const live = i.mode === "live";
  return {
    mode: i.mode,
    templateId: tpl.id,
    palette,
    culture: tpl.id === "adat-nusantara" ? getCulture(i.content.cultureId) : null,
    agenda: isCorporateLayout(tpl.id, i.event.type),
    eventName: i.event.name,
    organizer: i.event.clientName ?? "",
    title: i.content.title,
    hosts: i.content.hosts || i.event.name,
    greeting: i.content.greeting,
    extraInfo: i.content.extraInfo,
    couple: i.content.couple.filter((c) => c.name.trim()),
    sessions: sessions.map((s) => ({ id: s.id, name: s.name, day: dayLabel(s.startsAt, tz), time: timeLabel(s.startsAt, tz), place: s.place || i.event.venueName })),
    date: { ...parts, full: dayLabel(first, tz), time: timeLabel(first, tz) },
    startsAt: first,
    venue: { name: i.event.venueName, address: i.event.venueAddress, mapUrl: /^https:\/\//.test(i.event.mapUrl) ? i.event.mapUrl : null },
    cover: i.content.coverPhotoId ? { src: i.photoUrl(i.content.coverPhotoId), alt: `Foto sampul undangan ${hostsAlt}` } : null,
    gallery: i.content.galleryPhotoIds.map((id, n) => ({ src: i.photoUrl(id), alt: `Galeri ${hostsAlt}, foto ${n + 1}` })),
    logo: i.content.logoPhotoId ? { src: i.photoUrl(i.content.logoPhotoId), alt: `Logo ${hostsAlt}` } : null,
    music: resolveMusic(i),
    guest: i.guest ? { name: i.guest.name } : null,
    rsvp:
      i.mode === "general"
        ? null
        : {
            deadline: i.rsvpDeadline ? `${dayLabel(i.rsvpDeadline, tz)}, ${timeLabel(i.rsvpDeadline, tz)}` : null,
            open: live ? rsvpOpen(i.rsvpDeadline, i.event.startsAt, i.now) : true,
            maxCompanions: i.guest?.maxCompanions ?? 1,
            code: live ? (i.guest?.code ?? null) : null,
            current: i.rsvp && i.rsvp.status !== "pending" ? { status: i.rsvp.status, companions: i.rsvp.companions, message: i.rsvp.message ?? "" } : null,
          },
    qr: i.mode === "general" ? null : (i.qr ?? null),
    checkin: i.checkin ? { time: timeLabel(i.checkin.at, tz), date: dayLabel(i.checkin.at, tz) } : null,
    closing: isCorporateLayout(tpl.id, i.event.type)
      ? "Atas perhatian dan kehadiran Bapak/Ibu, kami ucapkan terima kasih."
      : "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.",
    nowIso: (i.now ?? new Date()).toISOString(),
  };
}

function resolveMusic(i: BuildInput) {
  const id = i.content.musicId;
  if (!id) return null;
  const builtIn = getMusic(id);
  if (builtIn) return builtIn;
  return i.musicFile && i.musicFile.id === id ? { id, title: i.musicFile.title, kind: "file" as const, src: i.musicFile.src, license: "Diunggah admin Digivit" } : null;
}
