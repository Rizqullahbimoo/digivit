import { CalendarDays, Clock, MapPin } from "lucide-react";
import { Countdown } from "../_shared/countdown";
import { OpenButton } from "../_shared/open-button";
import { GalleryGrid, GeneralNotice, MapLink, Photo, ThankYou, guestLabel } from "../_shared/parts";
import { QrCard } from "../_shared/qr-card";
import { RsvpForm } from "../_shared/rsvp-form";
import { InvitationShell } from "../_shared/shell";
import { LABEL, invBtnOnPrimary, invBtnOutline } from "../_shared/ui";
import type { InvitationView } from "../_shared/view";

/**
 * Template 04 — FORMAL CORPORATE (prompt desain 9.5). Profesional & institusional: grid
 * geometris, pemisah tipis, bagian terstruktur, logo penyelenggara, agenda berurutan.
 * Champagne hanya aksen terbatas. Pembuka: reveal judul/logo + fade, tanpa animasi floral.
 */
export function FormalCorporate({ view }: { view: InvitationView }) {
  return (
    <InvitationShell view={view} radius="6px" code={view.rsvp?.code}>
      <ThankYou view={view} guestName={view.guest?.name ?? null} className="border-b border-(--inv-secondary)/30" />

      <header className="relative flex min-h-[var(--inv-screen,100svh)] flex-col overflow-hidden bg-(--inv-primary) text-(--inv-on-primary)">
        <GridLines />
        <div className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-8 px-6 py-12 @md:px-10 @4xl:grid @4xl:grid-cols-[1.2fr_1fr] @4xl:items-center @4xl:gap-12">
          <div className="flex flex-col gap-6">
            <div className="inv-open-fade flex items-center gap-3">
              {view.logo ? (
                <span className="flex h-12 items-center rounded-(--inv-radius) bg-white px-3">
                  <Photo photo={view.logo} priority width={240} height={96} className="h-8 w-auto object-contain" />
                </span>
              ) : null}
              <span className="text-[0.75rem] font-semibold uppercase tracking-[0.3em]">{view.title || "Undangan"}</span>
            </div>
            <h1 className="inv-open-1 text-[2.25rem] font-bold leading-[1.1] tracking-tight [overflow-wrap:anywhere] @md:text-[3rem]">{view.hosts}</h1>
            {view.organizer ? <p className="inv-open-2 text-[1.0625rem]">Diselenggarakan oleh {view.organizer.replace(/\s*\(DEMO\)$/, "")}</p> : null}
            <span className="inv-open-2 h-1 w-14 bg-(--inv-accent)" aria-hidden />
            <dl className="inv-open-2 grid gap-3 text-[0.9375rem] @md:grid-cols-3">
              <Fact icon={<CalendarDays aria-hidden />} label="Tanggal" value={view.date.full} />
              <Fact icon={<Clock aria-hidden />} label="Waktu" value={`${view.date.time} – selesai`} />
              <Fact icon={<MapPin aria-hidden />} label="Lokasi" value={view.venue.name} />
            </dl>
            <div className="inv-open-3 flex flex-col items-start gap-4 border-t border-(--inv-on-primary)/25 pt-5">
              <div>
                <p className="text-[0.8125rem] uppercase tracking-[0.2em]">{LABEL.to}</p>
                <p className="text-[1.25rem] font-semibold [overflow-wrap:anywhere]">{guestLabel(view)}</p>
              </div>
              <OpenButton className={invBtnOnPrimary} label="Lihat Undangan" />
            </div>
          </div>
          {view.cover ? (
            <Photo photo={view.cover} priority width={1080} height={1440} className="inv-open-fade aspect-[16/10] w-full rounded-(--inv-radius) @4xl:aspect-[4/5]" />
          ) : null}
        </div>
      </header>

      <main id="isi-undangan" tabIndex={-1} className="mx-auto flex max-w-3xl flex-col gap-14 px-6 py-16 outline-none @md:px-10">
        <section data-reveal className="flex flex-col gap-3">
          <p className="text-[1.125rem] leading-relaxed">{view.greeting || "Dengan hormat, kami mengundang Bapak/Ibu untuk menghadiri acara berikut."}</p>
        </section>

        <section data-reveal aria-labelledby="fc-agenda" className="flex flex-col gap-5">
          <Heading id="fc-agenda">{LABEL.agenda}</Heading>
          <ol className="relative flex flex-col">
            {view.sessions.map((s) => (
              <li key={s.id} className="grid grid-cols-[5.5rem_1fr] gap-4">
                <p className="pt-4 text-[0.9375rem] font-semibold tabular-nums">{s.time.replace(/ W(IB|ITA|IT)$/, "")}</p>
                <div className="relative border-l border-(--inv-secondary)/40 py-4 pl-5">
                  <span className="absolute -left-[5px] top-[1.35rem] size-2.5 rounded-full bg-(--inv-primary)" aria-hidden />
                  <p className="text-[1.0625rem] font-semibold">{s.name}</p>
                  <p className="text-[0.9375rem]">
                    {s.place} · {s.day}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <p className="text-[0.875rem]">Waktu dalam {view.date.time.split(" ").at(-1)}.</p>
        </section>

        <section data-reveal aria-labelledby="fc-hitung" className="flex flex-col gap-5">
          <Heading id="fc-hitung">{LABEL.countdownAgenda}</Heading>
          <Countdown
            target={view.startsAt}
            nowIso={view.nowIso}
            className="max-w-lg gap-2"
            cellClassName="rounded-(--inv-radius) border border-(--inv-secondary)/40 py-3"
            numberClassName="text-[1.75rem] font-bold leading-none text-(--inv-primary)"
            labelClassName="mt-1 text-[0.75rem] uppercase tracking-[0.15em]"
          />
        </section>

        <section data-reveal aria-labelledby="fc-lokasi" className="flex flex-col gap-5">
          <Heading id="fc-lokasi">Lokasi</Heading>
          <MapLink view={view} className="items-start rounded-(--inv-radius) border border-(--inv-secondary)/40 p-5 text-left" buttonClassName={invBtnOutline} />
        </section>

        {view.gallery.length ? (
          <section data-reveal aria-labelledby="fc-galeri" className="flex flex-col gap-5">
            <Heading id="fc-galeri">{LABEL.gallery}</Heading>
            <GalleryGrid photos={view.gallery} variant="even" className="[&_li]:rounded-(--inv-radius)" />
          </section>
        ) : null}

        <section data-reveal aria-labelledby="fc-rsvp" className="flex flex-col gap-5">
          <Heading id="fc-rsvp">{LABEL.rsvp}</Heading>
          {view.rsvp ? <RsvpForm rsvp={view.rsvp} preview={view.mode === "preview"} className="max-w-md" /> : <GeneralNotice className="mx-0 text-left" />}
        </section>

        {view.extraInfo ? (
          <section data-reveal aria-labelledby="fc-info" className="flex flex-col gap-3">
            <Heading id="fc-info">{LABEL.info}</Heading>
            <p className="whitespace-pre-line">{view.extraInfo}</p>
          </section>
        ) : null}

        {view.qr ? (
          <section data-reveal aria-labelledby="fc-qr" className="flex flex-col gap-5">
            <Heading id="fc-qr">{LABEL.qr}</Heading>
            <QrCard qr={view.qr} guestName={view.guest?.name ?? null} className="items-start [&>p]:text-left [&>div:last-child]:justify-start" />
          </section>
        ) : null}
      </main>

      <footer className="relative overflow-hidden bg-(--inv-primary) px-6 pb-24 pt-12 text-(--inv-on-primary) @md:px-10">
        <GridLines />
        <div className="relative mx-auto flex max-w-3xl flex-col gap-3">
          <p className="max-w-md">{view.closing}</p>
          <p className="text-[1.25rem] font-semibold">{view.organizer.replace(/\s*\(DEMO\)$/, "") || view.hosts}</p>
          <p className="mt-6 text-[0.75rem] uppercase tracking-[0.25em]">Undangan digital · Digivit</p>
        </div>
      </footer>
    </InvitationShell>
  );
}

function Heading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-6 w-1 bg-(--inv-accent)" aria-hidden />
      <h2 id={id} className="text-[1.375rem] font-bold tracking-tight text-(--inv-primary)">
        {children}
      </h2>
      <span className="h-px flex-1 bg-(--inv-secondary)/30" aria-hidden />
    </div>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex gap-2 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
      {icon}
      <div>
        <dt className="text-[0.75rem] uppercase tracking-[0.15em]">{label}</dt>
        <dd className="font-semibold">{value}</dd>
      </div>
    </div>
  );
}

/** Grid geometris tipis sebagai latar (dekoratif). */
function GridLines() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(var(--inv-on-primary)_1px,transparent_1px),linear-gradient(90deg,var(--inv-on-primary)_1px,transparent_1px)] [background-size:48px_48px]"
    />
  );
}
