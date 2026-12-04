"use client";

import { DatabaseZap, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { resetDemoData, saveSettings } from "@/lib/actions/admin";
import type { VendorSettings } from "@/lib/domain/types";
import { ActionDialog } from "./action-dialog";

export function SettingsForm({ initial, integrations }: { initial: VendorSettings; integrations: { name: string; value: string }[] }) {
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof VendorSettings>(k: K, val: VendorSettings[K]) => setV((s) => ({ ...s, [k]: val }));
  const setBank = (i: number, k: "bank" | "number" | "holder", val: string) => set("bankAccounts", v.bankAccounts.map((b, j) => (j === i ? { ...b, [k]: val } : b)));

  return (
    <div className="flex flex-col gap-6">
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const r = await saveSettings(v);
          setBusy(false);
          if (!r.ok) {
            setErrors(r.fieldErrors ?? {});
            notify.error(r.message);
            return;
          }
          setErrors({});
          notify.success(r.message);
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Profil & Vendor</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Field label="Nama admin" required error={errors.adminName}>
              <Input value={v.adminName} onChange={(e) => set("adminName", e.target.value)} autoComplete="name" />
            </Field>
            <Field label="Email login" required error={errors.adminEmail} helper="Ganti kata sandi tersedia setelah login tersambung.">
              <Input type="email" value={v.adminEmail} onChange={(e) => set("adminEmail", e.target.value)} autoComplete="email" />
            </Field>
            <Field label="Nama vendor" required error={errors.vendorName}>
              <Input value={v.vendorName} onChange={(e) => set("vendorName", e.target.value)} />
            </Field>
            <Field label="WhatsApp kontak vendor" required error={errors.contactWhatsapp} helper="Ditampilkan ke tamu & klien di halaman bantuan.">
              <Input type="tel" inputMode="tel" value={v.contactWhatsapp} onChange={(e) => set("contactWhatsapp", e.target.value)} />
            </Field>
            <Field label="Alamat usaha" hint="Opsional" error={errors.vendorAddress} helper="Dicantumkan di invoice." className="md:col-span-2">
              <Input value={v.vendorAddress} onChange={(e) => set("vendorAddress", e.target.value)} autoComplete="street-address" />
            </Field>
            <Field label="NPWP" hint="Opsional" error={errors.vendorNpwp} helper="Kosongkan bila usaha belum PKP. Bila diisi, tampil di invoice.">
              <Input inputMode="numeric" value={v.vendorNpwp} onChange={(e) => set("vendorNpwp", e.target.value)} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Informasi Pembayaran</CardTitle>
            <CardDescription>Ditampilkan di tagihan dan invoice. Gambar QRIS statis diunggah setelah penyimpanan privat tersambung.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <Field label="Nama merchant QRIS" hint="Opsional" error={errors.qrisMerchantName} className="md:w-1/2">
              <Input value={v.qrisMerchantName} onChange={(e) => set("qrisMerchantName", e.target.value)} />
            </Field>
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1 text-body-sm font-semibold text-fg">Rekening bank</legend>
              {v.bankAccounts.map((b, i) => (
                <div key={i} className="grid gap-3 rounded-card border border-border p-4 md:grid-cols-[1fr_1fr_1.4fr_auto] md:items-end">
                  <Field label="Bank" required error={errors[`bankAccounts.${i}.bank`]}>
                    <Input value={b.bank} onChange={(e) => setBank(i, "bank", e.target.value)} />
                  </Field>
                  <Field label="Nomor rekening" required error={errors[`bankAccounts.${i}.number`]}>
                    <Input inputMode="numeric" value={b.number} onChange={(e) => setBank(i, "number", e.target.value)} />
                  </Field>
                  <Field label="Atas nama" required error={errors[`bankAccounts.${i}.holder`]}>
                    <Input value={b.holder} onChange={(e) => setBank(i, "holder", e.target.value)} />
                  </Field>
                  <Button variant="tertiary" size="icon" aria-label={`Hapus rekening ${b.bank || i + 1}`} onClick={() => set("bankAccounts", v.bankAccounts.filter((_, j) => j !== i))}>
                    <Trash2 />
                  </Button>
                </div>
              ))}
              <Button variant="secondary" size="sm" className="w-fit" disabled={v.bankAccounts.length >= 5} onClick={() => set("bankAccounts", [...v.bankAccounts, { bank: "", number: "", holder: "" }])}>
                <Plus />
                Rekening
              </Button>
            </fieldset>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" loading={busy} loadingText="Menyimpan…" disabled={JSON.stringify(v) === JSON.stringify(initial) && !busy}>
            Simpan Pengaturan
          </Button>
        </div>
      </form>

      <Card>
        <CardHeader>
          <CardTitle>Integrasi</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="flex flex-col divide-y divide-border">
            {integrations.map((it) => (
              <div key={it.name} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between">
                <dt className="text-body-sm font-semibold text-fg">{it.name}</dt>
                <dd className="text-body-sm text-fg-muted">{it.value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <Card className="border-warning/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DatabaseZap aria-hidden className="size-5" />
            Data DEMO
          </CardTitle>
          <CardDescription>Semua data di panel ini adalah contoh di memori server dan hilang saat server dimulai ulang.</CardDescription>
        </CardHeader>
        <CardContent>
          <ActionDialog
            trigger={<Button variant="secondary"><RotateCcw />Kembalikan Data DEMO</Button>}
            title="Kembalikan data DEMO ke awal?"
            description="Semua perubahan selama uji coba (pesanan, tamu, pembayaran) dihapus dan diganti data contoh awal."
            icon={<RotateCcw />}
            confirmLabel="Kembalikan"
            confirmVariant="danger"
            onSubmit={() => resetDemoData()}
          />
        </CardContent>
      </Card>
    </div>
  );
}
