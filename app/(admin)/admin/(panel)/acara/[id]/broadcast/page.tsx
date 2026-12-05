import { redirect } from "next/navigation";

/** Broadcast API ditunda (BACKLOG); kode `sendBroadcast` dipertahankan. Arahkan ke Antrian Kirim. */
export default async function EventBroadcastRedirect({ params }: PageProps<"/admin/acara/[id]/broadcast">) {
  const { id } = await params;
  redirect(`/admin/acara/${id}/antrian`);
}
