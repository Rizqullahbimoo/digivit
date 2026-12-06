import { CheckCircle2, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { LABEL } from "./ui";
import type { InvitationPhoto, InvitationView } from "./view";

/** Foto undangan: ukuran tetap (tanpa CLS), lazy kecuali sampul. */
export function Photo({ photo, className, priority = false, width = 1080, height = 810 }: { photo: InvitationPhoto; className?: string; priority?: boolean; width?: number; height?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- foto WebP terkompresi dari route undangan
    <img
      src={photo.src}
      alt={photo.alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
      className={cn("block object-cover", className)}
    />
  );
}

/** Galeri: dimuat bertahap (lazy), grid sesuai gaya template. */
export function GalleryGrid({ photos, variant, className }: { photos: InvitationPhoto[]; variant: "even" | "feature" | "arch"; className?: string }) {
  if (!photos.length) return null;
  return (
    <ul className={cn("grid grid-cols-2 gap-2", variant !== "feature" && (photos.length === 4 ? "@2xl:grid-cols-4" : photos.length % 3 === 0 ? "@2xl:grid-cols-3" : ""), variant === "feature" && "@2xl:grid-cols-3", className)}>
      {photos.map((p, i) => {
        const last = i === photos.length - 1 && i > 0;
        // Mode "feature": foto terakhir melebar agar tidak ada foto yatim di baris terakhir.
        const wideMobile = variant === "feature" && last && (photos.length - 1) % 2 === 1;
        const restDesk = photos.length > 3 ? (photos.length - 3) % 3 : 0;
        const wideDesk = variant === "feature" && last ? restDesk : 0;
        return (
          <li
            key={p.src}
            className={cn(
              "overflow-hidden",
              variant === "feature" && i === 0 && "col-span-2 @2xl:col-span-2 @2xl:row-span-2",
              wideMobile ? "col-span-2" : "",
              variant === "feature" && last && (wideDesk === 1 ? "@2xl:col-span-3" : wideDesk === 2 ? "@2xl:col-span-2" : "@2xl:col-span-1"),
              variant === "arch" && "rounded-t-full",
            )}
          >
            <Photo
              photo={p}
              className={cn(
                "size-full",
                variant === "feature" && i === 0 ? "aspect-[4/3]" : wideMobile ? "aspect-[2/1]" : "aspect-square",
                variant === "feature" && last && (wideDesk === 1 ? "@2xl:aspect-[3/1]" : wideDesk === 2 ? "@2xl:aspect-[2/1]" : "@2xl:aspect-square"),
              )}
            />
          </li>
        );
      })}
    </ul>
  );
}

/** Lokasi + tombol Google Maps (tanpa embed berat agar cepat di jaringan seluler). */
export function MapLink({ view, className, buttonClassName }: { view: InvitationView; className?: string; buttonClassName: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-3 text-center", className)}>
      <MapPin aria-hidden className="size-7" />
      <p className="text-[1.0625rem] font-semibold">{view.venue.name}</p>
      {view.venue.address ? <p className="max-w-sm">{view.venue.address}</p> : null}
      {view.venue.mapUrl ? (
        <a href={view.venue.mapUrl} target="_blank" rel="noopener noreferrer" className={buttonClassName}>
          <MapPin aria-hidden /> {LABEL.map}
        </a>
      ) : null}
    </div>
  );
}

/** Halaman terima kasih setelah check-in (US-T03, prompt desain 11). */
export function ThankYou({ view, guestName, className }: { view: Pick<InvitationView, "checkin" | "eventName">; guestName: string | null; className?: string }) {
  if (!view.checkin) return null;
  return (
    <section aria-labelledby="terima-kasih" className={cn("inv-open-1 flex flex-col items-center gap-2 px-6 py-8 text-center", className)}>
      <CheckCircle2 aria-hidden className="size-10" />
      <h2 id="terima-kasih" className="text-[1.5rem] font-semibold leading-tight">
        Terima Kasih Telah Hadir{guestName ? `, ${guestName}` : ""}
      </h2>
      <p>Selamat menikmati acara kami.</p>
      <p className="text-[0.9375rem]">
        {view.eventName} · {view.checkin.date} · Sudah hadir pukul {view.checkin.time}
      </p>
    </section>
  );
}

/** Pengganti RSVP & QR pada link umum /i (tanpa data pribadi). */
export function GeneralNotice({ className }: { className?: string }) {
  return <p className={cn("mx-auto max-w-sm text-center", className)}>Konfirmasi kehadiran dan QR masuk tersedia di link pribadi yang dikirim kepada Anda.</p>;
}

export function guestLabel(view: InvitationView) {
  return view.guest?.name ?? LABEL.generalGuest;
}
