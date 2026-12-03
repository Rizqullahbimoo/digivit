"use client";

import { useState, type ReactNode } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/domain/types";

/**
 * Dialog konfirmasi aksi dengan catatan opsional/wajib.
 * Hasil server action ditampilkan sebagai toast; galat validasi ditampilkan di field.
 */
export function ActionDialog<T>({
  trigger,
  title,
  description,
  icon,
  confirmLabel,
  loadingLabel,
  confirmVariant = "primary",
  note,
  children,
  onSubmit,
  onSuccess,
  open: openProp,
  onOpenChange,
}: {
  /** Tombol pembuka. Kosongkan bila dialog dikendalikan lewat `open`. */
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description: ReactNode;
  icon?: ReactNode;
  confirmLabel: string;
  loadingLabel?: string;
  confirmVariant?: ButtonProps["variant"];
  note?: { label: string; required: boolean; placeholder?: string; helper?: string };
  children?: ReactNode;
  onSubmit: (note: string) => Promise<ActionResult<T>>;
  onSuccess?: (result: ActionResult<T> & { ok: true }) => void;
}) {
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const setOpen = (o: boolean) => {
    setOpenState(o);
    onOpenChange?.(o);
  };
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();

  async function submit() {
    if (note?.required && value.trim().length < 5) {
      setError(`${note.label} wajib diisi (minimal 5 karakter).`);
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const res = await onSubmit(value.trim());
      if (res.ok) {
        notify.success(res.message);
        setOpen(false);
        setValue("");
        onSuccess?.(res);
      } else {
        setError(res.message);
        notify.error(res.message);
      }
    } catch {
      notify.error("Gagal menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (busy) return;
        setOpen(o);
        if (!o) setError(undefined);
      }}
    >
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent hideClose={busy}>
        <DialogHeader icon={icon}>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        {note ? (
          <Field label={note.label} required={note.required} error={error} helper={note.helper}>
            <Textarea value={value} onChange={(e) => setValue(e.target.value)} placeholder={note.placeholder} maxLength={1000} />
          </Field>
        ) : error ? (
          <p role="alert" className="text-body-sm text-danger-fg">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" disabled={busy}>
              Batal
            </Button>
          </DialogClose>
          <Button variant={confirmVariant} loading={busy} loadingText={loadingLabel} onClick={submit}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
