import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { OrdersTable } from "@/components/admin/orders-table";
import { listOrders } from "@/lib/data/repo";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/status";

export const metadata: Metadata = { title: "Pesanan" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/pesanan">) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" && (ORDER_STATUSES as readonly string[]).includes(sp.status) ? (sp.status as OrderStatus) : "all";
  const orders = await listOrders();
  return (
    <AdminPage>
      <PageHeader
        title="Pesanan"
        eyebrow={<DemoTag />}
        description="Semua pesanan dari portal klien atau dibuat admin atas nama klien. Pesanan baru diberi penanda sampai dibuka admin."
        actions={
          <Button asChild>
            <Link href="/admin/pesanan/baru">
              <Plus />
              Buat Pesanan
            </Link>
          </Button>
        }
      />
      <OrdersTable orders={orders} initialStatus={status} />
    </AdminPage>
  );
}
