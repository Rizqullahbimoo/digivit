import { isValidGuestCode } from "./codes-shared";
import type { Checkin, DigivitEvent, UsherAccess } from "./types";

/**
 * Aturan check-in (PRD M4, 9.4; skill qr-checkin-offline). Fungsi murni, dipakai server
 * dan perangkat usher (validasi lokal saat offline) agar hasilnya sama.
 */

export type ScanOutcome = "valid" | "duplicate" | "unknown";

/**
 * Isi QR bisa berupa kode saja atau link pribadi tamu (…/g/<kode>). Ambil kodenya,
 * tolak apa pun yang bukan kode acak yang sah (tanpa membocorkan alasannya).
 */
export function parseScannedCode(raw: string): string | null {
  const text = raw.trim();
  if (!text || text.length > 300) return null;
  let code = text;
  const m = text.match(/\/g\/([^/?#\s]+)/);
  if (m) code = m[1];
  code = code.toLowerCase();
  return isValidGuestCode(code) ? code : null;
}

/** Hasil scan untuk satu kode terhadap data acara ini. */
export function evaluateScan(
  guest: { eventId: string } | null | undefined,
  eventId: string,
  existingValid: Pick<Checkin, "checkedInAt"> | null | undefined,
): ScanOutcome {
  if (!guest || guest.eventId !== eventId) return "unknown";
  return existingValid ? "duplicate" : "valid";
}

/**
 * Menerapkan check-in yang masuk ke server.
 * - Belum ada check-in sah → diterima sebagai `valid`.
 * - Sudah ada → `duplicate`, KECUALI check-in offline yang masuk punya jam lebih awal:
 *   jam paling awal yang sah (PRD 9.4), sehingga yang lama diturunkan menjadi `duplicate`.
 */
export function resolveIncomingCheckin(
  existingValid: Pick<Checkin, "checkedInAt"> | null | undefined,
  incoming: { checkedInAt: string; wasOffline: boolean },
): "accept" | "duplicate" | "replace" {
  if (!existingValid) return "accept";
  if (incoming.wasOffline && Date.parse(incoming.checkedInAt) < Date.parse(existingValid.checkedInAt)) return "replace";
  return "duplicate";
}

/** Toleransi jam perangkat yang maju; lebih dari ini, jam server yang dipakai. */
export const MAX_DEVICE_CLOCK_AHEAD_MS = 10 * 60_000;

/**
 * Jam check-in: dari server bila online (CLAUDE.md), dari perangkat bila offline (ditandai).
 * Jam perangkat yang jelas salah (di masa depan) diganti jam server.
 */
export function checkinTime(incoming: { checkedInAt?: string | null; wasOffline: boolean }, serverNow: Date): string {
  if (!incoming.wasOffline || !incoming.checkedInAt) return serverNow.toISOString();
  const t = Date.parse(incoming.checkedInAt);
  if (!Number.isFinite(t) || t > serverNow.getTime() + MAX_DEVICE_CLOCK_AHEAD_MS) return serverNow.toISOString();
  return new Date(t).toISOString();
}

export type UsherAccessState = "active" | "revoked" | "not_yet" | "expired" | "event_closed";

/** Akses usher berlaku H-1 s.d. H+1 (keputusan founder 2026-12-03) dan bisa dicabut admin. */
export function usherAccessState(
  usher: Pick<UsherAccess, "revokedAt" | "validFrom" | "validUntil">,
  event: Pick<DigivitEvent, "status">,
  now: Date,
): UsherAccessState {
  if (usher.revokedAt) return "revoked";
  if (event.status === "archived") return "event_closed";
  const t = now.getTime();
  if (t < Date.parse(usher.validFrom)) return "not_yet";
  if (t > Date.parse(usher.validUntil)) return "expired";
  return "active";
}

export const USHER_ACCESS_MESSAGE: Record<Exclude<UsherAccessState, "active">, string> = {
  revoked: "Akses ini sudah dicabut admin. Hubungi admin Digivit untuk akses baru.",
  not_yet: "Akses usher baru bisa dipakai mulai H-1 acara.",
  expired: "Masa berlaku akses usher sudah berakhir (H+1 acara).",
  event_closed: "Acara ini sudah ditutup.",
};

/** Form walk-in mandiri hanya terbuka bila diaktifkan admin dan acara aktif. */
export function selfWalkinOpen(event: Pick<DigivitEvent, "status" | "settings">) {
  return event.settings.selfWalkinEnabled && event.status === "active";
}
