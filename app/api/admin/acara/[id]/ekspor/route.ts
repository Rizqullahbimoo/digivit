import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { buildGuestWorkbook, type ExportRow } from "@/lib/data/excel";
import { buildGuestRows, getEventBundle } from "@/lib/data/repo";
import { filtersFromSearch, matchesGuestFilters, type GuestFilters } from "@/lib/domain/guest-filter";
import { CHECKIN_METHOD_LABEL } from "@/lib/domain/labels";
import { formatPhone, waMeLink } from "@/lib/domain/phone";
import { formatDate, formatTime } from "@/lib/format";
import { guestLink } from "@/lib/links";
import { DEFAULT_MESSAGE_TEMPLATE, fillMessage } from "@/lib/messaging/template";
import { DELIVERY_STATUS, RSVP_STATUS } from "@/lib/status";

/**
 * Ekspor daftar tamu sesuai filter aktif (PRD US-A07, F-BRD-10):
 * ?format=xlsx | pdf | csv  (csv = cadangan wa.me untuk broadcast)
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/admin/acara/[id]/ekspor">) {
  await requireAdmin();
  const { id } = await ctx.params;
  const b = await getEventBundle(id);
  if (!b) return new Response("Acara tidak ditemukan.", { status: 404 });
  const e = b.event;
  const sp = req.nextUrl.searchParams;
  const format = sp.get("format") ?? "xlsx";
  const filters = filtersFromSearch(sp);
  const all = buildGuestRows(b);
  const rows = all.filter((g) => matchesGuestFilters(g, filters, e.timezone)).sort((a, z) => a.name.localeCompare(z.name, "id"));
  const start = new Date(e.startsAt);
  const dateLabel = `${formatDate(start, e.timezone)}, ${formatTime(start, e.timezone)}`;
  const base = `Tamu-${e.name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 50)}`;
  const filterLabel = describeFilters(filters, b.categories);

  if (format === "csv") {
    const header = ["Nama", "No WhatsApp", "Link pribadi", "Link wa.me", "Status kirim"];
    const lines = rows
      .filter((g) => g.source === "invited")
      .map((g) => {
        const link = guestLink(g.code);
        const msg = fillMessage(DEFAULT_MESSAGE_TEMPLATE, { nama: g.name, link, acara: e.name, tanggal: dateLabel });
        return [g.name, g.phone ? formatPhone(g.phone) : "", link, g.phone ? waMeLink(g.phone, msg) : "", g.delivery ? DELIVERY_STATUS[g.delivery.status].label : "Belum dikirim"];
      });
    const csv = "﻿" + [header, ...lines].map((r) => r.map(csvCell).join(",")).join("\r\n");
    return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${base}-wa-me.csv"`, "Cache-Control": "no-store" } });
  }

  const exportRows: ExportRow[] = rows.map((g) => ({
    name: g.name,
    institution: g.institution ?? "",
    phone: g.phone ? formatPhone(g.phone) : "",
    email: g.email ?? "",
    category: g.category?.name ?? "",
    source: g.source === "walkin" ? "Walk-in" : "Undangan",
    rsvp: g.source === "walkin" ? "—" : RSVP_STATUS[g.rsvpStatus].label,
    companions: g.rsvpCompanions,
    delivery: g.delivery ? DELIVERY_STATUS[g.delivery.status].label : g.source === "walkin" ? "—" : "Belum dikirim",
    attendance: g.checkedInAt ? "Hadir" : "Belum hadir",
    checkedInAt: g.checkedInAt ? formatTime(new Date(g.checkedInAt), e.timezone) : "",
    method: g.checkinMethod ? CHECKIN_METHOD_LABEL[g.checkinMethod] : "",
  }));

  if (format === "pdf") {
    const { renderReportPdf } = await import("@/lib/data/report-pdf");
    const pdf = await renderReportPdf(
      {
        eventName: e.name,
        dateLabel,
        venue: [e.venueName, e.venueAddress].filter(Boolean).join(", "),
        clientName: e.clientName,
        filterLabel,
        generatedAt: `${formatDate(new Date(), e.timezone)}, ${formatTime(new Date(), e.timezone)}`,
        stats: b.stats,
      },
      exportRows,
    );
    return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="Laporan-${base}.pdf"`, "Cache-Control": "no-store" } });
  }

  const xlsx = await buildGuestWorkbook({ eventName: e.name, dateLabel, venue: e.venueName, filterLabel }, exportRows);
  return new Response(new Uint8Array(xlsx), {
    headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${base}.xlsx"`, "Cache-Control": "no-store" },
  });
}

/** Cegah formula injection saat CSV dibuka di Excel. */
function csvCell(v: string) {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function describeFilters(f: GuestFilters, categories: { id: string; name: string }[]) {
  const parts: string[] = [];
  if (f.category !== "all") parts.push(`kategori ${f.category === "none" ? "tanpa kategori" : categories.find((c) => c.id === f.category)?.name ?? "-"}`);
  if (f.rsvp !== "all") parts.push(`RSVP ${RSVP_STATUS[f.rsvp as keyof typeof RSVP_STATUS]?.label ?? f.rsvp}`);
  if (f.attendance !== "all") parts.push(f.attendance === "present" ? "sudah hadir" : "belum hadir");
  if (f.source !== "all") parts.push(f.source === "walkin" ? "walk-in" : "undangan");
  if (f.from || f.to) parts.push(`jam hadir ${f.from || "…"}–${f.to || "…"}`);
  return parts.length ? parts.join(", ") : "semua tamu";
}
