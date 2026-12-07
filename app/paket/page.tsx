import { Check, Package, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { DemoTag } from "@/components/admin/page-header";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/state";
import { listActivePackages } from "@/lib/data/client-repo";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Paket", description: "Paket undangan digital dan buku tamu digital Digivit." };

/** Katalog paket publik (desain 6.6). Data dari pengaturan admin; tidak mengarang harga. */
export default function PackagesPage() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="focus-ring flex h-11 items-center rounded-button" aria-label="Digivit — Beranda">
            <Logo className="h-7" />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="tertiary" size="sm">
              <Link href="/klien/masuk">Masuk</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/klien/pesanan/baru">Mulai Pesan</Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:py-16">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
          <p className="text-caption font-semibold uppercase tracking-[0.25em] text-gold-700">Paket Digivit</p>
          <h1 className="font-display text-[2rem] leading-tight text-fg sm:text-[2.75rem]">Undangan digital dan buku tamu dalam satu layanan</h1>
          <p className="text-body text-fg-muted">DP 50% saat memesan, pelunasan H-1 acara. Semua paket termasuk QR unik per tamu dan pemantauan kehadiran langsung.</p>
          <DemoTag />
        </div>
        <Suspense fallback={<div className="grid gap-6 md:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-96 rounded-card-lg" />)}</div>}>
          <PackageGrid />
        </Suspense>
        <p className="text-center text-caption text-fg-muted">Harga dan fasilitas di atas adalah data DEMO dan belum final.</p>
      </main>
    </div>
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
