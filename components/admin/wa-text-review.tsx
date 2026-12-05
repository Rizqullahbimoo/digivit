"use client";

import { Check, Lock, MessageSquareText, PenLine } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ActionDialog } from "@/components/admin/action-dialog";
import { TextIssues } from "@/components/send/text-issues";
import { WaTextStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { reviewWaTextAction } from "@/lib/actions/send-queue";
import { validateMessageText, type TextIssue } from "@/lib/domain/send-queue";
import type { NoticeOpening, OrderWaText } from "@/lib/domain/types";
import { NoticeOpeningPicker } from "./send-queue/notice-opening";

/**
 * A16: teks undangan WhatsApp pilihan klien. Admin bisa menyunting lalu menyetujui (mengunci),
 * atau meminta perubahan. Setelah dikunci, perubahan lewat Antrian Kirim (dengan alasan).
 */
export function WaTextReview({
  orderId,
  eventId,
  wa,
  templateTitle,
  sample,
  appHost,
  noticeOpening,
}: {
  orderId: string;
  eventId: string | null;
  wa: OrderWaText;
  templateTitle: string | null;
  sample: string;
  appHost: string;
  noticeOpening: NoticeOpening | null;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(wa.text);
  const issues: TextIssue[] = validateMessageText(text, appHost);
  const locked = wa.status === "approved";

  return (
    <Card id="teks-wa" className="scroll-mt-20">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle className="flex flex-wrap items-center gap-2">
            <MessageSquareText aria-hidden className="size-5" /> Teks Undangan WhatsApp
            <WaTextStatusBadge status={wa.status} />
          </CardTitle>
          <CardDescription>
            {templateTitle ? `Dari teks bawaan "${templateTitle}".` : wa.text ? "Teks ditulis klien." : "Teks yang dipakai tim saat mengirim undangan dari nomor klien."}
          </CardDescription>
        </div>
        {locked && eventId ? (
          <Button asChild variant="secondary" size="sm">
            <Link href={`/admin/acara/${eventId}/antrian`}>Buka Antrian Kirim</Link>
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {wa.status === "none" ? <p className="text-body-sm text-fg-muted">Klien belum memilih teks. Klien memilih dari portal setelah acara dibuat.</p> : null}
        {wa.status === "changes_requested" && wa.note ? (
          <Banner tone="warning" title="Perubahan diminta">
            {wa.note}
          </Banner>
        ) : null}
        {wa.text ? (
          editing && !locked ? (
            <>
              <Field label="Teks (boleh disunting admin sebelum disetujui)" hint={`${text.length} karakter`}>
                <Textarea rows={12} value={text} onChange={(e) => setText(e.target.value)} />
              </Field>
              <TextIssues issues={issues} />
            </>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <p className="mb-1 text-caption font-semibold text-fg-muted">Teks dengan variabel</p>
                <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-input bg-gray-50 p-3 font-sans text-body-sm text-fg-body">{wa.text}</pre>
              </div>
              <div>
                <p className="mb-1 text-caption font-semibold text-fg-muted">Contoh untuk tamu pertama</p>
                <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-input border border-border p-3 font-sans text-body-sm text-fg-body">{sample}</pre>
              </div>
            </div>
          )
        ) : null}
        {locked ? (
          <p className="flex items-center gap-1.5 text-caption text-fg-muted">
            <Lock aria-hidden className="size-3.5" /> Dikunci oleh {wa.approvedBy}. Ubah lewat Antrian Kirim dengan alasan.
          </p>
        ) : wa.text && eventId ? (
          <div className="flex flex-wrap gap-2">
            <ActionDialog
              trigger={
                <Button disabled={editing && issues.some((i) => i.level === "error")}>
                  <Check aria-hidden /> Setujui & kunci
                </Button>
              }
              title="Setujui teks undangan"
              description="Teks dikunci dan dipakai untuk Antrian Kirim. Perubahan setelah ini wajib disertai alasan."
              confirmLabel="Setujui"
              onSubmit={() => reviewWaTextAction({ orderId, decision: "approve", note: "", text: editing ? text : null })}
              onSuccess={() => setEditing(false)}
            />
            {!editing ? (
              <Button variant="secondary" onClick={() => setEditing(true)}>
                <PenLine aria-hidden /> Sunting
              </Button>
            ) : (
              <Button variant="tertiary" onClick={() => (setEditing(false), setText(wa.text))}>
                Batal sunting
              </Button>
            )}
            <ActionDialog
              trigger={<Button variant="tertiary">Minta perubahan</Button>}
              title="Minta perubahan teks"
              description="Klien melihat catatan ini di portal dan bisa mengirim ulang teksnya."
              confirmLabel="Kirim ke klien"
              note={{ label: "Catatan untuk klien", required: true }}
              onSubmit={(note) => reviewWaTextAction({ orderId, decision: "request_changes", note, text: null })}
            />
          </div>
        ) : null}
        {eventId && noticeOpening ? (
          <div className="border-t border-border pt-4">
            <NoticeOpeningPicker eventId={eventId} value={noticeOpening} />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
