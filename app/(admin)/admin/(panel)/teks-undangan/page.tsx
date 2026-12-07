import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { TemplateManager } from "@/components/admin/send-queue/template-manager";
import { listMessageTemplates } from "@/lib/data/send-queue-repo";
import { APP_HOST } from "@/lib/links";

export const metadata: Metadata = { title: "Teks Undangan" };

export default async function MessageTemplatesPage() {
  await requireAdmin();
  const templates = await listMessageTemplates();
  return (
    <AdminPage>
      <PageHeader
        title="Teks Undangan WhatsApp"
        eyebrow={<DemoTag />}
        description="Teks bawaan yang bisa dipilih klien lalu disunting. Wajib memuat {nama_tamu} dan {link_undangan}. Variasi kalimat ditulis [[pilihan 1|pilihan 2]] agar pesan tidak seragam."
      />
      <TemplateManager templates={templates} appHost={APP_HOST} />
    </AdminPage>
  );
}
