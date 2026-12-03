"use client";

import { UserPlus, UserPen } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { addGuest, updateGuest } from "@/lib/actions/admin";
import type { GuestRow } from "@/lib/data/repo";
import { formatPhone } from "@/lib/domain/phone";
import type { GuestCategory } from "@/lib/domain/types";

type V = { name: string; institution: string; phone: string; email: string; categoryId: string; maxCompanions: number; notes: string };

export function GuestFormDialog({
  eventId,
  guest,
  open,
  onOpenChange,
  categories,
  defaultCompanions,
}: {
  eventId: string;
  guest: GuestRow | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  categories: GuestCategory[];
  defaultCompanions: number;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader icon={guest ? <UserPen /> : <UserPlus />}>
          <DialogTitle>{guest ? "Edit data tamu" : "Tambah tamu"}</DialogTitle>
          <DialogDescription>
            {guest ? "Kode undangan tidak berubah saat data diedit." : "Kode unik dan QR dibuat otomatis setelah disimpan. Isi WhatsApp atau email agar undangan bisa dikirim."}
          </DialogDescription>
        </DialogHeader>
        {/* Isi dialog di-mount ulang setiap dibuka (Radix melepas konten saat tertutup), jadi state form selalu segar. */}
        <GuestFormBody key={guest?.id ?? "new"} eventId={eventId} guest={guest} categories={categories} defaultCompanions={defaultCompanions} busy={busy} setBusy={setBusy} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function initialValues(guest: GuestRow | null, defaultCompanions: number): V {
  return guest
    ? {
        name: guest.name,
        institution: guest.institution ?? "",
        phone: guest.phone ? formatPhone(guest.phone) : "",
        email: guest.email ?? "",
        categoryId: guest.categoryId ?? "",
        maxCompanions: guest.maxCompanions,
        notes: guest.notes ?? "",
      }
    : { name: "", institution: "", phone: "", email: "", categoryId: "", maxCompanions: defaultCompanions, notes: "" };
}

function GuestFormBody({
  eventId,
  guest,
  categories,
  defaultCompanions,
  busy,
  setBusy,
  onDone,
}: {
  eventId: string;
  guest: GuestRow | null;
  categories: GuestCategory[];
  defaultCompanions: number;
  busy: boolean;
  setBusy: (b: boolean) => void;
  onDone: () => void;
}) {
  const [v, setV] = useState<V>(() => initialValues(guest, defaultCompanions));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof V>(k: K, val: V[K]) => setV((s) => ({ ...s, [k]: val }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = guest ? await updateGuest(guest.id, v) : await addGuest(eventId, v);
    setBusy(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      notify.error(res.message);
      return;
    }
    notify.success(res.message);
    if (guest) onDone();
    else {
      // Tetap terbuka untuk menambah tamu berikutnya dengan cepat.
      setV({ ...initialValues(null, defaultCompanions), categoryId: v.categoryId });
      setErrors({});
      document.getElementById("guest-name")?.focus();
    }
  }

  return (
    <>
        <form id="guest-form" onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nama tamu" required error={errors.name} id="guest-name" className="sm:col-span-2">
            <Input value={v.name} onChange={(e) => set("name", e.target.value)} autoComplete="off" maxLength={120} />
          </Field>
          <Field label="Instansi" hint="Opsional" error={errors.institution}>
            <Input value={v.institution} onChange={(e) => set("institution", e.target.value)} maxLength={120} />
          </Field>
          <Field label="Kategori" hint="Opsional">
            <Select value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              <option value="">Tanpa kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Nomor WhatsApp" hint="Opsional" error={errors.phone} helper="Contoh: 0812-3456-7890">
            <Input type="tel" inputMode="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="off" />
          </Field>
          <Field label="Email" hint="Opsional" error={errors.email}>
            <Input type="email" inputMode="email" value={v.email} onChange={(e) => set("email", e.target.value)} autoComplete="off" />
          </Field>
          <Field label="Maks. pendamping" required error={errors.maxCompanions}>
            <Input type="number" inputMode="numeric" min={0} max={20} value={v.maxCompanions} onChange={(e) => set("maxCompanions", Number(e.target.value))} />
          </Field>
          <Field label="Catatan" hint="Opsional" className="sm:col-span-2">
            <Textarea rows={2} value={v.notes} onChange={(e) => set("notes", e.target.value)} maxLength={500} />
          </Field>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" disabled={busy}>
              {guest ? "Batal" : "Selesai"}
            </Button>
          </DialogClose>
          <Button type="submit" form="guest-form" loading={busy} loadingText="Menyimpan…">
            {guest ? "Simpan Perubahan" : "Simpan Tamu"}
          </Button>
        </DialogFooter>
    </>
  );
}
