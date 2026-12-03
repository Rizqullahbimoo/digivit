import type { Metadata } from "next";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { SettingsForm } from "@/components/admin/settings-form";
import { getSettings } from "@/lib/data/repo";
import { formatPhone } from "@/lib/domain/phone";
import { getMessagingService } from "@/lib/messaging";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  const s = await getSettings();
  return (
    <AdminPage className="max-w-4xl">
      <PageHeader title="Pengaturan" eyebrow={<DemoTag />} description="Profil admin, data vendor, dan informasi rekening yang tampil di tagihan klien." />
      <SettingsForm
        initial={{ ...s, contactWhatsapp: formatPhone(s.contactWhatsapp) }}
        integrations={[
          { name: "Basis data & login", value: "Belum tersambung (Supabase, Tahap 6)" },
          { name: "Pembayaran", value: "Belum tersambung (Midtrans, Tahap 6)" },
          { name: "WhatsApp", value: getMessagingService().providerName },
        ]}
      />
    </AdminPage>
  );
}
