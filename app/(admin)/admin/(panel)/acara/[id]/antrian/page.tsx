import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPage } from "@/components/admin/page-header";
import { SendQueueBoard } from "@/components/admin/send-queue/board";
import { getQueueBoard } from "@/lib/data/send-queue-repo";
import { APP_HOST } from "@/lib/links";

export const metadata: Metadata = { title: "Antrian Kirim" };

export default async function EventSendQueuePage({ params }: PageProps<"/admin/acara/[id]/antrian">) {
  await requireAdmin();
  const { id } = await params;
  const board = await getQueueBoard(id);
  if (!board) notFound();
  return (
    <AdminPage>
      <div>
        <h2 className="text-h3 text-fg">Antrian Kirim WhatsApp</h2>
        <p className="text-body-sm text-fg-muted">Undangan dikirim satu per satu dari nomor WhatsApp klien. Buka WhatsApp Web di setengah layar, halaman ini di setengah lainnya.</p>
      </div>
      <SendQueueBoard board={board} appHost={APP_HOST} />
    </AdminPage>
  );
}
