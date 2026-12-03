import { normalizePhone } from "./phone";
import type { Checkin, Guest, Rsvp } from "./types";

export type GuestRowInput = {
  name: string;
  institution?: string | null;
  phone?: string | null;
  email?: string | null;
  category?: string | null;
  companions?: string | number | null;
};

export type ValidatedRow = {
  row: number; // nomor baris di file (header = 1)
  name: string;
  institution: string | null;
  phone: string | null;
  email: string | null;
  category: string | null;
  companions: number;
  errors: string[];
  warnings: string[];
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validasi baris impor (PRD US-A03, F-GST-03):
 * nama wajib, nomor dinormalisasi ke 62…, duplikat nomor/email dalam file dan terhadap data yang ada.
 */
export function validateGuestRows(
  rows: GuestRowInput[],
  existing: Pick<Guest, "phone" | "email">[] = [],
  defaultCompanions = 0,
): ValidatedRow[] {
  const seenPhones = new Map<string, number>();
  const seenEmails = new Map<string, number>();
  const existingPhones = new Set(existing.map((g) => g.phone).filter(Boolean));
  const existingEmails = new Set(existing.map((g) => g.email?.toLowerCase()).filter(Boolean));

  return rows.map((r, i) => {
    const rowNo = i + 2;
    const errors: string[] = [];
    const warnings: string[] = [];
    const name = (r.name ?? "").toString().trim().replace(/\s+/g, " ");
    if (!name) errors.push("Nama wajib diisi.");

    const rawPhone = r.phone?.toString().trim() || null;
    const phone = rawPhone ? normalizePhone(rawPhone) : null;
    if (rawPhone && !phone) errors.push(`Nomor WhatsApp "${rawPhone}" tidak valid.`);

    const email = r.email?.toString().trim().toLowerCase() || null;
    if (email && !EMAIL_RE.test(email)) errors.push(`Email "${email}" tidak valid.`);

    if (phone) {
      if (existingPhones.has(phone)) errors.push("Nomor sudah terdaftar di acara ini.");
      else if (seenPhones.has(phone)) errors.push(`Nomor sama dengan baris ${seenPhones.get(phone)}.`);
      else seenPhones.set(phone, rowNo);
    }
    if (email) {
      if (existingEmails.has(email)) errors.push("Email sudah terdaftar di acara ini.");
      else if (seenEmails.has(email)) errors.push(`Email sama dengan baris ${seenEmails.get(email)}.`);
      else seenEmails.set(email, rowNo);
    }
    if (!phone && !email && !errors.length) warnings.push("Tanpa nomor WhatsApp/email: undangan tidak bisa dikirim otomatis.");

    let companions = defaultCompanions;
    if (r.companions !== undefined && r.companions !== null && `${r.companions}`.trim() !== "") {
      const n = Number(r.companions);
      if (!Number.isInteger(n) || n < 0 || n > 20) errors.push("Jumlah pendamping harus angka 0–20.");
      else companions = n;
    }

    return {
      row: rowNo,
      name,
      institution: r.institution?.toString().trim() || null,
      phone,
      email,
      category: r.category?.toString().trim() || null,
      companions,
      errors,
      warnings,
    };
  });
}

export type AttendanceSummary = {
  invited: number;
  rsvpAttending: number;
  rsvpNotAttending: number;
  rsvpPending: number;
  checkedIn: number;
  walkin: number;
  notArrived: number;
  attendanceRate: number; // 0–100, check-in tamu undangan / diundang
};

/** Ringkasan kehadiran (PRD F-RPT-01). Hanya check-in berstatus `valid` yang dihitung. */
export function attendanceSummary(guests: Guest[], checkins: Checkin[], rsvps: Rsvp[]): AttendanceSummary {
  const valid = new Set(checkins.filter((c) => c.status === "valid").map((c) => c.guestId));
  const invitedGuests = guests.filter((g) => g.source === "invited");
  const walkins = guests.filter((g) => g.source === "walkin");
  const rsvpBy = new Map(rsvps.map((r) => [r.guestId, r.status]));
  const invitedCheckedIn = invitedGuests.filter((g) => valid.has(g.id)).length;
  const rsvpAttending = invitedGuests.filter((g) => rsvpBy.get(g.id) === "attending").length;
  const rsvpNotAttending = invitedGuests.filter((g) => rsvpBy.get(g.id) === "not_attending").length;
  return {
    invited: invitedGuests.length,
    rsvpAttending,
    rsvpNotAttending,
    rsvpPending: invitedGuests.length - rsvpAttending - rsvpNotAttending,
    checkedIn: invitedCheckedIn + walkins.filter((g) => valid.has(g.id)).length,
    walkin: walkins.length,
    notArrived: invitedGuests.length - invitedCheckedIn,
    attendanceRate: invitedGuests.length ? Math.round((invitedCheckedIn / invitedGuests.length) * 100) : 0,
  };
}
