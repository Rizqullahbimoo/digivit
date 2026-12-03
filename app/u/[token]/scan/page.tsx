import { redirect } from "next/navigation";
import { Suspense } from "react";
import { UsherApp } from "@/components/usher/usher-app";
import { getUsherSession } from "@/lib/usher-session";

/** U2–U4: scan, cari tamu, walk-in, daftar hadir, sinkronisasi (PRD 7.2, 9.4). */
export default function UsherScanPage({ params }: PageProps<"/u/[token]/scan">) {
  return (
    <Suspense fallback={<p className="p-6 text-body text-gray-300">Menyiapkan pemindai…</p>}>
      <Scan params={params} />
    </Suspense>
  );
}

async function Scan({ params }: { params: PageProps<"/u/[token]/scan">["params"] }) {
  const { token } = await params;
  const s = await getUsherSession(token);
  // Sesi habis/ dicabut → kembali ke layar PIN. Saat offline, halaman ini disajikan dari cache
  // service worker dan aplikasi memakai data di perangkat.
  if (!s.ok) redirect(`/u/${token}`);
  return <UsherApp token={token} initialEventName={s.event.name} />;
}
