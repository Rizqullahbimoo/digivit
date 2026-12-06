import { Countdown } from "../_shared/countdown";
import { OpenButton } from "../_shared/open-button";
import { GalleryGrid, GeneralNotice, MapLink, Photo, ThankYou, guestLabel } from "../_shared/parts";
import { QrCard } from "../_shared/qr-card";
import { RsvpForm } from "../_shared/rsvp-form";
import { InvitationShell } from "../_shared/shell";
import { LABEL, invBtnOutline, invBtnPrimary } from "../_shared/ui";
import type { InvitationView } from "../_shared/view";

/**
 * Template 02 — MODERN MINIMALIST (prompt desain 9.3). Bersih & kontemporer: tata letak
 * asimetris rata kiri, garis geometris, banyak ruang putih, sudut tegas. Tanpa ornamen
 * dekoratif yang tidak berfungsi. Pembuka: reveal tipografi + fade halus.
 */
export function ModernMinimalist({ view }: { view: InvitationView }) {
  let n = 0;
  const no = () => String(++n).padStart(2, "0");
  const names = view.agenda ? [view.hosts] : view.hosts.split(/\s*&\s*/);

  return (
    <InvitationShell view={view} radius="0px" code={view.rsvp?.code}>
      <ThankYou view={view} guestName={view.guest?.name ?? null} className="border-b border-(--inv-ink)/15" />

      {/* Cover */}
      <header className="grid min-h-[var(--inv-screen,100svh)] @4xl:grid-cols-[1.1fr_1fr]">
        <div className="relative order-2 flex flex-col justify-between gap-10 px-6 py-10 @md:px-10 @4xl:order-1 @4xl:py-16">
          <div className="flex items-center gap-3 text-[0.75rem] font-semibold uppercase tracking-[0.3em]">
            <span className="h-px w-8 bg-(--inv-ink)" aria-hidden />
            {view.title || (view.agenda ? "Undangan" : "The Wedding of")}
          </div>
          <div className="flex flex-col gap-6">
            <h1 className="inv-open-1 text-[3rem] font-bold leading-[0.95] tracking-tight [overflow-wrap:anywhere] @md:text-[4rem] @4xl:text-[4.5rem]">
              {names.map((part, i) => (
                <span key={i} className="block">
                  {i > 0 ? <span className="font-display text-[0.55em] font-normal italic">&amp; </span> : null}
                  {part}
                </span>
              ))}
            </h1>
            <div className="inv-open-2 flex items-end gap-4">
              <p className="text-[2rem] font-light tabular-nums leading-none tracking-tight @md:text-[2.5rem]">{view.date.numeric}</p>
              <span className="mb-2 h-px flex-1 bg-(--inv-accent)" aria-hidden />
            </div>
            <p className="inv-open-2 text-[0.9375rem]">
              {view.date.weekday} · {view.date.time} · {view.venue.name}
            </p>
          </div>
          <div className="inv-open-3 flex flex-col items-start gap-4">
            <div className="border-l-2 border-(--inv-primary) pl-4">
              <p className="text-[0.8125rem] uppercase tracking-[0.2em]">{LABEL.to}</p>
              <p className="text-[1.25rem] font-semibold [overflow-wrap:anywhere]">{guestLabel(view)}</p>
            </div>
            <OpenButton className={invBtnPrimary} />
          </div>
        </div>
        <div className="relative order-1 @4xl:order-2">
          {view.cover ? (
            <Photo photo={view.cover} priority width={1080} height={1440} className="inv-open-fade aspect-[4/5] size-full max-h-[62svh] @4xl:max-h-none @4xl:aspect-auto" />
          ) : (
            <div className="aspect-[4/5] max-h-[50svh] w-full bg-(--inv-accent)/40 @4xl:aspect-auto @4xl:h-full @4xl:max-h-none" aria-hidden />
          )}
          <span className="absolute bottom-6 left-6 hidden h-24 w-24 border border-(--inv-bg) @md:block" aria-hidden />
        </div>
      </header>

      <main id="isi-undangan" tabIndex={-1} className="mx-auto flex max-w-3xl flex-col gap-20 px-6 py-20 outline-none @md:px-10">
        <section data-reveal className="grid gap-6 @2xl:grid-cols-[8rem_1fr]">
          <Label no={no()} title="Pembuka" />
          <p className="text-[1.25rem] leading-relaxed @md:text-[1.5rem]">{view.greeting || "Dengan penuh sukacita, kami mengundang Anda untuk hadir dan merayakan bersama kami."}</p>
        </section>

        {!view.agenda && view.couple.length ? (
          <section data-reveal aria-label="Mempelai" className="grid gap-6 @2xl:grid-cols-[8rem_1fr]">
            <Label no={no()} title="Mempelai" />
            <div className="grid gap-8 @md:grid-cols-2">
              {view.couple.map((c) => (
                <div key={c.name} className="flex flex-col gap-2 border-t border-(--inv-ink) pt-4">
                  <p className="text-[1.5rem] font-semibold tracking-tight [overflow-wrap:anywhere]">{c.name}</p>
                  {c.detail ? <p className="text-[0.9375rem]">{c.detail}</p> : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section data-reveal aria-labelledby="mm-jadwal" className="grid gap-6 @2xl:grid-cols-[8rem_1fr]">
          <Label no={no()} title={view.agenda ? LABEL.agenda : LABEL.schedule} id="mm-jadwal" />
          <ol className="flex flex-col">
            {view.sessions.map((s) => (
              <li key={s.id} className="grid gap-1 border-t border-(--inv-ink)/20 py-5 last:border-b @md:grid-cols-[1fr_auto] @md:items-baseline">
                <div>
                  <p className="text-[1.25rem] font-semibold">{s.name}</p>
                  <p className="text-[0.9375rem]">{s.place}</p>
                </div>
                <p className="text-[0.9375rem] @md:text-right">
                  <span className="font-semibold tabular-nums">{s.time}</span>
                  <br />
                  {s.day}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section data-reveal aria-labelledby="mm-hitung" className="grid gap-6 @2xl:grid-cols-[8rem_1fr]">
          <Label no={no()} title={view.agenda ? LABEL.countdownAgenda : "Hitung Mundur"} id="mm-hitung" />
          <Countdown
            target={view.startsAt}
            nowIso={view.nowIso}
            className="max-w-md text-left [&>div]:items-start"
            numberClassName="text-[2.5rem] font-light leading-none tracking-tight @md:text-[3.5rem]"
            labelClassName="mt-2 text-[0.75rem] uppercase tracking-[0.2em]"
          />
        </section>

        <section data-reveal aria-labelledby="mm-lokasi" className="grid gap-6 @2xl:grid-cols-[8rem_1fr]">
          <Label no={no()} title="Lokasi" id="mm-lokasi" />
          <MapLink view={view} className="items-start text-left" buttonClassName={invBtnOutline} />
        </section>

        {view.gallery.length ? (
          <section data-reveal aria-labelledby="mm-galeri" className="flex flex-col gap-6">
            <Label no={no()} title={LABEL.gallery} id="mm-galeri" />
            <GalleryGrid photos={view.gallery} variant="feature" />
          </section>
        ) : null}

        <section data-reveal aria-labelledby="mm-rsvp" className="grid gap-6 @2xl:grid-cols-[8rem_1fr]">
          <Label no={no()} title="RSVP" id="mm-rsvp" />
          <div className="flex flex-col gap-4">
            <p className="text-[1.5rem] font-semibold tracking-tight">{LABEL.rsvp}</p>
            {view.rsvp ? <RsvpForm rsvp={view.rsvp} preview={view.mode === "preview"} className="max-w-md" /> : <GeneralNotice className="mx-0 text-left" />}
          </div>
        </section>

        {view.extraInfo ? (
          <section data-reveal aria-labelledby="mm-info" className="grid gap-6 @2xl:grid-cols-[8rem_1fr]">
            <Label no={no()} title={LABEL.info} id="mm-info" />
            <p className="whitespace-pre-line text-[1.0625rem]">{view.extraInfo}</p>
          </section>
        ) : null}

        {view.qr ? (
          <section data-reveal aria-labelledby="mm-qr" className="grid gap-6 @2xl:grid-cols-[8rem_1fr]">
            <Label no={no()} title="QR" id="mm-qr" />
            <div className="flex flex-col items-start gap-4">
              <p className="text-[1.5rem] font-semibold tracking-tight">{LABEL.qr}</p>
              <QrCard qr={view.qr} guestName={view.guest?.name ?? null} className="items-start [&>p]:text-left [&>div:last-child]:justify-start" />
            </div>
          </section>
        ) : null}
      </main>

      <footer className="bg-(--inv-primary) px-6 pb-24 pt-16 text-(--inv-on-primary) @md:px-10">
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
          <span className="h-px w-16 bg-(--inv-accent)" aria-hidden />
          <p className="max-w-md text-[1.125rem]">{view.closing}</p>
          <p className="text-[2rem] font-bold tracking-tight [overflow-wrap:anywhere]">{view.hosts}</p>
          <p className="text-[0.75rem] uppercase tracking-[0.3em]">Undangan digital · Digivit</p>
        </div>
      </footer>
    </InvitationShell>
  );
}

function Label({ no, title, id }: { no: string; title: string; id?: string }) {
  return (
    <div className="flex items-baseline gap-3 @2xl:flex-col @2xl:gap-1">
      <span className="text-[0.8125rem] font-semibold tabular-nums" aria-hidden>
        {no}
      </span>
      <h2 id={id} className="text-[0.8125rem] font-semibold uppercase tracking-[0.25em]">
        {title}
      </h2>
      <span className="h-px flex-1 bg-(--inv-ink)/20 @2xl:hidden" aria-hidden />
    </div>
  );
}
