/** Format tampilan sesuai prompt desain bagian 15. */

const rupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** 1500000 → "Rp1.500.000" */
export function formatRupiah(amount: number) {
  return `Rp${rupiah.format(amount)}`;
}

export type EventTimezone = "Asia/Jakarta" | "Asia/Makassar" | "Asia/Jayapura";

const TZ_LABEL: Record<EventTimezone, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

/** Date (UTC) → "2 Desember 2026" di zona waktu acara. */
export function formatDate(date: Date, timeZone: EventTimezone = "Asia/Jakarta") {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone }).format(date);
}

/** Date (UTC) → "19.00 WIB" di zona waktu acara. */
export function formatTime(date: Date, timeZone: EventTimezone = "Asia/Jakarta") {
  const t = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone })
    .format(date)
    .replace(":", ".");
  return `${t} ${TZ_LABEL[timeZone]}`;
}
