"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Radio } from "@/components/ui/field";
import { FAIL_REASONS } from "@/lib/domain/send-queue";
import type { FailReason } from "@/lib/domain/types";

/**
 * F-WAQ-15/16: konfirmasi hasil setelah operator menekan kirim di WhatsApp.
 * Gagal wajib memilih alasan; "Lainnya" wajib catatan.
 */
export function ConfirmControls({
  disabled,
  busy,
  failOpen,
  setFailOpen,
  onConfirm,
  shortcuts = false,
}: {
  disabled: boolean;
  busy: boolean;
  failOpen: boolean;
  setFailOpen: (v: boolean) => void;
  onConfirm: (outcome: "sent" | "failed", reason: FailReason | null, note: string) => void;
  shortcuts?: boolean;
}) {
  const [reason, setReason] = useState<FailReason | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();

  if (failOpen) {
    return (
      <fieldset className="flex flex-col gap-2 rounded-card border border-border p-3">
        <legend className="px-1 text-body-sm font-semibold text-fg">Alasan gagal</legend>
        {(Object.keys(FAIL_REASONS) as FailReason[]).map((k) => (
          <Radio key={k} name="fail-reason" checked={reason === k} onChange={() => setReason(k)} label={FAIL_REASONS[k]} />
        ))}
        {reason === "other" ? (
          <Field label="Catatan" required error={error}>
            <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Mis. tamu minta dikirim lewat email" />
          </Field>
        ) : null}
        {error && reason !== "other" ? <p className="text-caption text-danger-fg">{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="danger"
            loading={busy}
            onClick={() => {
              if (!reason) return setError("Pilih alasan gagal.");
              if (reason === "other" && note.trim().length < 3) return setError("Tulis catatan.");
              setError(undefined);
              onConfirm("failed", reason, note);
            }}
          >
            Simpan sebagai Gagal
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => setFailOpen(false)}>
            Batal
          </Button>
        </div>
      </fieldset>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="accent" disabled={disabled} loading={busy} onClick={() => onConfirm("sent", null, "")}>
        <Check aria-hidden />
        Terkirim{shortcuts ? <kbd className="ml-1 rounded bg-navy-900/10 px-1.5 text-caption">T</kbd> : null}
      </Button>
      <Button variant="secondary" disabled={disabled || busy} onClick={() => setFailOpen(true)}>
        <X aria-hidden />
        Gagal{shortcuts ? <kbd className="ml-1 rounded bg-navy-900/10 px-1.5 text-caption">G</kbd> : null}
      </Button>
    </div>
  );
}
