"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox, Field, Input, Radio, Select, Textarea } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { createOrder, type AdminOrderFormValues } from "@/lib/actions/admin";
import { computeDp } from "@/lib/domain/payments";
import { formatRupiah } from "@/lib/format";

type V = Required<Omit<AdminOrderFormValues, "termsConfirmed">> & { termsConfirmed: boolean };

const EMPTY: V = {
  clientMode: "new",
  clientId: "",
  clientName: "",
  clientPhone: "",
  clientEmail: "",
  clientInstitution: "",
  packageId: "",
  name: "",
  type: "wedding",
  timezone: "Asia/Jakarta",
  startsAtLocal: "",
  venueName: "",
  venueAddress: "",
  mapUrl: "",
  notes: "",
  templateId: "",
  dpMethod: "gateway",
  termsConfirmed: false,
};

/** F-ORD-09: form pesanan atas nama klien. Semua validasi diulang di server. */
export function OrderCreateForm({
  clients,
  packages,
  templates,
}: {
  clients: { id: string; label: string }[];
  packages: { id: string; name: string; price: number; maxInvites: number }[];
  templates: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [v, setV] = useState<V>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof V>(k: K, val: V[K]) => setV((s) => ({ ...s, [k]: val }));
  const pkg = packages.find((p) => p.id === v.packageId);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    // termsConfirmed dikirim apa adanya; server menolak bila belum dicentang.
    const res = await createOrder(v as AdminOrderFormValues);
    setBusy(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      notify.error(res.message);
      const first = Object.keys(res.fieldErrors ?? {})[0];
      if (first) document.getElementById(`ord-${first}`)?.focus();
      return;
    }
    notify.success(res.message);
    if (res.data?.orderId) router.push(`/admin/pesanan/${res.data.orderId}`);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Data Klien</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <fieldset className="flex flex-col sm:flex-row sm:gap-6">
            <legend className="sr-only">Jenis klien</legend>
            <Radio name="client-mode" checked={v.clientMode === "new"} onChange={() => set("clientMode", "new")} label="Klien baru" />
            <Radio name="client-mode" checked={v.clientMode === "existing"} onChange={() => set("clientMode", "existing")} label="Klien yang sudah ada" disabled={clients.length === 0} />
          </fieldset>
          {v.clientMode === "existing" ? (
            <Field label="Klien" required error={errors.clientId} id="ord-clientId">
              <Select value={v.clientId} onChange={(e) => set("clientId", e.target.value)}>
                <option value="">Pilih klien…</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Nama klien" required error={errors.clientName} id="ord-clientName">
                <Input value={v.clientName} onChange={(e) => set("clientName", e.target.value)} autoComplete="off" />
              </Field>
              <Field label="WhatsApp klien" required error={errors.clientPhone} id="ord-clientPhone">
                <Input type="tel" inputMode="tel" value={v.clientPhone} onChange={(e) => set("clientPhone", e.target.value)} placeholder="0812-3456-7890" autoComplete="off" />
              </Field>
              <Field label="Email" hint="Opsional" error={errors.clientEmail} id="ord-clientEmail" helper="Untuk mengirim invoice dan akses portal klien.">
                <Input type="email" inputMode="email" value={v.clientEmail} onChange={(e) => set("clientEmail", e.target.value)} autoComplete="off" />
              </Field>
              <Field label="Instansi" hint="Opsional" id="ord-clientInstitution">
                <Input value={v.clientInstitution} onChange={(e) => set("clientInstitution", e.target.value)} />
              </Field>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Paket & Template</CardTitle>
          <CardDescription>Harga paket berlabel DEMO sampai diputuskan founder.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Field
            label="Paket"
            required
            error={errors.packageId}
            id="ord-packageId"
            helper={
              pkg
                ? `Total ${formatRupiah(pkg.price)} · DP 50% ${formatRupiah(computeDp(pkg.price))} · maks. ${pkg.maxInvites.toLocaleString("id-ID")} undangan`
                : packages.length === 0
                  ? "Belum ada paket aktif. Tambahkan dulu di menu Paket."
                  : undefined
            }
          >
            <Select value={v.packageId} onChange={(e) => set("packageId", e.target.value)}>
              <option value="">Pilih paket…</option>
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {formatRupiah(p.price)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Template undangan" hint="Opsional" id="ord-templateId" helper="Bisa diganti saat menyiapkan undangan.">
            <Select value={v.templateId} onChange={(e) => set("templateId", e.target.value)}>
              <option value="">Belum dipilih</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Detail Acara</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Field label="Nama acara" required error={errors.name} id="ord-name" className="md:col-span-2">
            <Input value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="Contoh: Pernikahan Anisa & Bima" maxLength={120} />
          </Field>
          <Field label="Jenis acara" required id="ord-type">
            <Select value={v.type} onChange={(e) => set("type", e.target.value as V["type"])}>
              <option value="wedding">Pernikahan</option>
              <option value="formal">Acara resmi</option>
              <option value="other">Lainnya</option>
            </Select>
          </Field>
          <Field label="Zona waktu" required id="ord-timezone">
            <Select value={v.timezone} onChange={(e) => set("timezone", e.target.value as V["timezone"])}>
              <option value="Asia/Jakarta">WIB (Jakarta)</option>
              <option value="Asia/Makassar">WITA (Makassar)</option>
              <option value="Asia/Jayapura">WIT (Jayapura)</option>
            </Select>
          </Field>
          <Field label="Tanggal & jam acara" required error={errors.startsAtLocal} id="ord-startsAtLocal" helper="Pelunasan jatuh tempo H-1, batas akhir H+1.">
            <Input type="datetime-local" value={v.startsAtLocal} onChange={(e) => set("startsAtLocal", e.target.value)} />
          </Field>
          <Field label="Nama lokasi" required error={errors.venueName} id="ord-venueName">
            <Input value={v.venueName} onChange={(e) => set("venueName", e.target.value)} />
          </Field>
          <Field label="Alamat" hint="Opsional" id="ord-venueAddress">
            <Input value={v.venueAddress} onChange={(e) => set("venueAddress", e.target.value)} />
          </Field>
          <Field label="Link Google Maps" hint="Opsional" error={errors.mapUrl} id="ord-mapUrl">
            <Input type="url" inputMode="url" value={v.mapUrl} onChange={(e) => set("mapUrl", e.target.value)} placeholder="https://maps.google.com/…" />
          </Field>
          <Field label="Catatan klien" hint="Opsional" id="ord-notes" className="md:col-span-2">
            <Textarea rows={2} value={v.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pembayaran DP</CardTitle>
          <CardDescription>Status pembayaran hanya berubah lewat notifikasi Midtrans yang sah atau verifikasi bukti QRIS oleh admin.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <fieldset className="flex flex-col">
            <legend className="mb-1 text-body-sm font-semibold text-fg">Saluran pembayaran DP</legend>
            <Radio name="dp-method" checked={v.dpMethod === "gateway"} onChange={() => set("dpMethod", "gateway")} label="Midtrans" description="Klien membayar lewat link tagihan; terverifikasi otomatis." />
            <Radio name="dp-method" checked={v.dpMethod === "qris_static"} onChange={() => set("dpMethod", "qris_static")} label="QRIS statis" description="Klien membayar ke QRIS Digivit lalu mengunggah bukti; diverifikasi admin." />
          </fieldset>
          <div id="ord-termsConfirmed" tabIndex={-1} className="rounded-card border border-border p-3 focus:outline-none">
            <Checkbox
              checked={v.termsConfirmed}
              onChange={(e) => set("termsConfirmed", e.target.checked)}
              label="Klien sudah menyetujui syarat layanan"
              description="Termasuk: DP 50% tidak dikembalikan bila klien membatalkan, dan hasil buku tamu ditahan sampai lunas."
              aria-invalid={Boolean(errors.termsConfirmed)}
            />
            {errors.termsConfirmed ? (
              <p role="alert" className="mt-1 text-caption text-danger-fg">
                {errors.termsConfirmed}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col-reverse gap-2 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur sm:mx-0 sm:flex-row sm:justify-end sm:rounded-card sm:border">
        <Button type="button" variant="secondary" onClick={() => router.back()} disabled={busy}>
          Batal
        </Button>
        <Button type="submit" loading={busy} loadingText="Menyimpan…">
          Buat Pesanan & Terbitkan Tagihan DP
        </Button>
      </div>
    </form>
  );
}
