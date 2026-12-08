import type { Metadata } from "next";
import { DemoTag } from "@/components/admin/page-header";
import { PackageCatalog } from "@/components/client/package-catalog";
import { ClientHeader, ClientPage } from "@/components/client/page";

export const metadata: Metadata = { title: "Katalog Paket" };

/** Tab Katalog portal klien: terbuka tanpa masuk; memesan tetap wajib masuk. */
export default function ClientCatalogPage() {
  return (
    <ClientPage>
      <ClientHeader
        title="Katalog Paket"
        description="Undangan digital dan buku tamu dalam satu layanan. DP 50% saat memesan, pelunasan H-1 acara."
        actions={<DemoTag />}
      />
      <PackageCatalog />
      <p className="text-center text-caption text-fg-muted">Harga dan fasilitas di atas adalah data DEMO dan belum final.</p>
    </ClientPage>
  );
}
