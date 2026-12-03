import type { EventTimezone } from "@/lib/format";

const OFFSET_HOURS: Record<EventTimezone, number> = {
  "Asia/Jakarta": 7,
  "Asia/Makassar": 8,
  "Asia/Jayapura": 9,
};

const DAY = 24 * 60 * 60 * 1000;

/** Tanggal kalender (YYYY-MM-DD) suatu waktu UTC di zona waktu acara. Indonesia tidak memakai DST. */
export function localDateKey(iso: string, tz: EventTimezone) {
  const d = new Date(new Date(iso).getTime() + OFFSET_HOURS[tz] * 3600_000);
  return d.toISOString().slice(0, 10);
}

/** Akhir hari (23.59.59 waktu lokal acara) untuk tanggal kalender acara ± n hari, dalam ISO UTC. */
export function endOfLocalDay(iso: string, tz: EventTimezone, dayOffset = 0) {
  const key = localDateKey(iso, tz);
  const localMidnightUtc = Date.parse(`${key}T00:00:00Z`) - OFFSET_HOURS[tz] * 3600_000;
  return new Date(localMidnightUtc + (dayOffset + 1) * DAY - 1000).toISOString();
}

/** Selisih hari kalender (zona waktu acara) dari `now` ke tanggal acara. 0 = hari-H. */
export function daysUntil(eventIso: string, tz: EventTimezone, now: Date = new Date()) {
  const a = Date.parse(`${localDateKey(now.toISOString(), tz)}T00:00:00Z`);
  const b = Date.parse(`${localDateKey(eventIso, tz)}T00:00:00Z`);
  return Math.round((b - a) / DAY);
}

/** Label H-n / Hari-H / H+n. */
export function hLabel(days: number) {
  if (days === 0) return "Hari-H";
  return days > 0 ? `H-${days}` : `H+${-days}`;
}

/** Waktu lokal acara (untuk input datetime-local) ⇄ ISO UTC. */
export function toLocalInput(iso: string, tz: EventTimezone) {
  const d = new Date(new Date(iso).getTime() + OFFSET_HOURS[tz] * 3600_000);
  return d.toISOString().slice(0, 16);
}

export function fromLocalInput(value: string, tz: EventTimezone) {
  const ms = Date.parse(`${value}:00Z`);
  if (Number.isNaN(ms)) return null;
  return new Date(ms - OFFSET_HOURS[tz] * 3600_000).toISOString();
}
