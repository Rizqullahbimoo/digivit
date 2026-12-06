"use client";

import { Check, Minus, Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { submitRsvpAction } from "@/lib/actions/guest";
import { RSVP_MESSAGE_MAX } from "@/lib/domain/invitation";
import { cn } from "@/lib/utils";
import { invBtnOutline, invBtnPrimary } from "./ui";
import type { InvitationView } from "./view";

type Rsvp = NonNullable<InvitationView["rsvp"]>;

/**
 * RSVP (F-RSV-01..03, 9.7): Hadir / Tidak Hadir, pendamping (≤ kuota), pesan opsional untuk
 * penyelenggara (hanya dilihat klien & admin). Pada pratinjau tidak ada yang dikirim.
 */
export function RsvpForm({ rsvp, preview, className }: { rsvp: Rsvp; preview: boolean; className?: string }) {
  const uid = useId();
  const [status, setStatus] = useState<"attending" | "not_attending" | null>(rsvp.current?.status === "attending" || rsvp.current?.status === "not_attending" ? rsvp.current.status : null);
  const [companions, setCompanions] = useState(rsvp.current?.companions ?? 0);
  const [message, setMessage] = useState(rsvp.current?.message ?? "");
  const [editing, setEditing] = useState(!rsvp.current);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const max = rsvp.maxCompanions;

  if (!rsvp.open && !preview) {
    return (
      <div className={cn("flex flex-col items-center gap-2 text-center", className)}>
        <p className="font-semibold">Batas konfirmasi kehadiran sudah lewat.</p>
        {rsvp.current ? <p>Konfirmasi Anda: {rsvp.current.status === "attending" ? `Hadir${rsvp.current.companions ? ` + ${rsvp.current.companions} pendamping` : ""}` : "Tidak hadir"}.</p> : null}
        <p className="text-[0.9375rem]">QR masuk Anda tetap berlaku di bawah.</p>
      </div>
    );
  }

  if (!editing && rsvp.current) {
    return (
      <div className={cn("flex flex-col items-center gap-3 text-center", className)} role="status">
        <span className="flex size-12 items-center justify-center rounded-full bg-(--inv-primary) text-(--inv-on-primary)">
          <Check aria-hidden className="size-6" />
        </span>
        <p className="text-[1.0625rem] font-semibold">
          {rsvp.current.status === "attending" ? `Anda akan hadir${rsvp.current.companions ? ` bersama ${rsvp.current.companions} pendamping` : ""}.` : "Anda tidak dapat hadir."}
        </p>
        {note ? <p>{note.text}</p> : null}
        {rsvp.deadline ? <p className="text-[0.9375rem]">Masih bisa diubah sampai {rsvp.deadline}.</p> : null}
        <button type="button" className={invBtnOutline} onClick={() => (setEditing(true), setNote(null))}>
          Ubah konfirmasi
        </button>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!status) return setNote({ tone: "error", text: "Pilih Hadir atau Tidak Hadir." });
    if (preview) return setNote({ tone: "ok", text: "Pratinjau: konfirmasi tidak dikirim." });
    if (!rsvp.code) return;
    setBusy(true);
    const res = await submitRsvpAction({ code: rsvp.code, status, companions: status === "attending" ? companions : 0, message });
    setBusy(false);
    if (!res.ok) return setNote({ tone: "error", text: Object.values(res.fieldErrors ?? {})[0] ?? res.message });
    setNote({ tone: "ok", text: res.message });
    setEditing(false);
  }

  const choice = (v: "attending" | "not_attending", label: string, Icon: typeof Check) => (
    <label
      className={cn(
        "flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-(--inv-radius) border px-3 text-[0.9375rem] font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
        status === v ? "border-(--inv-primary) bg-(--inv-primary) text-(--inv-on-primary)" : "border-(--inv-primary)/40 bg-(--inv-bg) text-(--inv-ink) hover:border-(--inv-primary)",
      )}
    >
      <input type="radio" name={`${uid}-st`} value={v} checked={status === v} onChange={() => setStatus(v)} className="sr-only" />
      <Icon aria-hidden className="size-[18px]" />
      {label}
    </label>
  );

  return (
    <form onSubmit={submit} className={cn("flex flex-col gap-4", className)} noValidate>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[0.9375rem] font-semibold">Apakah Anda akan hadir?</legend>
        <div className="flex gap-2">
          {choice("attending", "Hadir", Check)}
          {choice("not_attending", "Tidak Hadir", X)}
        </div>
      </fieldset>
      {status === "attending" && max > 0 ? (
        <div className="flex flex-col gap-2">
          <span id={`${uid}-cmp`} className="text-[0.9375rem] font-semibold">
            Jumlah pendamping <span className="font-normal">(maks. {max})</span>
          </span>
          <div className="flex items-center gap-3" role="group" aria-labelledby={`${uid}-cmp`}>
            <button type="button" aria-label="Kurangi pendamping" className={cn(invBtnOutline, "w-11 px-0")} disabled={companions <= 0} onClick={() => setCompanions((c) => Math.max(0, c - 1))}>
              <Minus aria-hidden />
            </button>
            <output aria-live="polite" className="min-w-8 text-center text-[1.25rem] font-semibold tabular-nums">
              {companions}
            </output>
            <button type="button" aria-label="Tambah pendamping" className={cn(invBtnOutline, "w-11 px-0")} disabled={companions >= max} onClick={() => setCompanions((c) => Math.min(max, c + 1))}>
              <Plus aria-hidden />
            </button>
          </div>
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-msg`} className="text-[0.9375rem] font-semibold">
          Pesan untuk penyelenggara <span className="font-normal">(opsional)</span>
        </label>
        <textarea
          id={`${uid}-msg`}
          rows={3}
          maxLength={RSVP_MESSAGE_MAX}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded-(--inv-radius) border border-(--inv-primary)/40 bg-(--inv-bg) px-3 py-2.5 text-base text-(--inv-ink) placeholder:text-(--inv-ink)/60 focus-visible:border-(--inv-primary)"
          placeholder="Ucapan atau doa"
        />
        <span className="text-right text-[0.8125rem] tabular-nums">
          {message.length}/{RSVP_MESSAGE_MAX} · hanya dibaca penyelenggara
        </span>
      </div>
      {note ? (
        <p role={note.tone === "error" ? "alert" : "status"} className={cn("text-[0.9375rem] font-semibold", note.tone === "error" && "underline decoration-2 underline-offset-4")}>
          {note.text}
        </p>
      ) : null}
      <button type="submit" className={invBtnPrimary} disabled={busy}>
        {busy ? "Mengirim…" : "Kirim Konfirmasi"}
      </button>
      {rsvp.deadline ? <p className="text-center text-[0.875rem]">Mohon konfirmasi sebelum {rsvp.deadline}.</p> : null}
    </form>
  );
}
