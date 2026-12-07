import { CalendarDays, MapPin } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { PinForm } from "@/components/usher/pin-form";
import { findUsherByToken } from "@/lib/data/checkins";
import { usherAccessState, USHER_ACCESS_MESSAGE } from "@/lib/domain/checkin";
import { formatDate, formatTime } from "@/lib/format";
import { getUsherSession } from "@/lib/usher-session";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/** U1 Masuk usher: link + PIN per acara (PRD US-A08, desain 10.1). */
export default function UsherAccessPage({ params }: PageProps<"/u/[token]">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-10 text-white">
      <Suspense fallback={<p className="text-body text-gray-300">Memeriksa akses…</p>}>
        <Access params={params} />
      </Suspense>
    </main>
  );
}

async function Access({ params }: { params: PageProps<"/u/[token]">["params"] }) {
  const { token } = await params;
  const session = await getUsherSession(token);
  if (session.ok) redirect(`/u/${token}/scan`);

  const found = await readAs(SERVICE_READER, () => findUsherByToken(token));
  const state = found ? usherAccessState(found.usher, found.event, new Date()) : null;
  const ev = found?.event;

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo tone="inverse" className="h-8" />
        <p className="text-caption font-semibold tracking-[0.2em] text-gold-500 uppercase">Akses Usher</p>
        {ev ? (
          <>
            <h1 className="text-h3 font-semibold text-white">{ev.name}</h1>
            <p className="flex flex-col items-center gap-1 text-body-sm text-gray-300">
              <span className="flex items-center gap-1.5">
                <CalendarDays aria-hidden className="size-4" />
                {formatDate(new Date(ev.startsAt), ev.timezone)}, {formatTime(new Date(ev.startsAt), ev.timezone)}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin aria-hidden className="size-4" />
                {ev.venueName}
              </span>
            </p>
          </>
        ) : (
          <h1 className="text-h3 font-semibold text-white">Link tidak valid</h1>
        )}
      </div>

      {!found ? (
        <p className="rounded-card-lg bg-gray-800 p-5 text-center text-body">Link usher ini tidak dikenali. Minta link dan PIN baru ke admin Digivit.</p>
      ) : state !== "active" ? (
        <p role="alert" className="rounded-card-lg bg-gray-800 p-5 text-center text-body">
          {USHER_ACCESS_MESSAGE[state!]}
        </p>
      ) : (
        <div className="rounded-card-lg bg-surface p-6 text-fg">
          <p className="mb-1 text-body-sm text-fg-muted">{found.usher.label}</p>
          <PinForm token={token} />
        </div>
      )}
    </div>
  );
}
