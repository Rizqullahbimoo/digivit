import "server-only";
import { CHECKIN_METHOD_LABEL } from "@/lib/domain/labels";
import { formatPhone } from "@/lib/domain/phone";
import { formatDate, formatTime } from "@/lib/format";
import { DELIVERY_STATUS, RSVP_STATUS } from "@/lib/status";
import { buildGuestWorkbook, type ExportRow } from "./excel";
import { buildGuestRows, getEventBundleForVerifiedAccess } from "./repo";

/**
 * Unduh laporan kehadiran untuk klien (portal & link /c). Pemanggil WAJIB sudah memastikan
 * hasil tidak ditahan (lunas) dan klien berhak mengunduh. `hideContact` menyembunyikan HP/email.
 */
export async function attendanceExportResponse(eventId: string, format: string, hideContact: boolean) {
  const b = await getEventBundleForVerifiedAccess(eventId);
  if (!b) return new Response("Acara tidak ditemukan.", { status: 404 });
  const e = b.event;
  const rows = buildGuestRows(b).sort((a, z) => a.name.localeCompare(z.name, "id"));
  const start = new Date(e.startsAt);
  const dateLabel = `${formatDate(start, e.timezone)}, ${formatTime(start, e.timezone)}`;
  const base = `Kehadiran-${e.name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 50)}`;
  const exportRows: ExportRow[] = rows.map((g) => ({
    name: g.name,
    institution: g.institution ?? "",
    phone: hideContact || !g.phone ? "" : formatPhone(g.phone),
    email: hideContact ? "" : g.email ?? "",
    category: g.category?.name ?? "",
    source: g.source === "walkin" ? "Walk-in" : "Undangan",
    rsvp: g.source === "walkin" ? "—" : RSVP_STATUS[g.rsvpStatus].label,
    companions: g.rsvpCompanions,
    delivery: g.delivery ? DELIVERY_STATUS[g.delivery.status].label : g.source === "walkin" ? "—" : "Belum dikirim",
    attendance: g.checkedInAt ? "Hadir" : "Belum hadir",
    checkedInAt: g.checkedInAt ? formatTime(new Date(g.checkedInAt), e.timezone) : "",
    method: g.checkinMethod ? CHECKIN_METHOD_LABEL[g.checkinMethod] : "",
  }));
  const headers = (type: string, name: string) => ({ "Content-Type": type, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store, private" });
  if (format === "pdf") {
    const { renderReportPdf } = await import("./report-pdf");
    const pdf = await renderReportPdf(
      { eventName: e.name, dateLabel, venue: [e.venueName, e.venueAddress].filter(Boolean).join(", "), clientName: e.clientName, filterLabel: "semua tamu", generatedAt: `${formatDate(new Date(), e.timezone)}, ${formatTime(new Date(), e.timezone)}`, stats: b.stats },
      exportRows,
    );
    return new Response(new Uint8Array(pdf), { headers: headers("application/pdf", `Laporan-${base}.pdf`) });
  }
  const xlsx = await buildGuestWorkbook({ eventName: e.name, dateLabel, venue: e.venueName, filterLabel: "semua tamu" }, exportRows);
  return new Response(new Uint8Array(xlsx), { headers: headers("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", `${base}.xlsx`) });
}
