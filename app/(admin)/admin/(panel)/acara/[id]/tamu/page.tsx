import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/admin/auto-refresh";
import { GuestManager } from "@/components/admin/guests/guest-manager";
import { AdminPage } from "@/components/admin/page-header";
import { buildGuestRows, getEventBundle } from "@/lib/data/repo";
import { formatDate, formatTime } from "@/lib/format";
import { APP_URL } from "@/lib/links";

export const metadata: Metadata = { title: "Tamu Acara" };

export default async function EventGuestsPage({ params }: PageProps<"/admin/acara/[id]/tamu">) {
  const { id } = await params;
  const b = await getEventBundle(id);
  if (!b) notFound();
  const e = b.event;
  const start = new Date(e.startsAt);
  return (
    <AdminPage>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-h3 text-fg">Daftar Tamu</h2>
          <p className="text-body-sm text-fg-muted">Setiap tamu punya kode acak unik untuk link pribadi dan QR. Kode tidak memuat nama atau nomor tamu.</p>
        </div>
        <AutoRefresh />
      </div>
      <GuestManager
        eventId={e.id}
        appUrl={APP_URL}
        guests={buildGuestRows(b)}
        categories={b.categories}
        defaultCompanions={e.settings.defaultCompanions}
        timezone={e.timezone}
        eventName={e.name}
        eventDateLabel={`${formatDate(start, e.timezone)}, ${formatTime(start, e.timezone)}`}
        quota={b.order?.packageSnapshot.maxInvites ?? null}
      />
    </AdminPage>
  );
}
