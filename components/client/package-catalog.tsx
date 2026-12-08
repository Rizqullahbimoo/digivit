import { Check, Package, Sparkles } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/state";
import { listActivePackages } from "@/lib/data/client-repo";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Katalog paket aktif (desain 6.6), dipakai halaman publik /paket dan tab Katalog portal klien.
 * Bisa dilihat tanpa masuk; "Pilih Paket" membuka form pesanan yang mewajibkan masuk
 * (setelah masuk, klien kembali ke form dengan paket itu terpilih).
 */
export function PackageCatalog() {
  return (
    <Suspense fallback={<div className="grid gap-6 md:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-96 rounded-card-lg" />)}</div>}>
      <PackageGrid />
    </Suspense>
  );
}

async function PackageGrid() {
  await connection();
  const packages = await listActivePackages();
  if (packages.length === 0) {
    return (
      <EmptyState
        icon={<Package />}
        title="Paket sedang disiapkan"
        description="Daftar paket dan harga belum tersedia. Silakan kembali lagi nanti atau hubungi tim Digivit."
        className="rounded-card-lg border border-border bg-surface"
      />
    );
  }
  return (
    <ul className="grid gap-6 md:grid-cols-3">
      {packages.map((p) => (
        <li key={p.id} className={cn("flex flex-col gap-4 rounded-card-lg border bg-surface p-6 shadow-card", p.isRecommended ? "border-2 border-gold-500" : "border-border")}>
          {p.isRecommended ? (
            <Badge tone="gold" className="w-fit">
              <Sparkles aria-hidden className="size-3.5" />
              Rekomendasi
            </Badge>
          ) : null}
          <div>
            <h2 className="text-h3 text-fg">{p.name}</h2>
            <p className="text-body-sm text-fg-muted">{p.description}</p>
          </div>
          <p className="text-h2 font-semibold tabular-nums text-navy-900">{formatRupiah(p.price)}</p>
          <p className="text-body-sm font-semibold text-fg">Kuota {p.maxInvites.toLocaleString("id-ID")} undangan</p>
          <ul className="flex flex-col gap-2 text-body-sm text-fg">
            {p.features.map((f) => (
              <li key={f} className="flex gap-2">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
                {f}
              </li>
            ))}
          </ul>
          <Button asChild size="lg" variant={p.isRecommended ? "primary" : "secondary"} className="mt-auto">
            <Link href={`/klien/pesanan/baru?paket=${p.id}`}>Pilih Paket</Link>
          </Button>
        </li>
      ))}
    </ul>
  );
}
