import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AttendanceBoard } from "@/components/client/attendance-board";
import { ClientHeader, ClientPage } from "@/components/client/page";
import { Button } from "@/components/ui/button";
import { requireClient } from "@/lib/client-session";
import { getClientAttendance } from "@/lib/data/client-repo";

export const metadata: Metadata = { title: "Kehadiran Tamu" };

export default async function ClientAttendancePage({ params }: PageProps<"/klien/pesanan/[id]/kehadiran">) {
  const { id } = await params;
  const me = await requireClient(`/klien/pesanan/${id}/kehadiran`);
  const view = await getClientAttendance(me.id, id);
  if (!view) notFound();
  return (
    <ClientPage>
      <ClientHeader
        back={{ href: `/klien/pesanan/${id}`, label: "Detail pesanan" }}
        eyebrow={<span className="text-caption font-semibold text-fg-muted">{view.orderNumber}</span>}
        title="Kehadiran Tamu"
        description={view.name}
      />
      <AttendanceBoard
        view={view}
        exportBase={view.canDownload ? `/klien/ekspor/${id}` : null}
        unlockAction={
          <Button asChild size="lg">
            <Link href={`/klien/pesanan/${id}/bayar`}>
              Selesaikan Pelunasan
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      />
    </ClientPage>
  );
}
