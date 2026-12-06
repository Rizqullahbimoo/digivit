import "server-only";
import { normalizeRsvp, rsvpOpen, validateRsvp, type RsvpInput } from "@/lib/domain/invitation";
import { isValidGuestCode } from "@/lib/domain/codes-shared";
import { db } from "./mock-db";
import { now } from "./mutations";

/**
 * Tulis dari halaman tamu (publik). Kunci akses = kode tamu acak di link pribadi; tidak ada
 * data pribadi yang dikembalikan selain milik tamu itu sendiri.
 */
type Result = { ok: true } | { ok: false; reason: string; fieldErrors?: Record<string, string> };

function guestByCode(code: string) {
  if (!isValidGuestCode(code)) return null;
  return db().guests.find((g) => g.code === code && g.source === "invited") ?? null;
}

/** F-RSV-01/02: RSVP tamu, bisa diubah sampai batas waktu. */
export function submitRsvp(code: string, input: RsvpInput): Result {
  const d = db();
  const guest = guestByCode(code);
  if (!guest) return { ok: false, reason: "Link undangan tidak valid." };
  const event = d.events.find((e) => e.id === guest.eventId);
  const inv = d.invitations.find((i) => i.eventId === guest.eventId);
  if (!event || !inv || inv.status !== "published") return { ok: false, reason: "Undangan belum tersedia." };
  if (!rsvpOpen(inv.rsvpDeadline, event.startsAt)) return { ok: false, reason: "Batas waktu konfirmasi kehadiran sudah lewat." };
  const errors = validateRsvp(input, guest.maxCompanions);
  if (Object.keys(errors).length) return { ok: false, reason: "Periksa kembali isian Anda.", fieldErrors: errors };
  const v = normalizeRsvp(input);
  const row = d.rsvps.find((r) => r.guestId === guest.id);
  const next = { guestId: guest.id, status: v.status, companions: v.companions, respondedAt: now(), message: v.message || null };
  if (row) Object.assign(row, next);
  else d.rsvps.push(next);
  return { ok: true };
}

/**
 * Pencatatan "sudah membuka" (F-WAQ, ditunda dari Tahap 4b). Dipanggil beacon di browser,
 * bukan saat render, sehingga crawler pratinjau link WhatsApp tidak terhitung membuka.
 */
export function recordInvitationOpen(code: string) {
  const guest = guestByCode(code);
  if (!guest) return false;
  const d = db();
  const row = d.invitationOpens.find((o) => o.guestId === guest.id);
  const t = now();
  if (row) {
    row.lastOpenedAt = t;
    row.openCount++;
  } else d.invitationOpens.push({ guestId: guest.id, firstOpenedAt: t, lastOpenedAt: t, openCount: 1 });
  return true;
}
