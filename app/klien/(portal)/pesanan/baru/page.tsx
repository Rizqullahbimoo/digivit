import type { Metadata } from "next";
import { ClientHeader, ClientPage } from "@/components/client/page";
import { OrderWizard } from "@/components/client/order-form/order-wizard";
import { requireClient } from "@/lib/client-session";
import { getClient } from "@/lib/data/client-portal";
import { getClientDraft, listActivePackages } from "@/lib/data/client-repo";
import { emptyOrderForm } from "@/lib/domain/order-form";
import { formatPhone } from "@/lib/domain/phone";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

export const metadata: Metadata = { title: "Pesan Undangan" };

export default async function NewOrderPage({ searchParams }: PageProps<"/klien/pesanan/baru">) {
  const sp = await searchParams;
  const draftParam = typeof sp.draf === "string" ? sp.draf : null;
  const paketParam = typeof sp.paket === "string" ? sp.paket : null;
  const me = await requireClient(`/klien/pesanan/baru${draftParam ? `?draf=${draftParam}` : paketParam ? `?paket=${paketParam}` : ""}`);
  const client = (await readAs(SERVICE_READER, () => getClient(me.id)))!;
  const [draft, packages] = await Promise.all([draftParam ? getClientDraft(me.id, draftParam) : null, listActivePackages()]);
  const initial = draft?.data ?? emptyOrderForm({ name: client.name, email: client.email, phone: client.phone ? formatPhone(client.phone) : "", institution: client.institution ?? "" });
  if (!draft && paketParam && packages.some((p) => p.id === paketParam)) initial.packageId = paketParam;

  return (
    <ClientPage>
      <ClientHeader back={{ href: "/klien", label: "Beranda" }} title="Pesan Undangan" description="Tujuh langkah singkat. Isian tersimpan otomatis, Anda bisa melanjutkan kapan saja." />
      <OrderWizard key={draft?.id ?? "baru"} mode="new" draftId={draft?.id ?? null} initialStep={draft?.step ?? 0} initial={initial} packages={packages} />
    </ClientPage>
  );
}
