import ExcelJS from "exceljs";
import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getQueueBoard } from "@/lib/data/send-queue-repo";
import { audit } from "@/lib/data/mutations";
import { FAIL_REASONS } from "@/lib/domain/send-queue";
import { formatDate, formatTime } from "@/lib/format";
import { DELIVERY_STATUS } from "@/lib/status";
import { adminUnit } from "@/lib/data/unit";

/** F-WAQ-24: ekspor status Antrian Kirim (?format=xlsx|csv). Tercatat di log aktivitas. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/admin/acara/[id]/antrian">) {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const board = await getQueueBoard(id);
  if (!board || !board.queue) return new Response("Antrian tidak ditemukan.", { status: 404 });
  const tz = board.event.timezone;
  const format = req.nextUrl.searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const header = ["No", "Nama", "Kategori", "No WhatsApp", "Status", "Alasan gagal", "Catatan", "Jenis", "Percobaan", "Dikirim oleh", "Waktu konfirmasi", "Batch", "Sudah membuka"];
  const rows = board.rows.map((r, i) => [
    i + 1,
    r.name,
    r.category?.name ?? "",
    r.phoneLabel,
    DELIVERY_STATUS[r.status].label,
    r.failReason ? FAIL_REASONS[r.failReason] : "",
    r.note ?? "",
    r.kind === "reminder" ? "Pengingat" : "Undangan",
    r.attempt,
    r.sentAt ? (r.sender === "client" ? "Klien" : r.sentBy ?? "") : "",
    r.sentAt ? `${formatDate(new Date(r.sentAt), tz)} ${formatTime(new Date(r.sentAt), tz)}` : "",
    r.batchNo ?? "",
    r.status === "sent" ? (r.opened.opened ? "Ya" : "Belum") : "",
  ]);
  await adminUnit(admin, () => audit({ eventId: id, actor: admin.name, action: "send_queue_exported", summary: `Status Antrian Kirim diekspor (${format.toUpperCase()}, ${rows.length} baris).` }));
  const base = `Antrian-Kirim-${board.event.name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 50)}`;
  const headers = { "Cache-Control": "no-store" };

  if (format === "csv") {
    const csv = "﻿" + [header, ...rows].map((r) => r.map((v) => csvCell(String(v))).join(",")).join("\r\n");
    return new Response(csv, { headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${base}.csv"` } });
  }
  const wb = new ExcelJS.Workbook();
  wb.creator = "Digivit";
  const ws = wb.addWorksheet("Antrian Kirim");
  ws.addRow([board.event.name]).font = { bold: true, size: 14 };
  ws.addRow([`Terkirim ${board.summary.sent} · Gagal ${board.summary.failed} · Belum ${board.summary.pending} · Perlu perbaikan ${board.summary.needsFix} · Terkirim = dikonfirmasi operator`]);
  ws.addRow([]);
  const h = ws.addRow(header);
  h.font = { bold: true, color: { argb: "FFFFFFFF" } };
  h.eachCell((c) => (c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF14243A" } }));
  rows.forEach((r) => ws.addRow(r));
  [5, 28, 14, 18, 16, 28, 24, 12, 10, 20, 20, 8, 14].forEach((w, i) => (ws.getColumn(i + 1).width = w));
  ws.views = [{ state: "frozen", ySplit: 4 }];
  const buf = Buffer.from(await wb.xlsx.writeBuffer());
  return new Response(buf, {
    headers: { ...headers, "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${base}.xlsx"` },
  });
}

function csvCell(v: string) {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
