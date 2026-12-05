"use client";

import { FileSignature } from "lucide-react";
import { useState } from "react";
import { ActionDialog } from "@/components/admin/action-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { WA_CLAUSE_IS_DRAFT, WA_CLAUSE_POINTS, WA_CLAUSE_TITLE } from "@/config/whatsapp";
import { recordWaClauseAction } from "@/lib/actions/send-queue";
import { WA_CLAUSE_VIA, type WaClauseState } from "@/lib/domain/send-queue";
import type { WaClauseVia } from "@/lib/domain/types";
import { formatDate, formatTime, type EventTimezone } from "@/lib/format";

/**
 * Persetujuan klausul pengiriman WhatsApp (7.4, DRAF). Klien menyetujui di form pemesanan; untuk
 * pesanan lama/dibuat admin, admin mencatat persetujuan yang diberikan di luar portal
 * (keputusan founder 2026-12-05). Tidak pernah diisi mundur otomatis.
 */
export function WaClauseRecordCard({ orderId, clause, tz, todayKey }: { orderId: string; clause: WaClauseState; tz: EventTimezone; todayKey: string }) {
  const [via, setVia] = useState<WaClauseVia | "">("");
  const [agreedOn, setAgreedOn] = useState(todayKey);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const at = (iso: string) => `${formatDate(new Date(iso), tz)}, ${formatTime(new Date(iso), tz)}`;

  return (
    <Card id="klausul-wa" className="scroll-mt-20">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle className="flex flex-wrap items-center gap-2">
            <FileSignature aria-hidden className="size-5" /> {WA_CLAUSE_TITLE}
            {WA_CLAUSE_IS_DRAFT ? <Badge tone="warning">Draf, menunggu tinjauan hukum</Badge> : null}
          </CardTitle>
          <CardDescription>
            {clause.kind === "portal"
              ? `Disetujui klien lewat portal saat memesan, ${at(clause.at)}.`
              : clause.kind === "recorded"
                ? `Disetujui klien lewat ${WA_CLAUSE_VIA[clause.record.via]} pada ${formatDate(new Date(`${clause.record.agreedOn}T12:00:00Z`), tz)}. Dicatat oleh ${clause.record.recordedBy}, ${at(clause.record.recordedAt)}.`
                : "Belum ada catatan persetujuan."}
          </CardDescription>
        </div>
        {clause.kind === "none" ? (
          <ActionDialog
            trigger={<Button variant="secondary">Catat persetujuan</Button>}
            title="Catat persetujuan klausul"
            description="Untuk persetujuan yang diberikan klien di luar portal. Catatan ini tidak bisa diubah setelah disimpan dan tercatat di log aktivitas."
            confirmLabel="Simpan catatan"
            onSubmit={async () => {
              const res = await recordWaClauseAction({ orderId, via, agreedOn, note });
              setErrors(res.ok ? {} : (res.fieldErrors ?? {}));
              return res;
            }}
          >
            <div className="flex flex-col gap-3">
              <Field label="Disetujui lewat" required error={errors.via}>
                <Select value={via} onChange={(e) => setVia(e.target.value as WaClauseVia | "")}>
                  <option value="">Pilih…</option>
                  {(Object.keys(WA_CLAUSE_VIA) as WaClauseVia[]).map((k) => (
                    <option key={k} value={k}>
                      {WA_CLAUSE_VIA[k]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Tanggal persetujuan" required error={errors.agreedOn}>
                <Input type="date" value={agreedOn} max={todayKey} onChange={(e) => setAgreedOn(e.target.value)} />
              </Field>
              <Field label="Catatan" required error={errors.note} helper="Mis. siapa yang menyetujui dan buktinya (tangkapan layar chat, notulen rapat).">
                <Textarea rows={3} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
              </Field>
            </div>
          </ActionDialog>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {clause.kind === "recorded" ? <p className="rounded-input bg-gray-50 p-3 text-body-sm text-fg-body">{clause.record.note}</p> : null}
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-body-sm font-semibold text-fg">Lihat isi klausul</summary>
          <ol className="mt-1 flex list-decimal flex-col gap-1 pl-5 text-body-sm text-fg-body">
            {WA_CLAUSE_POINTS.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
        </details>
        {WA_CLAUSE_IS_DRAFT ? <p className="text-caption text-fg-muted">Isi klausul masih draf. Minta penasihat hukum meninjau sebelum dipakai untuk klien nyata.</p> : null}
      </CardContent>
    </Card>
  );
}
