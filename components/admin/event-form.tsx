"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { createEvent, updateEvent, type EventFormValues } from "@/lib/actions/admin";

type Values = {
  name: string;
  type: "wedding" | "formal" | "other";
  timezone: "Asia/Jakarta" | "Asia/Makassar" | "Asia/Jayapura";
  startsAtLocal: string;
  endsAtLocal: string;
  venueName: string;
  venueAddress: string;
  mapUrl: string;
  clientName: string;
  clientContact: string;
  defaultCompanions: number;
  walkinPhotoRequired: boolean;
  selfWalkinEnabled: boolean;
};

export const EMPTY_EVENT: Values = {
  name: "",
  type: "wedding",
  timezone: "Asia/Jakarta",
  startsAtLocal: "",
  endsAtLocal: "",
  venueName: "",
  venueAddress: "",
  mapUrl: "",
  clientName: "",
  clientContact: "",
  defaultCompanions: 1,
  walkinPhotoRequired: false,
  selfWalkinEnabled: true,
};

/** Form acara (PRD A3, F-EVT-01/03). Dipakai untuk buat & edit. */
export function EventForm({ eventId, initial, fromOrder = false }: { eventId?: string; initial: Values; fromOrder?: boolean }) {
  const router = useRouter();
  const [v, setV] = useState<Values>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((s) => ({ ...s, [k]: val }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const payload: EventFormValues = { ...v };
    const res = eventId ? await updateEvent(eventId, payload) : await createEvent(payload);
    setBusy(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      notify.error(res.message);
      const first = Object.keys(res.fieldErrors ?? {})[0];
      if (first) document.getElementById(`ev-${first}`)?.focus();
      return;
    }
    setErrors({});
    notify.success(res.message);
    if (!eventId && res.data && "eventId" in res.data) router.push(`/admin/acara/${res.data.eventId}/tamu`);
    else router.push(`/admin/acara/${eventId}`);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Detail Acara</CardTitle>
          {fromOrder ? <CardDescription>Acara ini berasal dari pesanan. Perubahan di sini tidak mengubah data pesanan.</CardDescription> : null}
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Field label="Nama acara" required error={errors.name} id="ev-name" className="md:col-span-2">
            <Input value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="Contoh: Pernikahan Anisa & Bima" maxLength={120} />
          </Field>
          <Field label="Jenis acara" required id="ev-type">
            <Select value={v.type} onChange={(e) => set("type", e.target.value as Values["type"])}>
              <option value="wedding">Pernikahan</option>
              <option value="formal">Acara resmi</option>
              <option value="other">Lainnya</option>
            </Select>
          </Field>
          <Field label="Zona waktu" required id="ev-timezone" helper="Jam di undangan dan laporan mengikuti zona ini.">
            <Select value={v.timezone} onChange={(e) => set("timezone", e.target.value as Values["timezone"])}>
              <option value="Asia/Jakarta">WIB (Jakarta)</option>
              <option value="Asia/Makassar">WITA (Makassar)</option>
              <option value="Asia/Jayapura">WIT (Jayapura)</option>
            </Select>
          </Field>
          <Field label="Mulai" required error={errors.startsAtLocal} id="ev-startsAtLocal">
            <Input type="datetime-local" value={v.startsAtLocal} onChange={(e) => set("startsAtLocal", e.target.value)} />
          </Field>
          <Field label="Selesai" hint="Opsional" error={errors.endsAtLocal} id="ev-endsAtLocal">
            <Input type="datetime-local" value={v.endsAtLocal} min={v.startsAtLocal || undefined} onChange={(e) => set("endsAtLocal", e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lokasi</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Field label="Nama lokasi" required error={errors.venueName} id="ev-venueName">
            <Input value={v.venueName} onChange={(e) => set("venueName", e.target.value)} placeholder="Contoh: Gedung Serbaguna" />
          </Field>
          <Field label="Link Google Maps" hint="Opsional" error={errors.mapUrl} id="ev-mapUrl">
            <Input type="url" inputMode="url" value={v.mapUrl} onChange={(e) => set("mapUrl", e.target.value)} placeholder="https://maps.google.com/…" />
          </Field>
          <Field label="Alamat" hint="Opsional" error={errors.venueAddress} id="ev-venueAddress" className="md:col-span-2">
            <Textarea rows={2} value={v.venueAddress} onChange={(e) => set("venueAddress", e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Klien</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Field label="Nama klien" required error={errors.clientName} id="ev-clientName">
            <Input value={v.clientName} onChange={(e) => set("clientName", e.target.value)} />
          </Field>
          <Field label="WhatsApp klien" hint="Opsional" error={errors.clientContact} id="ev-clientContact">
            <Input type="tel" inputMode="tel" autoComplete="off" value={v.clientContact} onChange={(e) => set("clientContact", e.target.value)} placeholder="0812-3456-7890" />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pengaturan Acara</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Field label="Kuota pendamping default" required error={errors.defaultCompanions} id="ev-defaultCompanions" helper="Dipakai saat tamu ditambahkan tanpa jumlah pendamping.">
            <Input type="number" inputMode="numeric" min={0} max={10} value={v.defaultCompanions} onChange={(e) => set("defaultCompanions", Number(e.target.value))} />
          </Field>
          <div className="flex flex-col">
            <Checkbox checked={v.selfWalkinEnabled} onChange={(e) => set("selfWalkinEnabled", e.target.checked)} label="Aktifkan form walk-in mandiri" description="Tamu tanpa undangan bisa mengisi form lewat QR di meja tamu." />
            <Checkbox checked={v.walkinPhotoRequired} onChange={(e) => set("walkinPhotoRequired", e.target.checked)} label="Wajibkan foto selfie walk-in" description="Bila tidak dicentang, foto bersifat opsional." />
          </div>
        </CardContent>
      </Card>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col-reverse gap-2 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur sm:mx-0 sm:flex-row sm:justify-end sm:rounded-card sm:border">
        <Button type="button" variant="secondary" onClick={() => router.back()} disabled={busy}>
          Batal
        </Button>
        <Button type="submit" loading={busy} loadingText="Menyimpan…">
          {eventId ? "Simpan Perubahan" : "Buat Acara"}
        </Button>
      </div>
    </form>
  );
}
