import type { EventTimezone } from "@/lib/format";

/** Filter daftar tamu — dipakai tabel (browser) dan ekspor (server) agar hasilnya sama (PRD US-A07). */
export type GuestFilters = { category: string; rsvp: string; attendance: string; source: string; from: string; to: string };
export const NO_GUEST_FILTERS: GuestFilters = { category: "all", rsvp: "all", attendance: "all", source: "all", from: "", to: "" };

type Filterable = { categoryId: string | null; rsvpStatus: string; checkedInAt: string | null; source: string };

/** "HH:MM" lokal untuk perbandingan rentang jam. */
export function localHHMM(iso: string, tz: EventTimezone) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(new Date(iso));
}

export function matchesGuestFilters(g: Filterable, f: GuestFilters, tz: EventTimezone) {
  if (f.category !== "all" && (f.category === "none" ? g.categoryId !== null : g.categoryId !== f.category)) return false;
  if (f.rsvp !== "all" && g.rsvpStatus !== f.rsvp) return false;
  if (f.attendance === "present" && !g.checkedInAt) return false;
  if (f.attendance === "absent" && g.checkedInAt) return false;
  if (f.source !== "all" && g.source !== f.source) return false;
  if (f.from || f.to) {
    if (!g.checkedInAt) return false;
    const t = localHHMM(g.checkedInAt, tz);
    if (f.from && t < f.from) return false;
    if (f.to && t > f.to) return false;
  }
  return true;
}

export function filtersFromSearch(sp: URLSearchParams): GuestFilters {
  const get = (k: keyof GuestFilters, fallback: string) => {
    const v = sp.get(k);
    return v && v.length <= 80 ? v : fallback;
  };
  const time = (k: "from" | "to") => (/^\d{2}:\d{2}$/.test(sp.get(k) ?? "") ? sp.get(k)! : "");
  return { category: get("category", "all"), rsvp: get("rsvp", "all"), attendance: get("attendance", "all"), source: get("source", "all"), from: time("from"), to: time("to") };
}
