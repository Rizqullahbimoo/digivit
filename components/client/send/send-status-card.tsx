"use client";

import { MessageCircle, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { WaTextStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { clientCorrectPhoneAction } from "@/lib/actions/send-queue";
import type { WaTextStatus } from "@/lib/status";

type Status =
  | { hasQueue: false; waStatus: WaTextStatus }
  | {
      hasQueue: true;
      waStatus: WaTextStatus;
      summary: { total: number; pending: number; sent: number; failed: number; needsFix: number; opened: number; client: number };
      selfSend: boolean;
      corrections: { id: string; name: string; phone: string; reason: string }[];
    };

/**
 * C10: status undangan WhatsApp untuk klien. "Terkirim" = dikonfirmasi tim (bukan laporan WhatsApp);
 * "Sudah membuka" = tamu sudah RSVP atau check-in (pencatatan buka link menyusul di Tahap 5).
 */
export function SendStatusCard({ orderId, status, textEditable }: { orderId: string; status: Status; textEditable: boolean }) {
  return (
    <Card id="status-undangan" className="scroll-mt-20">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <MessageCircle aria-hidden className="size-5" /> Undangan WhatsApp
          <WaTextStatusBadge status={status.waStatus} />
        </CardTitle>
        <CardDescription>Undangan dikirim tim Digivit dari nomor WhatsApp Anda, satu per satu, agar tamu menerima pesan dari nomor yang mereka kenal.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Button asChild variant={textEditable ? "primary" : "secondary"}>
            <Link href={`/klien/pesanan/${orderId}/teks-undangan`}>{textEditable ? "Pilih / ubah teks undangan" : "Lihat teks undangan"}</Link>
          </Button>
          {status.hasQueue && status.selfSend ? (
            <Button asChild variant="secondary">
              <Link href={`/klien/pesanan/${orderId}/kirim`}>
                <Send aria-hidden /> Kirim sendiri dari HP
              </Link>
            </Button>
          ) : null}
        </div>
        {status.hasQueue ? (
          <>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Tile label="Terkirim" value={status.summary.sent} />
              <Tile label="Sudah membuka" value={status.summary.opened} />
              <Tile label="Belum dikirim" value={status.summary.pending} />
              <Tile label="Gagal / perlu perbaikan" value={status.summary.failed + status.summary.needsFix} />
            </dl>
            <p className="text-caption text-fg-muted">&quot;Terkirim&quot; berarti dikonfirmasi tim saat mengirim. &quot;Sudah membuka&quot; dihitung dari tamu yang sudah konfirmasi kehadiran atau check-in.</p>
            {status.corrections.length ? <Corrections orderId={orderId} rows={status.corrections} /> : null}
          </>
        ) : (
          <p className="text-body-sm text-fg-muted">Status per tamu tampil di sini setelah tim mulai mengirim.</p>
        )}
      </CardContent>
    </Card>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col rounded-input bg-gray-50 px-3 py-2">
      <dt className="text-caption text-fg-muted">{label}</dt>
      <dd className="text-h4 font-semibold tabular-nums text-fg">{value}</dd>
    </div>
  );
}

function Corrections({ orderId, rows }: { orderId: string; rows: { id: string; name: string; phone: string; reason: string }[] }) {
  return (
    <Banner tone="warning" title={`${rows.length} nomor perlu Anda perbaiki`}>
      <p>Tim kami akan mengirim ulang setelah nomor diperbaiki.</p>
      <ul className="mt-3 flex flex-col gap-3">
        {rows.map((r) => (
          <CorrectionRow key={r.id} orderId={orderId} row={r} />
        ))}
      </ul>
    </Banner>
  );
}

function CorrectionRow({ orderId, row }: { orderId: string; row: { id: string; name: string; phone: string; reason: string } }) {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <li className="flex flex-col gap-2 rounded-card border border-border bg-surface p-3 text-fg">
      <p className="text-body-sm">
        <span className="font-semibold">{row.name}</span> · {row.phone || "tanpa nomor"} · <span className="text-fg-muted">{row.reason}</span>
      </p>
      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const res = await clientCorrectPhoneAction({ orderId, recipientId: row.id, phone });
          setBusy(false);
          if (res.ok) notify.success(res.message);
          else {
            setError(res.fieldErrors?.phone ?? res.message);
            notify.error(res.message);
          }
        }}
      >
        <Field label={`Nomor WhatsApp baru untuk ${row.name}`} error={error} className="flex-1">
          <Input type="tel" inputMode="tel" placeholder="0812-3456-7890" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <Button type="submit" loading={busy} disabled={!phone.trim()}>
          Simpan
        </Button>
      </form>
    </li>
  );
}
