import { Countdown } from "../_shared/countdown";
import { OpenButton } from "../_shared/open-button";
import { GalleryGrid, GeneralNotice, MapLink, Photo, ThankYou, guestLabel } from "../_shared/parts";
import { QrCard } from "../_shared/qr-card";
import { RsvpForm } from "../_shared/rsvp-form";
import { InvitationShell } from "../_shared/shell";
import { LABEL, invBtnOutline, invBtnPrimary } from "../_shared/ui";
import type { InvitationView } from "../_shared/view";

/**
 * Template 03 — FLORAL / RUSTIC (prompt desain 9.4). Hangat, organik, intim: Cormorant
 * Garamond, ilustrasi botani di sudut (tidak memenuhi layar), bingkai oval, aksen cat air
 * lembut, bentuk membulat. Pembuka: ilustrasi fade + reveal lembut.
 */
export function FloralRustic({ view }: { view: InvitationView }) {
  return (
    <InvitationShell view={view} radius="999px" code={view.rsvp?.code}>
      <ThankYou view={view} guestName={view.guest?.name ?? null} className="bg-(--inv-secondary)/20 font-formal [&_h2]:text-[1.875rem] [&_h2]:italic" />

      <header className="relative flex min-h-[var(--inv-screen,100svh)] flex-col items-center justify-center overflow-hidden px-6 py-14 text-center">
        <Wash className="-left-24 -top-20 size-72 bg-(--inv-secondary)/30" />
        <Wash className="-bottom-24 -right-16 size-80 bg-(--inv-accent)/30" />
        <Sprig className="inv-open-fade absolute -left-4 -top-2 w-40 @md:w-52" />
        <Sprig className="inv-open-fade absolute -bottom-2 -right-4 w-40 rotate-180 @md:w-52" />

        <div className="relative flex max-w-md flex-col items-center gap-5">
          <p className="inv-open-1 font-formal text-[1.25rem] italic">{view.title || (view.agenda ? "Undangan" : "The Wedding of")}</p>
          {view.cover ? (
            <div className="inv-open-fade rounded-[50%] border border-(--inv-accent) p-2">
              <Photo photo={view.cover} priority width={1080} height={1440} className="aspect-[4/5] w-48 rounded-[50%] @md:w-56" />
            </div>
          ) : null}
          <h1 className="inv-open-2 font-formal text-[3rem] font-medium italic leading-[1.05] text-(--inv-primary) [overflow-wrap:anywhere] @md:text-[3.75rem]">{view.hosts}</h1>
          <Leaves className="w-24" />
          <p className="inv-open-2 font-formal text-[1.25rem]">{view.date.full}</p>
          <div className="inv-open-3 flex flex-col items-center gap-1 rounded-[2rem] bg-(--inv-bg)/80 px-6 py-3">
            <p className="text-[0.875rem]">{LABEL.to}</p>
            <p className="font-formal text-[1.5rem] font-semibold [overflow-wrap:anywhere]">{guestLabel(view)}</p>
          </div>
          <OpenButton className={`${invBtnPrimary} inv-open-3`} />
        </div>
      </header>

      <main id="isi-undangan" tabIndex={-1} className="mx-auto flex max-w-xl flex-col gap-16 px-6 py-16 outline-none">
        <section data-reveal className="flex flex-col items-center gap-4 text-center">
          <Leaves className="w-24" />
          <p className="font-formal text-[1.375rem] italic leading-relaxed">{view.greeting || "Dengan penuh sukacita, kami mengundang Anda untuk hadir dan memberikan doa restu."}</p>
        </section>

        {!view.agenda && view.couple.length ? (
          <section data-reveal aria-label="Mempelai" className="grid gap-6 @md:grid-cols-2">
            {view.couple.map((c) => (
              <div key={c.name} className="relative flex flex-col items-center gap-2 overflow-hidden rounded-[2rem] bg-(--inv-secondary)/15 px-5 py-8 text-center">
                <Sprig className="absolute -right-6 -top-4 w-24 opacity-70" />
                <p className="font-formal text-[1.875rem] italic text-(--inv-primary) [overflow-wrap:anywhere]">{c.name}</p>
                {c.detail ? <p className="text-[0.9375rem]">{c.detail}</p> : null}
              </div>
            ))}
          </section>
        ) : null}

        <section data-reveal aria-labelledby="fr-jadwal" className="flex flex-col items-center gap-6">
          <Heading id="fr-jadwal">{view.agenda ? LABEL.agenda : LABEL.schedule}</Heading>
          <div className="grid w-full gap-4 @md:grid-cols-2">
            {view.sessions.map((s) => (
              <div key={s.id} className="flex flex-col items-center gap-1 rounded-[2rem] border border-(--inv-accent) bg-(--inv-bg) px-5 py-7 text-center">
                <p className="font-formal text-[1.75rem] italic text-(--inv-primary)">{s.name}</p>
                <p>{s.day}</p>
                <p className="font-semibold">{s.time}</p>
                <p className="text-[0.9375rem]">{s.place}</p>
              </div>
            ))}
          </div>
        </section>

        <section data-reveal aria-labelledby="fr-hitung" className="flex flex-col items-center gap-5">
          <Heading id="fr-hitung">{view.agenda ? LABEL.countdownAgenda : LABEL.countdown}</Heading>
          <Countdown
            target={view.startsAt}
            nowIso={view.nowIso}
            className="w-full max-w-sm gap-3"
            cellClassName="aspect-square justify-center rounded-full bg-(--inv-primary) text-(--inv-on-primary)"
            numberClassName="font-formal text-[1.75rem] font-semibold leading-none"
            labelClassName="text-[0.6875rem] uppercase tracking-[0.15em]"
          />
        </section>

        <section data-reveal aria-labelledby="fr-lokasi" className="flex flex-col items-center gap-5">
          <Heading id="fr-lokasi">Lokasi</Heading>
          <MapLink view={view} buttonClassName={invBtnOutline} />
        </section>

        {view.gallery.length ? (
          <section data-reveal aria-labelledby="fr-galeri" className="flex flex-col items-center gap-5">
            <Heading id="fr-galeri">{LABEL.gallery}</Heading>
            <GalleryGrid photos={view.gallery} variant="arch" className="w-full" />
          </section>
        ) : null}

        <section data-reveal aria-labelledby="fr-rsvp" className="flex flex-col items-center gap-5 rounded-[2rem] bg-(--inv-secondary)/15 px-5 py-8">
          <Heading id="fr-rsvp">{LABEL.rsvp}</Heading>
          {view.rsvp ? <RsvpForm rsvp={view.rsvp} preview={view.mode === "preview"} className="w-full max-w-sm [&_textarea]:rounded-[1.25rem]" /> : <GeneralNotice />}
        </section>

        {view.extraInfo ? (
          <section data-reveal aria-labelledby="fr-info" className="flex flex-col items-center gap-3 text-center">
            <Heading id="fr-info">{LABEL.info}</Heading>
            <p className="whitespace-pre-line">{view.extraInfo}</p>
          </section>
        ) : null}

        {view.qr ? (
          <section data-reveal aria-labelledby="fr-qr" className="flex flex-col items-center gap-5">
            <Heading id="fr-qr">{LABEL.qr}</Heading>
            <QrCard qr={view.qr} guestName={view.guest?.name ?? null} className="[&>div:first-child]:rounded-[1.5rem]" />
          </section>
        ) : null}
      </main>

      <footer className="relative flex flex-col items-center gap-3 overflow-hidden bg-(--inv-primary) px-6 pb-24 pt-14 text-center text-(--inv-on-primary)">
        <Sprig className="absolute -left-6 -top-2 w-32 opacity-50 [&_path]:stroke-(--inv-on-primary) [&_ellipse]:fill-(--inv-on-primary)/40" />
        <p className="relative max-w-sm font-formal text-[1.25rem] italic">{view.closing}</p>
        <p className="relative font-formal text-[2.25rem] italic">{view.hosts}</p>
        <p className="relative mt-6 text-[0.75rem] tracking-[0.2em]">UNDANGAN DIGITAL · DIGIVIT</p>
      </footer>
    </InvitationShell>
  );
}

