import { Countdown } from "../_shared/countdown";
import { OpenButton } from "../_shared/open-button";
import { GalleryGrid, GeneralNotice, MapLink, Photo, ThankYou, guestLabel } from "../_shared/parts";
import { QrCard } from "../_shared/qr-card";
import { RsvpForm } from "../_shared/rsvp-form";
import { InvitationShell } from "../_shared/shell";
import { LABEL, invBtnOutline, invBtnPrimary } from "../_shared/ui";
import type { InvitationView } from "../_shared/view";

/**
 * Template 01 — ELEGANT CLASSIC (prompt desain 9.2). Timeless luxury, editorial:
 * ivory, bingkai champagne tipis ganda, Playfair Display, ornamen floral klasik minimalis,
 * semuanya terpusat. Pembuka: fade + ornamen digambar + reveal tipografi (≤ 500ms).
 */
export function ElegantClassic({ view }: { view: InvitationView }) {
  return (
    <InvitationShell view={view} radius="2px" code={view.rsvp?.code}>
      <ThankYou view={view} guestName={view.guest?.name ?? null} className="bg-(--inv-primary) text-(--inv-on-primary)" />

      {/* 1–2. Cover + nama tamu */}
      <header className="relative flex min-h-[var(--inv-screen,100svh)] flex-col items-center justify-center px-5 py-10">
        <div className="absolute inset-3 border border-(--inv-accent)" aria-hidden />
        <div className="absolute inset-[18px] border border-(--inv-accent)/50" aria-hidden />
        <CornerFlourish className="left-5 top-5" />
        <CornerFlourish className="right-5 top-5 -scale-x-100" />
        <CornerFlourish className="bottom-5 left-5 -scale-y-100" />
        <CornerFlourish className="bottom-5 right-5 -scale-100" />

        <div className="relative flex w-full max-w-md flex-col items-center gap-5 text-center">
          <p className="inv-open-1 text-[0.75rem] font-semibold uppercase tracking-[0.35em]">{view.title || (view.agenda ? "Undangan" : "The Wedding of")}</p>
          {view.cover ? (
            <div className="inv-open-fade w-44 overflow-hidden rounded-t-full border border-(--inv-accent) p-1.5 @md:w-52">
              <Photo photo={view.cover} priority width={1080} height={1440} className="aspect-[3/4] w-full rounded-t-full" />
            </div>
          ) : (
            <Flourish className="inv-open-fade w-40" />
          )}
          <h1 className="inv-open-2 font-display text-[2.5rem] leading-[1.1] text-(--inv-primary) [overflow-wrap:anywhere] @md:text-[3.25rem]">{view.hosts}</h1>
          <p className="inv-open-2 font-display text-[1.125rem] italic">{view.date.full}</p>
          <div className="inv-open-3 flex flex-col items-center gap-1">
            <p className="text-[0.875rem]">{LABEL.to}</p>
            <p className="font-display text-[1.375rem] font-semibold text-(--inv-primary) [overflow-wrap:anywhere]">{guestLabel(view)}</p>
            <p className="text-[0.8125rem]">di tempat</p>
          </div>
          <OpenButton className={`${invBtnPrimary} inv-open-3 mt-2`} />
        </div>
      </header>

      <main id="isi-undangan" tabIndex={-1} className="mx-auto flex max-w-xl flex-col gap-16 px-6 py-16 outline-none">
        {/* 3. Intro */}
        <section data-reveal className="flex flex-col items-center gap-4 text-center">
          <Flourish className="w-32" />
          <p className="font-display text-[1.125rem] italic leading-relaxed">{view.greeting || "Dengan penuh sukacita, kami mengundang Anda untuk hadir dan memberikan doa restu."}</p>
        </section>

        {/* Mempelai (wedding) */}
        {!view.agenda && view.couple.length ? (
          <section data-reveal aria-label="Mempelai" className="flex flex-col items-center gap-6 text-center">
            {view.couple.map((c, i) => (
              <div key={c.name} className="flex flex-col items-center gap-1">
                {i > 0 ? <p className="mb-5 font-display text-[2.5rem] leading-none text-(--inv-accent)" aria-hidden>&amp;</p> : null}
                <p className="font-display text-[1.75rem] text-(--inv-primary) [overflow-wrap:anywhere]">{c.name}</p>
                {c.detail ? <p className="text-[0.9375rem]">{c.detail}</p> : null}
              </div>
            ))}
          </section>
        ) : null}

        {/* 4. Detail acara */}
        <section data-reveal aria-labelledby="ec-jadwal" className="flex flex-col items-center gap-6">
          <Heading id="ec-jadwal">{view.agenda ? LABEL.agenda : LABEL.schedule}</Heading>
          <div className="grid w-full gap-4 @md:grid-cols-2">
            {view.sessions.map((s) => (
              <div key={s.id} className="relative flex flex-col items-center gap-1 border border-(--inv-accent) px-5 py-6 text-center">
                <span className="absolute inset-1.5 border border-(--inv-accent)/40" aria-hidden />
                <p className="font-display text-[1.5rem] text-(--inv-primary)">{s.name}</p>
                <p>{s.day}</p>
                <p className="font-semibold">{s.time}</p>
                <p className="text-[0.9375rem]">{s.place}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Countdown */}
        <section data-reveal aria-labelledby="ec-hitung" className="flex flex-col items-center gap-5 bg-(--inv-primary) px-4 py-8 text-(--inv-on-primary)">
          <h2 id="ec-hitung" className="font-display text-[1.25rem] italic">
            {view.agenda ? LABEL.countdownAgenda : LABEL.countdown}
          </h2>
          <Countdown
            target={view.startsAt}
            nowIso={view.nowIso}
            className="w-full max-w-sm divide-x divide-(--inv-accent)/50"
            numberClassName="font-display text-[2rem] leading-none"
            labelClassName="mt-1 text-[0.75rem] uppercase tracking-[0.2em]"
          />
        </section>

        {/* 6. Lokasi */}
        <section data-reveal aria-labelledby="ec-lokasi" className="flex flex-col items-center gap-5">
          <Heading id="ec-lokasi">Lokasi</Heading>
          <MapLink view={view} buttonClassName={invBtnOutline} />
        </section>

        {/* 7. Galeri */}
        {view.gallery.length ? (
          <section data-reveal aria-labelledby="ec-galeri" className="flex flex-col items-center gap-5">
            <Heading id="ec-galeri">{LABEL.gallery}</Heading>
            <GalleryGrid photos={view.gallery} variant="even" className="w-full [&_li]:border [&_li]:border-(--inv-accent) [&_li]:p-1" />
          </section>
        ) : null}

        {/* 8. RSVP */}
        <section data-reveal aria-labelledby="ec-rsvp" className="flex flex-col items-center gap-5">
          <Heading id="ec-rsvp">{LABEL.rsvp}</Heading>
          {view.rsvp ? <RsvpForm rsvp={view.rsvp} preview={view.mode === "preview"} className="w-full max-w-sm" /> : <GeneralNotice />}
        </section>

        {/* 9. Info tambahan */}
        {view.extraInfo ? (
          <section data-reveal aria-labelledby="ec-info" className="flex flex-col items-center gap-3 text-center">
            <Heading id="ec-info">{LABEL.info}</Heading>
            <p className="whitespace-pre-line">{view.extraInfo}</p>
          </section>
        ) : null}

        {/* 10. QR pribadi */}
        {view.qr ? (
          <section data-reveal aria-labelledby="ec-qr" className="flex flex-col items-center gap-5">
            <Heading id="ec-qr">{LABEL.qr}</Heading>
            <QrCard qr={view.qr} guestName={view.guest?.name ?? null} />
          </section>
        ) : null}
      </main>

      {/* 11. Footer */}
      <footer className="flex flex-col items-center gap-3 bg-(--inv-primary) px-6 pb-20 pt-12 text-center text-(--inv-on-primary)">
        <Flourish className="w-28 [&_path]:stroke-(--inv-accent)" />
        <p className="max-w-sm font-display italic">{view.closing}</p>
        <p className="font-display text-[1.75rem]">{view.hosts}</p>
        <p className="mt-6 text-[0.75rem] tracking-[0.2em]">UNDANGAN DIGITAL · DIGIVIT</p>
      </footer>
    </InvitationShell>
  );
}

function Heading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <h2 id={id} className="font-display text-[1.875rem] text-(--inv-primary)">
        {children}
      </h2>
      <span aria-hidden className="flex items-center gap-2">
        <span className="h-px w-10 bg-(--inv-accent)" />
        <span className="size-1.5 rotate-45 bg-(--inv-accent)" />
        <span className="h-px w-10 bg-(--inv-accent)" />
      </span>
    </div>
  );
}

/** Ornamen garis halus bergaya klasik (digambar saat pembukaan). */
function Flourish({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 40" className={className} aria-hidden fill="none">
      <path
        className="inv-draw stroke-(--inv-accent)"
        style={{ "--inv-dash": 420 } as React.CSSProperties}
        strokeWidth="1.2"
        d="M4 20h56c10 0 14-12 24-12s12 8 16 12c4-4 6-12 16-12s14 12 24 12h56M100 20c-4 6-10 10-16 10M100 20c4 6 10 10 16 10M92 20a8 8 0 0 0 16 0"
      />
    </svg>
  );
}

function CornerFlourish({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`pointer-events-none absolute size-14 ${className}`} aria-hidden fill="none">
      <path className="inv-draw stroke-(--inv-accent)" style={{ "--inv-dash": 220 } as React.CSSProperties} strokeWidth="1.2" d="M4 60V20C4 11 11 4 20 4h40M12 60V26c0-8 6-14 14-14h34M20 28c6 0 8-4 8-8M28 20c0 8 6 12 12 12" />
    </svg>
  );
}
