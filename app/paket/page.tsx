import type { Metadata } from "next";
import Link from "next/link";
import { DemoTag } from "@/components/admin/page-header";
import { Logo } from "@/components/brand/logo";
import { PackageCatalog } from "@/components/client/package-catalog";
import { Button } from "@/components/ui/button";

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
        <PackageCatalog />
        <p className="text-center text-caption text-fg-muted">Harga dan fasilitas di atas adalah data DEMO dan belum final.</p>
      </main>
    </div>
  );
}
