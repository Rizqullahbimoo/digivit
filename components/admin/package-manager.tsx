"use client";

import { Package as PackageIcon, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { savePackage } from "@/lib/actions/admin";
import { computeDp } from "@/lib/domain/payments";
import type { Package } from "@/lib/domain/types";
import { formatRupiah } from "@/lib/format";

type P = Package & { orderCount: number };
type V = { id?: string; name: string; description: string; maxInvites: number; price: number; features: string[]; isActive: boolean; isRecommended: boolean };

export function PackageManager({ packages }: { packages: P[] }) {
  const [editing, setEditing] = useState<V | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof V>(k: K, val: V[K]) => setEditing((s) => (s ? { ...s, [k]: val } : s));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button onClick={() => { setErrors({}); setEditing({ name: "", description: "", maxInvites: 100, price: 0, features: [""], isActive: true, isRecommended: false }); }}>
          <Plus />
          Tambah Paket
        </Button>
      </div>
      {packages.length === 0 ? (
        <Card>
          <EmptyState icon={<PackageIcon />} title="Belum ada paket" description="Tambahkan paket agar klien bisa memesan." />
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((p) => (
            <li key={p.id}>
              <Card className={p.isRecommended ? "h-full border-gold-500 ring-1 ring-gold-500/40" : "h-full"}>
                <CardHeader className="gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {p.isRecommended ? (
                      <Badge tone="gold">
                        <Star aria-hidden className="size-3" />
                        Rekomendasi
                      </Badge>
                    ) : null}
                    <Badge tone={p.isActive ? "success" : "neutral"}>{p.isActive ? "Aktif" : "Nonaktif"}</Badge>
                    <Badge tone="gold">DEMO</Badge>
                  </div>
                  <CardTitle>{p.name}</CardTitle>
                  <p className="text-body-sm text-fg-muted">{p.description}</p>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <p className="text-h3 font-semibold tabular-nums text-fg">{formatRupiah(p.price)}</p>
                  <p className="text-caption text-fg-muted">DP 50%: {formatRupiah(computeDp(p.price))} · kuota {p.maxInvites.toLocaleString("id-ID")} undangan</p>
                  <ul className="flex list-disc flex-col gap-1 pl-5 text-body-sm text-fg-body">
                    {p.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter className="justify-between">
                  <span className="text-caption text-fg-muted">{p.orderCount} pesanan</span>
                  <Button variant="secondary" size="sm" onClick={() => { setErrors({}); setEditing({ id: p.id, name: p.name, description: p.description, maxInvites: p.maxInvites, price: p.price, features: [...p.features], isActive: p.isActive, isRecommended: p.isRecommended }); }}>
                    <Pencil />
                    Edit
                  </Button>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !busy && !o && setEditing(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader icon={<PackageIcon />}>
            <DialogTitle>{editing?.id ? "Edit paket" : "Tambah paket"}</DialogTitle>
            <DialogDescription>Perubahan harga tidak mengubah pesanan yang sudah dibuat.</DialogDescription>
          </DialogHeader>
          {editing ? (
            <form
              id="pkg-form"
              noValidate
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                const r = await savePackage({ ...editing, features: editing.features.map((f) => f.trim()).filter(Boolean) });
                setBusy(false);
                if (!r.ok) {
                  setErrors(r.fieldErrors ?? {});
                  notify.error(r.message);
                  return;
                }
                notify.success(r.message);
                setEditing(null);
              }}
            >
              <Field label="Nama paket" required error={errors.name} className="sm:col-span-2">
                <Input value={editing.name} onChange={(e) => set("name", e.target.value)} maxLength={60} />
              </Field>
              <Field label="Deskripsi" hint="Opsional" className="sm:col-span-2">
                <Textarea rows={2} value={editing.description} onChange={(e) => set("description", e.target.value)} maxLength={300} />
              </Field>
              <Field label="Harga" required error={errors.price} helper={`DP 50%: ${formatRupiah(computeDp(editing.price || 0))}`}>
                <Input type="number" inputMode="numeric" min={0} step={1000} leading={<span className="text-body-sm">Rp</span>} value={editing.price} onChange={(e) => set("price", Number(e.target.value))} />
              </Field>
              <Field label="Kuota undangan" required error={errors.maxInvites}>
                <Input type="number" inputMode="numeric" min={1} value={editing.maxInvites} onChange={(e) => set("maxInvites", Number(e.target.value))} />
              </Field>
              <fieldset className="flex flex-col gap-2 sm:col-span-2">
                <legend className="mb-1 text-body-sm font-semibold text-fg">Fasilitas</legend>
                {editing.features.map((f, i) => (
                  <div key={i} className="flex gap-2">
                    <Input aria-label={`Fasilitas ${i + 1}`} value={f} onChange={(e) => set("features", editing.features.map((x, j) => (j === i ? e.target.value : x)))} maxLength={120} />
                    <Button variant="tertiary" size="icon" aria-label={`Hapus fasilitas ${i + 1}`} onClick={() => set("features", editing.features.filter((_, j) => j !== i))}>
                      <Trash2 />
                    </Button>
                  </div>
                ))}
                <Button variant="secondary" size="sm" className="w-fit" onClick={() => set("features", [...editing.features, ""])} disabled={editing.features.length >= 20}>
                  <Plus />
                  Fasilitas
                </Button>
              </fieldset>
              <Checkbox checked={editing.isActive} onChange={(e) => set("isActive", e.target.checked)} label="Aktif" description="Tampil di katalog paket." />
              <Checkbox checked={editing.isRecommended} onChange={(e) => set("isRecommended", e.target.checked)} label="Rekomendasi" description="Hanya satu paket yang diberi sorotan." />
            </form>
          ) : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary" disabled={busy}>Batal</Button>
            </DialogClose>
            <Button type="submit" form="pkg-form" loading={busy} loadingText="Menyimpan…">
              Simpan Paket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
