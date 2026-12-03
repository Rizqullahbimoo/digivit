import "server-only";
import ExcelJS from "exceljs";
import type { GuestRowInput } from "@/lib/domain/guests";

/**
 * Impor/ekspor Excel daftar tamu (PRD US-A03, US-A07).
 * Kolom template: Nama, Instansi, No WhatsApp, Email, Kategori, Jumlah Pendamping.
 */

export const IMPORT_COLUMNS = [
  { key: "name", header: "Nama", width: 28, example: "Budi Santoso" },
  { key: "institution", header: "Instansi", width: 26, example: "PT Contoh Sejahtera" },
  { key: "phone", header: "No WhatsApp", width: 18, example: "0812-3456-7890" },
  { key: "email", header: "Email", width: 26, example: "budi@contoh.id" },
  { key: "category", header: "Kategori", width: 16, example: "VIP" },
  { key: "companions", header: "Jumlah Pendamping", width: 18, example: "1" },
] as const;

const HEADER_ALIASES: Record<keyof GuestRowInput, string[]> = {
  name: ["nama", "nama tamu", "name"],
  institution: ["instansi", "perusahaan", "institusi", "organisasi"],
  phone: ["no whatsapp", "nomor whatsapp", "whatsapp", "no hp", "nomor hp", "hp", "telepon", "no telp", "phone"],
  email: ["email", "e-mail", "surel"],
  category: ["kategori", "category", "grup"],
  companions: ["jumlah pendamping", "pendamping", "companions"],
};

const norm = (s: unknown) => String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ");

function mapHeaders(headers: string[]) {
  const map = new Map<number, keyof GuestRowInput>();
  headers.forEach((h, i) => {
    const n = norm(h);
    for (const [key, aliases] of Object.entries(HEADER_ALIASES) as [keyof GuestRowInput, string[]][]) {
      if (aliases.includes(n) && ![...map.values()].includes(key)) map.set(i, key);
    }
  });
  return map;
}

function cellText(v: ExcelJS.CellValue): string {
  if (v == null) return "";
  if (typeof v === "object") {
    if ("text" in v && typeof v.text === "string") return v.text;
    if ("result" in v) return String(v.result ?? "");
    if ("richText" in v) return v.richText.map((r) => r.text).join("");
    if (v instanceof Date) return v.toISOString();
  }
  return String(v);
}

/** CSV sederhana: dukung koma/titik koma dan tanda kutip ganda. */
function parseCsv(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cur);
      cur = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else cur += ch;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

export type ParsedSheet = { ok: true; rows: GuestRowInput[] } | { ok: false; reason: string };

export async function parseGuestFile(file: File): Promise<ParsedSheet> {
  const name = file.name.toLowerCase();
  let table: string[][];
  try {
    if (name.endsWith(".csv")) {
      table = parseCsv((await file.text()).replace(/^﻿/, ""));
    } else if (name.endsWith(".xlsx")) {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(await file.arrayBuffer());
      const ws = wb.worksheets[0];
      if (!ws) return { ok: false, reason: "File tidak berisi sheet." };
      table = [];
      ws.eachRow({ includeEmpty: false }, (r) => {
        const values: string[] = [];
        for (let c = 1; c <= Math.max(ws.columnCount, 6); c++) values.push(cellText(r.getCell(c).value).trim());
        table.push(values);
      });
    } else {
      return { ok: false, reason: "Format file harus .xlsx atau .csv." };
    }
  } catch {
    return { ok: false, reason: "File tidak bisa dibaca. Pastikan memakai template Excel Digivit." };
  }

  const nonEmpty = table.filter((r) => r.some((c) => c.trim() !== ""));
  if (nonEmpty.length < 2) return { ok: false, reason: "File kosong atau hanya berisi judul kolom." };
  const map = mapHeaders(nonEmpty[0]);
  if (![...map.values()].includes("name")) return { ok: false, reason: "Kolom “Nama” tidak ditemukan di baris pertama." };

  // Baris contoh dari template diabaikan bila tidak diubah.
  const example = IMPORT_COLUMNS.map((c) => c.example);
  const rows = nonEmpty.slice(1).filter((r) => !example.every((ex, i) => (r[i] ?? "") === ex));
  return {
    ok: true,
    rows: rows.map((r) => {
      const out: GuestRowInput = { name: "" };
      map.forEach((key, idx) => {
        const v = (r[idx] ?? "").trim();
        (out as Record<string, string>)[key] = v;
      });
      return out;
    }),
  };
}

export async function buildImportTemplate() {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Digivit";
  const ws = wb.addWorksheet("Daftar Tamu");
  ws.columns = IMPORT_COLUMNS.map((c) => ({ header: c.header, key: c.key, width: c.width }));
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF14243A" } };
  ws.addRow(Object.fromEntries(IMPORT_COLUMNS.map((c) => [c.key, c.example])));
  ws.getColumn("phone").numFmt = "@";
  const info = wb.addWorksheet("Petunjuk");
  info.columns = [{ width: 100 }];
  [
    "Petunjuk pengisian daftar tamu Digivit",
    "1. Isi mulai baris ke-2 sheet “Daftar Tamu”. Baris contoh boleh dihapus atau ditimpa.",
    "2. Kolom Nama wajib. Isi No WhatsApp atau Email agar undangan bisa dikirim.",
    "3. Nomor boleh ditulis 0812…, +62812…, atau 62812…; sistem menyeragamkan ke format 62.",
    "4. Kategori bebas (mis. VIP, Keluarga). Kategori baru dibuat otomatis.",
    "5. Jumlah Pendamping diisi angka 0–20. Kosong = mengikuti pengaturan acara.",
  ].forEach((t, i) => {
    const row = info.addRow([t]);
    if (i === 0) row.font = { bold: true };
  });
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export type ExportRow = {
  name: string;
  institution: string;
  phone: string;
  email: string;
  category: string;
  source: string;
  rsvp: string;
  companions: number;
  delivery: string;
  attendance: string;
  checkedInAt: string;
  method: string;
};

export async function buildGuestWorkbook(meta: { eventName: string; dateLabel: string; venue: string; filterLabel: string }, rows: ExportRow[]) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Digivit";
  const ws = wb.addWorksheet("Laporan Tamu");
  ws.addRow([meta.eventName]).font = { bold: true, size: 14 };
  ws.addRow([`${meta.dateLabel} · ${meta.venue}`]);
  ws.addRow([`Filter: ${meta.filterLabel} · Diekspor ${new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB`]);
  ws.addRow([]);
  const header = ["No", "Nama", "Instansi", "No WhatsApp", "Email", "Kategori", "Sumber", "RSVP", "Pendamping (RSVP)", "Status Undangan", "Kehadiran", "Jam Check-in", "Metode"];
  const h = ws.addRow(header);
  h.font = { bold: true, color: { argb: "FFFFFFFF" } };
  h.eachCell((c) => (c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF14243A" } }));
  rows.forEach((r, i) => ws.addRow([i + 1, r.name, r.institution, r.phone, r.email, r.category, r.source, r.rsvp, r.companions, r.delivery, r.attendance, r.checkedInAt, r.method]));
  [5, 28, 24, 16, 24, 14, 11, 16, 10, 16, 16, 14, 14].forEach((w, i) => (ws.getColumn(i + 1).width = w));
  ws.views = [{ state: "frozen", ySplit: 5 }];
  ws.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5, column: header.length } };
  return Buffer.from(await wb.xlsx.writeBuffer());
}
