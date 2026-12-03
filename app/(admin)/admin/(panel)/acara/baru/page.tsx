import type { Metadata } from "next";
import { EMPTY_EVENT, EventForm } from "@/components/admin/event-form";
import { AdminPage, PageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = { title: "Buat Acara" };

export default function NewEventPage() {
  return (
    <AdminPage className="max-w-4xl">
      <PageHeader
        back={{ href: "/admin/acara", label: "Semua acara" }}
        title="Buat Acara"
        description="Untuk klien yang tidak memesan lewat portal. Acara dari pesanan dibuat otomatis saat pesanan disetujui."
      />
      <EventForm initial={EMPTY_EVENT} />
    </AdminPage>
  );
}
