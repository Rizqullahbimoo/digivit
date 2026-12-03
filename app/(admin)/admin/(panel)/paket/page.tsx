import type { Metadata } from "next";
import { PackageManager } from "@/components/admin/package-manager";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { Banner } from "@/components/ui/state";
import { listPackages } from "@/lib/data/repo";

export const metadata: Metadata = { title: "Paket" };

export default async function PackagesPage() {
  const packages = await listPackages();
  return (
    <AdminPage>
      <PageHeader title="Paket Layanan" eyebrow={<DemoTag />} description="Paket aktif tampil di katalog publik. Pesanan lama tetap memakai snapshot paket saat dipesan." />
      <Banner tone="warning" title="Paket dan harga belum diputuskan founder">
        Semua paket di bawah adalah contoh (DEMO). Ganti nama, kuota, fasilitas, dan harga sesuai keputusan resmi.
      </Banner>
      <PackageManager packages={packages} />
    </AdminPage>
  );
}
