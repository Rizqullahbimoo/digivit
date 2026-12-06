import type { CSSProperties } from "react";
import type { MusicTrack } from "@/config/music";
import type { InvitationContent, TemplateId, TemplatePalette } from "@/lib/domain/types";
import type { RsvpStatus } from "@/lib/status";

/**
 * Data yang dibaca semua template (prompt desain 9.1). Satu struktur untuk lima template;
 * art direction-nya yang berbeda. Disusun oleh build.ts (murni) di server maupun editor.
 *
 * mode:
 * - "live"    : link pribadi tamu /g/[kode] (nama, RSVP, QR asli)
 * - "general" : link umum /i/[slug] (tanpa nama/QR, untuk dibagikan ke grup)
 * - "preview" : pratinjau admin/klien & contoh template (QR "CONTOH", RSVP tidak terkirim)
 */
export type InvitationMode = "live" | "general" | "preview";

export type InvitationPhoto = { src: string; alt: string };

export type ViewSession = { id: string; name: string; day: string; time: string; place: string };

export type InvitationView = {
  mode: InvitationMode;
  templateId: TemplateId;
  palette: TemplatePalette;
  /** Adat/Nusantara: tema budaya (motif & palet); null untuk template lain. Judul pembuka umum. */
  culture: { id: string; name: string } | null;
  /** Corporate/non-wedding: pasangan diganti agenda (9.1). */
  agenda: boolean;
  eventName: string;
  /** Nama penyelenggara/instansi (corporate). */
  organizer: string;
  title: string;
  hosts: string;
  greeting: string;
  extraInfo: string;
  couple: InvitationContent["couple"];
  sessions: ViewSession[];
  date: { day: string; month: string; year: string; weekday: string; numeric: string; full: string; time: string };
  /** Target hitung mundur (ISO UTC). */
  startsAt: string;
  venue: { name: string; address: string; mapUrl: string | null };
  cover: InvitationPhoto | null;
  gallery: InvitationPhoto[];
  logo: InvitationPhoto | null;
  music: MusicTrack | null;
  guest: { name: string } | null;
  rsvp: {
    deadline: string | null;
    open: boolean;
    maxCompanions: number;
    code: string | null;
    current: { status: RsvpStatus; companions: number; message: string } | null;
  } | null;
  qr: { svg: string; pngUrl: string | null; demo: boolean } | null;
  checkin: { time: string; date: string } | null;
  /** Kalimat penutup footer. */
  closing: string;
  /** Waktu server saat disusun (hitung mundur tanpa beda saat hidrasi). */
  nowIso: string;
};

/** Warna palet sebagai CSS custom property (DATA template, bukan hex di komponen). */
export function themeVars(p: TemplatePalette): CSSProperties {
  return {
    "--inv-primary": p.primary,
    "--inv-on-primary": p.onPrimary,
    "--inv-accent": p.accent,
    "--inv-secondary": p.secondary,
    "--inv-bg": p.background,
    "--inv-ink": p.ink,
  } as CSSProperties;
}
