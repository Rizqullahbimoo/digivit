import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { AttendanceBoard } from "@/components/client/attendance-board";
import { Button } from "@/components/ui/button";
import { ErrorState, PageLoading } from "@/components/ui/state";
import { getAttendanceByToken } from "@/lib/data/client-repo";

export const metadata: Metadata = { title: "Pantau Kehadiran", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Link pantau kehadiran untuk klien (PRD F-CLT-01..04): read-only, tanpa login, bisa dicabut admin. */
export default function ClientWatchPage({ params }: PageProps<"/c/[token]">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo className="h-7" />
          <span className="text-caption font-semibold text-fg-muted">Pantau kehadiran · hanya baca</span>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
        <Suspense fallback={<PageLoading />}>
          <Board params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function Board({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const view = token.length >= 10 && token.length <= 80 ? await getAttendanceByToken(token) : null;
  if (!view) {
    return <ErrorState kind="forbidden" title="Link tidak berlaku" description="Link pantau ini sudah dicabut atau salah. Minta link baru ke admin Digivit." />;
  }
  return (
    <>
      <h1 className="text-h2 text-fg [overflow-wrap:anywhere]">{view.name}</h1>
      <AttendanceBoard
        view={view}
        exportBase={view.canDownload ? `/c/${token}/ekspor` : null}
        unlockAction={
          <Button asChild size="lg">
            <Link href={view.orderId ? `/klien/pesanan/${view.orderId}/bayar` : "/klien"}>Selesaikan Pelunasan</Link>
          </Button>
        }
      />
    </>
  );
}
