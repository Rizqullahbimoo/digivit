import type { Metadata } from "next";
import { OrderCreateForm } from "@/components/admin/order-create-form";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { listClients, listPackages } from "@/lib/data/repo";
import { TEMPLATES } from "@/lib/domain/templates";

export const metadata: Metadata = { title: "Buat Pesanan" };

/** F-ORD-09: admin membuat pesanan atas nama klien (P0). */
export default async function NewOrderPage() {
  const [clients, packages] = await Promise.all([listClients(), listPackages()]);
  return (
    <AdminPage className="max-w-4xl">
      <PageHeader
        back={{ href: "/admin/pesanan", label: "Semua pesanan" }}
        eyebrow={<DemoTag />}
        title="Buat Pesanan"
        description="Untuk klien yang menghubungi Digivit langsung. Alurnya sama dengan form klien: setelah disimpan, tagihan dan invoice DP terbit dan pesanan menunggu DP. Daftar tamu diimpor setelah pesanan disetujui."
      />
      <OrderCreateForm
        clients={clients.map((c) => ({ id: c.id, label: `${c.name}${c.institution ? ` · ${c.institution}` : ""}` }))}
        packages={packages.filter((p) => p.isActive).map((p) => ({ id: p.id, name: p.name, price: p.price, maxInvites: p.maxInvites }))}
        templates={TEMPLATES.map((t) => ({ id: t.id, name: t.name }))}
      />
    </AdminPage>
  );
}
