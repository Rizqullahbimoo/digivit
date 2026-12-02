import { Logo, LogoMark, LogoWordmark } from "@/components/brand/logo";
import { Code, Section, Specimen, Sub } from "./section";

export function BrandSection() {
  return (
    <Section
      id="brand"
      eyebrow="01 · Brand"
      title="Logo Digivit"
      description={
        <>
          Konsep <em>The Connected Moment</em>: huruf D dibentuk dari tiang dan busur yang menyerupai bingkai/portal
          undangan. Busurnya terbuka, dan celah itu disambung oleh satu titik emas — tamu yang datang dan tercatat.
          Logo ini sementara dan bisa diganti lewat <Code>components/brand/logo-paths.ts</Code>.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Sub title="Primary" description="Simbol + wordmark. Header, sidebar, invoice.">
          <Specimen className="flex min-h-40 flex-col items-center justify-center gap-6">
            <Logo className="h-10" />
            <Logo layout="stacked" className="h-20" title="Digivit (bertumpuk)" />
          </Specimen>
        </Sub>
        <Sub title="Secondary" description="Wordmark horizontal. Ruang sempit, footer, PDF.">
          <Specimen className="flex min-h-40 items-center justify-center">
            <LogoWordmark className="h-6" />
          </Specimen>
        </Sub>
        <Sub title="Icon mark" description="Simbol saja. Favicon, avatar WhatsApp, QR.">
          <Specimen className="flex min-h-40 items-center justify-center gap-6">
            <LogoMark className="size-16" />
            <LogoMark className="size-10" />
            <LogoMark className="size-6" />
            {/* Favicon (app/icon.svg) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="Favicon Digivit" width={32} height={32} className="size-8" />
          </Specimen>
        </Sub>
      </div>

      <Sub title="Di atas latar gelap & monokrom">
        <div className="grid gap-4 md:grid-cols-3">
          <Specimen dark className="flex min-h-32 items-center justify-center">
            <Logo tone="inverse" className="h-10" />
          </Specimen>
          <Specimen className="flex min-h-32 items-center justify-center bg-ivory">
            <Logo className="h-10" />
          </Specimen>
          <Specimen className="flex min-h-32 items-center justify-center text-gray-900">
            <Logo tone="mono" className="h-10" title="Digivit (monokrom)" />
          </Specimen>
        </div>
      </Sub>

      <Sub
        title="File statis"
        description="Untuk invoice, laporan PDF, media sosial, dan pihak luar. Semua berupa path (tanpa font), tajam di semua ukuran."
      >
        <ul className="grid gap-2 text-body-sm sm:grid-cols-2">
          {[
            "public/brand/digivit-logo-primary.svg",
            "public/brand/digivit-logo-primary-inverse.svg",
            "public/brand/digivit-logo-stacked.svg",
            "public/brand/digivit-wordmark.svg",
            "public/brand/digivit-mark.svg",
            "public/brand/digivit-avatar.svg",
            "app/icon.svg (favicon)",
          ].map((f) => (
            <li key={f}>
              <Code>{f}</Code>
            </li>
          ))}
        </ul>
      </Sub>
    </Section>
  );
}
