import { Countdown } from "../_shared/countdown";
import { OpenButton } from "../_shared/open-button";
import { GalleryGrid, GeneralNotice, MapLink, Photo, ThankYou, guestLabel } from "../_shared/parts";
import { QrCard } from "../_shared/qr-card";
import { RsvpForm } from "../_shared/rsvp-form";
import { InvitationShell } from "../_shared/shell";
import { LABEL, invBtnOutline, invBtnPrimary } from "../_shared/ui";
import type { InvitationView } from "../_shared/view";
import { DEFAULT_CULTURE, isCultureId, type AdatCultureId } from "./cultures";
import { MOTIFS, type MotifSet } from "./motifs";

/**
 * Template 05 — ADAT / NUSANTARA (prompt desain 9.6). Tema budaya dipilih per undangan
 * (Jawa, Sunda, Minang, Aceh, Lampung, Batak — keputusan founder 2026-12-06); motif hanya dari
 * budaya itu (motifs.tsx), tidak dicampur. Tata letak sama untuk semua budaya.
 * Pembuka: pola muncul + fade halus + tipografi.
 */
export function AdatNusantara({ view }: { view: InvitationView }) {
  const culture = isCultureId(view.culture?.id) ? view.culture.id : DEFAULT_CULTURE;
  const M = MOTIFS[culture];
  return (
    <InvitationShell view={view} radius="4px" code={view.rsvp?.code}>
      <svg width="0" height="0" className="absolute" aria-hidden>
        <defs>
          <M.Defs />
        </defs>
      </svg>
      <ThankYou view={view} guestName={view.guest?.name ?? null} className="bg-(--inv-primary) font-formal text-(--inv-on-primary) [&_h2]:text-[1.875rem]" />

      <header className="relative flex min-h-[var(--inv-screen,100svh)] items-center justify-center overflow-hidden bg-(--inv-primary) px-4 py-10 text-(--inv-on-primary)">
        <span className="inv-open-fade absolute inset-0" aria-hidden>
          <Pattern culture={culture} className="opacity-[0.14]" />
        </span>
        <div className="relative w-full max-w-md bg-(--inv-bg) px-5 py-10 text-center text-(--inv-ink) shadow-floating">
          <span className="absolute inset-2 border border-(--inv-accent)" aria-hidden />
          <span className="absolute inset-3.5 border border-(--inv-accent)/50" aria-hidden />
          {M.Corner ? (
            <>
              <M.Corner className="pointer-events-none absolute left-1 top-1 size-12" />
              <M.Corner className="pointer-events-none absolute right-1 top-1 size-12 -scale-x-100" />
              <M.Corner className="pointer-events-none absolute bottom-1 left-1 size-12 -scale-y-100" />
              <M.Corner className="pointer-events-none absolute bottom-1 right-1 size-12 -scale-100" />
            </>
          ) : null}
          <div className="relative flex flex-col items-center gap-4">
            <M.Divider className="inv-open-fade h-6 w-36" />
            <p className="inv-open-1 text-[0.75rem] font-semibold uppercase tracking-[0.35em]">{view.title || (view.agenda ? "Undangan" : "Undangan Pernikahan")}</p>
            {view.cover ? (
              <div className="inv-open-fade border border-(--inv-accent) p-1.5">
                <Photo photo={view.cover} priority width={1080} height={1440} className="aspect-[3/4] w-40 @md:w-48" />
              </div>
            ) : null}
            <h1 className="inv-open-2 font-formal text-[2.75rem] font-semibold leading-[1.05] text-(--inv-primary) [overflow-wrap:anywhere] @md:text-[3.25rem]">{view.hosts}</h1>
            <p className="inv-open-2 font-formal text-[1.25rem]">{view.date.full}</p>
            <div className="inv-open-3 flex flex-col items-center gap-0.5">
              <p className="text-[0.875rem]">{LABEL.to}</p>
              <p className="font-formal text-[1.5rem] font-semibold text-(--inv-primary) [overflow-wrap:anywhere]">{guestLabel(view)}</p>
            </div>
            <OpenButton className={`${invBtnPrimary} inv-open-3`} />
          </div>
        </div>
      </header>

      <Band culture={culture} />

      <main id="isi-undangan" tabIndex={-1} className="mx-auto flex max-w-xl flex-col gap-16 px-6 py-16 outline-none">
        <section data-reveal className="flex flex-col items-center gap-4 text-center">
          <M.Divider className="h-6 w-32" />
          <p className="font-formal text-[1.375rem] leading-relaxed">{view.greeting || "Dengan memohon rahmat Tuhan Yang Maha Esa, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu."}</p>
        </section>

        {!view.agenda && view.couple.length ? (
          <section data-reveal aria-label="Mempelai" className="flex flex-col items-center gap-6 text-center">
            {view.couple.map((c, i) => (
              <div key={c.name} className="flex flex-col items-center gap-1">
                {i > 0 ? <M.Emblem className="mb-5 h-12 w-20" /> : null}
                <p className="font-formal text-[2rem] font-semibold text-(--inv-primary) [overflow-wrap:anywhere]">{c.name}</p>
                {c.detail ? <p className="text-[0.9375rem]">{c.detail}</p> : null}
              </div>
            ))}
          </section>
        ) : null}

        <section data-reveal aria-labelledby="an-jadwal" className="flex flex-col items-center gap-6">
          <Heading m={M} id="an-jadwal">{view.agenda ? LABEL.agenda : LABEL.schedule}</Heading>
          <div className="grid w-full gap-4 @md:grid-cols-2">
            {view.sessions.map((s) => (
              <div key={s.id} className="flex flex-col items-center gap-1 border border-(--inv-accent) bg-(--inv-bg) px-5 pb-6 text-center">
                <M.Divider className="mb-3 mt-5 h-6 w-32" />
                <p className="font-formal text-[1.75rem] font-semibold text-(--inv-primary)">{s.name}</p>
                <p>{s.day}</p>
                <p className="font-semibold">{s.time}</p>
                <p className="text-[0.9375rem]">{s.place}</p>
              </div>
            ))}
          </div>
        </section>

        <section data-reveal aria-labelledby="an-hitung" className="relative flex flex-col items-center gap-5 overflow-hidden bg-(--inv-primary) px-4 py-8 text-(--inv-on-primary)">
          <Pattern culture={culture} className="opacity-[0.12]" />
          <h2 id="an-hitung" className="relative font-formal text-[1.5rem] font-semibold">
            {view.agenda ? LABEL.countdownAgenda : LABEL.countdown}
          </h2>
          <Countdown
            target={view.startsAt}
            nowIso={view.nowIso}
            className="relative w-full max-w-sm"
            numberClassName="font-formal text-[2.25rem] font-semibold leading-none"
            labelClassName="mt-1 text-[0.75rem] uppercase tracking-[0.2em]"
          />
        </section>

        <section data-reveal aria-labelledby="an-lokasi" className="flex flex-col items-center gap-5">
          <Heading m={M} id="an-lokasi">Lokasi</Heading>
          <MapLink view={view} buttonClassName={invBtnOutline} />
        </section>

        {view.gallery.length ? (
          <section data-reveal aria-labelledby="an-galeri" className="flex flex-col items-center gap-5">
            <Heading m={M} id="an-galeri">{LABEL.gallery}</Heading>
            <GalleryGrid photos={view.gallery} variant="even" className="w-full [&_li]:border [&_li]:border-(--inv-accent) [&_li]:p-1" />
          </section>
        ) : null}

        <section data-reveal aria-labelledby="an-rsvp" className="flex flex-col items-center gap-5">
          <Heading m={M} id="an-rsvp">{LABEL.rsvp}</Heading>
          {view.rsvp ? <RsvpForm rsvp={view.rsvp} preview={view.mode === "preview"} className="w-full max-w-sm" /> : <GeneralNotice />}
        </section>

        {view.extraInfo ? (
          <section data-reveal aria-labelledby="an-info" className="flex flex-col items-center gap-3 text-center">
            <Heading m={M} id="an-info">{LABEL.info}</Heading>
            <p className="whitespace-pre-line">{view.extraInfo}</p>
          </section>
        ) : null}

        {view.qr ? (
          <section data-reveal aria-labelledby="an-qr" className="flex flex-col items-center gap-5">
            <Heading m={M} id="an-qr">{LABEL.qr}</Heading>
            <QrCard qr={view.qr} guestName={view.guest?.name ?? null} />
          </section>
        ) : null}
      </main>

      <Band culture={culture} />
      <footer className="relative flex flex-col items-center gap-3 overflow-hidden bg-(--inv-primary) px-6 pb-24 pt-14 text-center text-(--inv-on-primary)">
        <Pattern culture={culture} className="opacity-[0.12]" />
        <p className="relative max-w-sm font-formal text-[1.25rem]">{view.closing}</p>
        <p className="relative font-formal text-[2.25rem] font-semibold">{view.hosts}</p>
        <p className="relative mt-6 text-[0.75rem] tracking-[0.2em]">UNDANGAN DIGITAL · DIGIVIT</p>
      </footer>
    </InvitationShell>
  );
}


function Pattern({ culture, className }: { culture: AdatCultureId; className?: string }) {
  return (
    <svg aria-hidden className={`pointer-events-none absolute inset-0 size-full ${className ?? ""}`}>
      <rect width="100%" height="100%" fill={`url(#dgv-${culture}-bg)`} />
    </svg>
  );
}

function Band({ culture }: { culture: AdatCultureId }) {
  return (
    <svg aria-hidden className="block h-7 w-full bg-(--inv-primary)">
      <rect width="100%" height="100%" fill={`url(#dgv-${culture}-band)`} />
    </svg>
  );
}

function Heading({ m, id, children }: { m: MotifSet; id: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <h2 id={id} className="font-formal text-[2rem] font-semibold text-(--inv-primary)">
        {children}
      </h2>
      <m.Divider className="h-6 w-32" />
    </div>
  );
}
