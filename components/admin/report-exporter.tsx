"use client";

import { FileSpreadsheet, FileText } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { NO_GUEST_FILTERS, type GuestFilters } from "@/lib/domain/guest-filter";
import type { GuestCategory } from "@/lib/domain/types";

export function ReportExporter({ eventId, categories }: { eventId: string; categories: GuestCategory[] }) {
  const [f, setF] = useState<GuestFilters>(NO_GUEST_FILTERS);
  const set = (k: keyof GuestFilters, v: string) => setF((s) => ({ ...s, [k]: v }));
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v && v !== "all")).toString();
  const href = (format: string) => `/api/admin/acara/${eventId}/ekspor?format=${format}${qs ? `&${qs}` : ""}`;
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Kategori">
          <Select value={f.category} onChange={(e) => set("category", e.target.value)}>
            <option value="all">Semua</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="none">Tanpa kategori</option>
          </Select>
        </Field>
        <Field label="Status kehadiran">
          <Select value={f.attendance} onChange={(e) => set("attendance", e.target.value)}>
            <option value="all">Semua</option>
            <option value="present">Sudah hadir</option>
            <option value="absent">Belum hadir</option>
          </Select>
        </Field>
        <Field label="Sumber">
          <Select value={f.source} onChange={(e) => set("source", e.target.value)}>
            <option value="all">Undangan & walk-in</option>
            <option value="invited">Undangan</option>
            <option value="walkin">Walk-in</option>
          </Select>
        </Field>
        <Field label="RSVP">
          <Select value={f.rsvp} onChange={(e) => set("rsvp", e.target.value)}>
            <option value="all">Semua</option>
            <option value="attending">Hadir</option>
            <option value="not_attending">Tidak hadir</option>
            <option value="pending">Belum merespons</option>
          </Select>
        </Field>
        <Field label="Hadir dari jam">
          <Input type="time" value={f.from} onChange={(e) => set("from", e.target.value)} />
        </Field>
        <Field label="Sampai jam">
          <Input type="time" value={f.to} onChange={(e) => set("to", e.target.value)} />
        </Field>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild>
          <a href={href("xlsx")} download>
            <FileSpreadsheet />
            Unduh Excel
          </a>
        </Button>
        <Button asChild variant="secondary">
          <a href={href("pdf")} download>
            <FileText />
            Unduh PDF
          </a>
        </Button>
      </div>
      <p className="text-caption text-fg-muted">Foto selfie walk-in di PDF (P1) ditambahkan setelah penyimpanan foto tersedia.</p>
    </div>
  );
}
