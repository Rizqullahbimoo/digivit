import { CalendarDays, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { SelfWalkin } from "@/components/walkin/self-walkin";
import { findEventByWalkinToken } from "@/lib/data/checkins";
import { selfWalkinOpen } from "@/lib/domain/checkin";
import { formatDate, formatTime } from "@/lib/format";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

export const metadata: Metadata = { title: "Form Tamu", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** T4 Form tamu walk-in mandiri / kiosk (PRD 10.4, F-FRM-01..07). `?kiosk=1` untuk tablet di meja tamu. */
export default function WalkinPage({ params, searchParams }: PageProps<"/w/[token]">) {
  return (
    <main className="flex flex-1 flex-col items-center bg-ivory px-5 py-8">
      <Suspense fallback={<p className="text-body text-fg-muted">Memuat form…</p>}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/w/[token]">, "params" | "searchParams">) {
  await connection();
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const event = await readAs(SERVICE_READER, () => findEventByWalkinToken(token));
  const kiosk = sp.kiosk === "1";

  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo className="h-7" />
        {event ? (
          <>
            <p className="mt-2 text-caption font-semibold tracking-[0.2em] text-gold-700 uppercase">Buku Tamu</p>
            <h1 className="font-display text-h2 text-navy-900">{event.name}</h1>
            <p className="flex flex-col items-center gap-1 text-body-sm text-fg-muted sm:flex-row sm:gap-4">
              <span className="flex items-center gap-1.5">
                <CalendarDays aria-hidden className="size-4" />
                {formatDate(new Date(event.startsAt), event.timezone)}, {formatTime(new Date(event.startsAt), event.timezone)}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin aria-hidden className="size-4" />
                {event.venueName}
              </span>
            </p>
          </>
        ) : null}
      </div>
      {!event ? (
        <p className="rounded-card-lg bg-surface p-6 text-center text-body shadow-card">Link form tamu ini tidak dikenali. Silakan menuju meja tamu.</p>
      ) : !selfWalkinOpen(event) ? (
        <p className="rounded-card-lg bg-surface p-6 text-center text-body shadow-card">Form tamu untuk acara ini sedang tidak aktif. Silakan menuju meja tamu.</p>
      ) : (
        <SelfWalkin
          token={token}
          kiosk={kiosk}
          photoRequired={event.settings.walkinPhotoRequired}
          event={{ name: event.name, startsAt: event.startsAt, timezone: event.timezone }}
        />
      )}
    </div>
  );
}
