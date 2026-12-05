"use client";

import { useState } from "react";
import { CopyButton } from "@/components/admin/copy-button";
import { Radio } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { NOTICE_OPENINGS, NOTICE_OPENING_ORDER, earlyNoticeText } from "@/config/whatsapp";
import { setNoticeOpeningAction } from "@/lib/actions/send-queue";
import type { NoticeOpening } from "@/lib/domain/types";

/**
 * F-WAQ-61: admin memilih kalimat pembuka pemberitahuan awal per acara (Netral bawaan, Islami,
 * Formal). Klien melihat versi yang dipilih di halaman Teks Undangan.
 */
export function NoticeOpeningPicker({ eventId, value }: { eventId: string; value: NoticeOpening }) {
  const [current, setCurrent] = useState(value);
  const [busy, setBusy] = useState(false);

  async function pick(o: NoticeOpening) {
    if (o === current || busy) return;
    const prev = current;
    setCurrent(o);
    setBusy(true);
    const res = await setNoticeOpeningAction({ eventId, opening: o });
    setBusy(false);
    if (res.ok) notify.success(res.message);
    else {
      setCurrent(prev);
      notify.error(res.message);
    }
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-body-sm font-semibold text-fg">Pembuka pemberitahuan awal</legend>
      <p className="text-caption text-fg-muted">Pesan yang dikirim klien ke tamu/grup sebelum undangan, agar undangan tidak dikira penipuan. Klien melihat versi ini di portal.</p>
      <div className="flex flex-wrap gap-x-5">
        {NOTICE_OPENING_ORDER.map((o) => (
          <Radio key={o} name={`opening-${eventId}`} checked={current === o} disabled={busy} onChange={() => pick(o)} label={`${NOTICE_OPENINGS[o].label}${o === "neutral" ? " (bawaan)" : ""}`} />
        ))}
      </div>
      <p className="rounded-input bg-gray-50 p-3 text-body-sm text-fg-body">{earlyNoticeText(current)}</p>
      <div>
        <CopyButton value={earlyNoticeText(current)} label="Salin pemberitahuan" copiedMessage="Pemberitahuan disalin." />
      </div>
    </fieldset>
  );
}