function Heading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <h2 id={id} className="font-formal text-[2.25rem] font-medium italic leading-tight text-(--inv-primary)">
        {children}
      </h2>
      <Leaves className="w-16" />
    </div>
  );
}

/** Aksen cat air: bercak lembut (gradasi radial), dekoratif. */
function Wash({ className }: { className: string }) {
  return <span aria-hidden className={`pointer-events-none absolute rounded-full blur-2xl ${className}`} />;
}

/** Ranting daun (ilustrasi botani garis). */
function Sprig({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 160" className={`pointer-events-none ${className ?? ""}`} aria-hidden fill="none">
      <path className="stroke-(--inv-accent)" strokeWidth="1.4" strokeLinecap="round" d="M6 6c30 20 60 46 86 84 10 15 18 34 24 58" />
      {[
        [26, 22, -35],
        [44, 36, 20],
        [58, 52, -40],
        [74, 66, 15],
        [86, 84, -45],
        [100, 100, 10],
        [108, 122, -50],
      ].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="13" ry="5.5" transform={`rotate(${r} ${x} ${y})`} className={i % 2 ? "fill-(--inv-accent)/55" : "fill-(--inv-secondary)/55"} />
      ))}
      <circle cx="18" cy="12" r="5" className="fill-(--inv-secondary)/70" />
      <circle cx="120" cy="148" r="4" className="fill-(--inv-secondary)/70" />
    </svg>
  );
}

function Leaves({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 24" className={className} aria-hidden fill="none">
      <path className="stroke-(--inv-accent)" strokeWidth="1.2" strokeLinecap="round" d="M8 12h104" />
      <ellipse cx="48" cy="9" rx="9" ry="3.5" transform="rotate(-20 48 9)" className="fill-(--inv-accent)/70" />
      <ellipse cx="72" cy="15" rx="9" ry="3.5" transform="rotate(-20 72 15)" className="fill-(--inv-secondary)/80" />
      <circle cx="60" cy="12" r="3" className="fill-(--inv-secondary)" />
    </svg>
  );
}
