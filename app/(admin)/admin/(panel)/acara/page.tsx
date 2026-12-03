import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EventsTable } from "@/components/admin/events-table";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { listEvents } from "@/lib/data/repo";

export const metadata: Metadata = { title: "Acara" };

export default async function EventsPage() {
  const events = await listEvents();
  return (
    <AdminPage>
      <PageHeader
        title="Acara"
        eyebrow={<DemoTag />}
        description="Acara dibuat otomatis saat pesanan disetujui, atau dibuat manual untuk klien langsung."
        actions={
          <Button asChild>
            <Link href="/admin/acara/baru">
              <Plus />
              Buat Acara
            </Link>
          </Button>
        }
      />
      <EventsTable events={events} />
    </AdminPage>
  );
}
