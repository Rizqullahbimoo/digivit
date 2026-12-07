import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import { EventIndex } from "@/components/admin/event-index";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { listSendQueueOverview } from "@/lib/data/send-queue-repo";

export const metadata: Metadata = { title: "Antrian Kirim" };

export default async function SendQueueIndexPage() {
  await requireAdmin();
  const rows = await listSendQueueOverview();
  return (
    <AdminPage>
      <PageHeader
        title="Antrian Kirim WhatsApp"
        eyebrow={<DemoTag />}
        description="Undangan dikirim tim dari nomor WhatsApp klien lewat WhatsApp Web yang ditautkan. Operator menekan kirim sendiri; sistem hanya menyiapkan pesan dan mencatat konfirmasi."
      />
      <EventIndex
        tab="antrian"
        actionLabel="Buka antrian"
        items={rows.map((r) => ({
          event: r.event,
          badge: r.running ? (
            <Badge tone="info">Sesi berjalan</Badge>
          ) : r.orderStatus === "sent" ? (
            <Badge tone="navy">Disebar</Badge>
          ) : r.hasQueue && r.pending === 0 && r.total > 0 ? (
            <Badge tone="gold">Semua terkirim · tandai Disebar?</Badge>
          ) : r.eligible && r.waStatus === "approved" ? (
            <Badge tone="success">Siap dikirim</Badge>
          ) : r.eligible ? (
            <Badge tone="warning">Teks belum disetujui</Badge>
          ) : (
            <Badge>Belum bisa dikirim</Badge>
          ),
          meta: r.hasQueue ? (
            <>
              <span className="font-semibold tabular-nums">{r.sent}</span>/{r.total} terkirim
              {r.pending ? <span> · {r.pending} belum</span> : null}
              {r.failed ? <span className="text-danger-fg"> · {r.failed} gagal</span> : null}
              {r.needsFix ? <span className="text-warning-fg"> · {r.needsFix} perlu perbaikan</span> : null}
            </>
          ) : (
            <span className="text-fg-muted">Antrian belum dibuat</span>
          ),
        }))}
      />
    </AdminPage>
  );
}
