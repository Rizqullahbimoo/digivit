import { CalendarDays, CheckCircle2, MapPin } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { QrCard } from "@/templates/undangan/_shared/qr-card";

type Props = {
  guest: { name: string };
  event: { name: string; day: string; time: string; venueName: string; venueAddress: string; mapUrl: string | null };
  checkin: { time: string; date: string } | null;
  qr: { svg: string; pngUrl: string | null; demo: boolean };
};

/** PRD T1: halaman QR tamu sederhana, dipakai saat undangan online belum terbit / tidak dipesan. */
export function BasicQrPage({ guest, event, checkin, qr }: Props) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-md items-center px-4">
          <Logo className="h-6" />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6">
        {checkin ? (
          <div role="status" className="flex items-start gap-3 rounded-lg border border-success/25 bg-success-bg p-4 text-success-fg">
            <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-semibold">Terima kasih atas kehadiran Anda</p>
              <p className="text-body-sm">
                Tercatat hadir {checkin.date}, pukul {checkin.time}.
              </p>
            </div>
          </div>
        ) : null}
        <section className="flex flex-col gap-1">
          <p className="text-caption font-semibold uppercase tracking-wider text-fg-muted">Kepada Yth.</p>
          <h1 className="text-h2 [overflow-wrap:anywhere]">{guest.name}</h1>
          <p className="text-body-sm text-fg-muted">Anda diundang ke {event.name}</p>
        </section>
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 text-body-sm">
          <p className="flex gap-2">
            <CalendarDays aria-hidden className="mt-0.5 size-4 shrink-0 text-fg-muted" />
            <span>
              {event.day}, {event.time}
            </span>
          </p>
          <p className="flex gap-2">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-fg-muted" />
            <span>
              <span className="font-semibold">{event.venueName}</span>
              <br />
              {event.venueAddress}
              {event.mapUrl ? (
                <>
                  <br />
                  <a href={event.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-navy-700 underline underline-offset-2">
                    Buka Google Maps
                  </a>
                </>
              ) : null}
            </span>
          </p>
        </section>
        <section aria-labelledby="qr-h" className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface p-5 text-navy-900 [--inv-primary:var(--color-navy-900)] [--inv-on-primary:white] [--inv-bg:white] [--inv-ink:var(--color-navy-900)] [--inv-radius:10px]">
          <h2 id="qr-h" className="text-h4">
            QR Masuk Anda
          </h2>
          <QrCard qr={qr} guestName={guest.name} />
        </section>
      </main>
      <footer className="py-6 text-center text-caption text-fg-muted">Buku tamu digital · Digivit</footer>
    </div>
  );
}

/** PRD T7: link tidak valid, pesan ramah + kontak vendor. */
export function InvalidGuestLink({ vendor }: { vendor: { name: string; whatsapp: string } }) {
  const wa = vendor.whatsapp.replace(/\D/g, "").replace(/^0/, "62");
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-canvas px-6 text-center">
      <Logo className="h-7" />
      <div className="flex max-w-sm flex-col gap-2">
        <h1 className="text-h3">Link undangan tidak ditemukan</h1>
        <p className="text-body-sm text-fg-muted">Link ini salah ketik atau sudah tidak berlaku. Coba buka lagi dari pesan undangan, atau hubungi penyelenggara acara.</p>
      </div>
      {wa ? (
        <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="btn-raised inline-flex min-h-11 items-center rounded-md bg-navy-900 px-5 font-semibold text-white">
          Hubungi {vendor.name}
        </a>
      ) : null}
    </div>
  );
}
