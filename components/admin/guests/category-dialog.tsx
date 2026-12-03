"use client";

import { Tags } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { addCategory } from "@/lib/actions/admin";
import { CATEGORY_TONE } from "@/lib/domain/labels";
import type { CategoryColor } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

const COLORS: { id: CategoryColor; label: string }[] = [
  { id: "gold", label: "Emas" },
  { id: "navy", label: "Navy" },
  { id: "info", label: "Biru" },
  { id: "success", label: "Hijau" },
  { id: "warning", label: "Kuning" },
  { id: "neutral", label: "Abu" },
];

export function CategoryDialog({ eventId, trigger }: { eventId: string; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState<CategoryColor>("navy");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader icon={<Tags />}>
          <DialogTitle>Tambah kategori tamu</DialogTitle>
          <DialogDescription>Warna label membantu usher mengenali tamu (mis. VIP). Teks tetap ditampilkan, warna bukan satu-satunya penanda.</DialogDescription>
        </DialogHeader>
        <form
          id="cat-form"
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const r = await addCategory(eventId, name, color);
            setBusy(false);
            if (!r.ok) {
              setError(r.fieldErrors?.name ?? r.message);
              return;
            }
            notify.success(r.message);
            setName("");
            setError(undefined);
            setOpen(false);
          }}
        >
          <Field label="Nama kategori" required error={error}>
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Contoh: Rekan Kerja" />
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-body-sm font-semibold text-fg">Warna label</legend>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <label key={c.id} className={cn("flex min-h-11 cursor-pointer items-center gap-2 rounded-button border px-3", color === c.id ? "border-navy-900 ring-2 ring-navy-900/15" : "border-border")}>
                  <input type="radio" name="color" value={c.id} checked={color === c.id} onChange={() => setColor(c.id)} className="sr-only" />
                  <Badge tone={CATEGORY_TONE[c.id]}>{name || c.label}</Badge>
                </label>
              ))}
            </div>
          </fieldset>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" disabled={busy}>Batal</Button>
          </DialogClose>
          <Button type="submit" form="cat-form" loading={busy} loadingText="Menyimpan…">
            Tambah Kategori
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
