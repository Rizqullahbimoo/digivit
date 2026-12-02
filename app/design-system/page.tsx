import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { BrandSection } from "@/components/design-system/brand-section";
import { ButtonsSection } from "@/components/design-system/buttons-section";
import { BadgesSection, CardsSection } from "@/components/design-system/cards-badges-section";
import { ColorSection } from "@/components/design-system/color-section";
import { FeedbackSection } from "@/components/design-system/feedback-section";
import { FormsSection } from "@/components/design-system/forms-section";
import { FoundationsSection } from "@/components/design-system/foundations-section";
import { StatesSection } from "@/components/design-system/states-section";
import { TableSection } from "@/components/design-system/table-section";
import { TypographySection } from "@/components/design-system/typography-section";

const NAV = [
  ["brand", "Logo"],
  ["warna", "Warna"],
  ["tipografi", "Tipografi"],
  ["fondasi", "Fondasi"],
  ["tombol", "Tombol"],
  ["form", "Form"],
  ["card", "Card"],
  ["badge", "Badge"],
  ["tabel", "Tabel"],
  ["dialog", "Dialog & Toast"],
  ["state", "State"],
] as const;

export default function DesignSystemPage() {
  return (
    <>
      <a
        href="#konten"
        className="sr-only z-50 rounded-button bg-navy-900 px-4 py-3 text-button text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Lewati ke konten
      </a>

      <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur-md">
        <div className="container-app flex h-16 items-center justify-between gap-4">
          <a href="#brand" className="focus-ring -mx-1 flex h-11 items-center rounded-input px-1" aria-label="Digivit — ke bagian atas">
            <Logo title="" className="h-8" />
          </a>
          <div className="flex items-center gap-2">
            <Badge tone="gold">Tahap 1</Badge>
            <span className="hidden text-body-sm font-medium text-fg-muted sm:inline">Design System v0.1</span>
          </div>
        </div>
        <nav aria-label="Bagian design system" className="border-t border-border">
          <ul className="container-app flex gap-1 overflow-x-auto py-1.5 [scrollbar-width:none]">
            {NAV.map(([id, label]) => (
              <li key={id} className="shrink-0">
                <a
                  href={`#${id}`}
                  className="focus-ring inline-flex h-11 items-center rounded-button px-3 text-body-sm font-medium text-fg-muted transition-colors duration-[120ms] hover:bg-gray-100 hover:text-fg"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main id="konten" className="container-app pb-24">
        <div className="relative overflow-hidden py-14 md:py-20">
          <div className="flex max-w-3xl flex-col gap-5 animate-editorial-in">
            <p className="text-caption font-semibold uppercase tracking-[0.16em] text-gold-700">
              Digivit Design System
            </p>
            <h1 className="text-display font-display text-navy-900">
              Beautiful for Guests. <span className="text-navy-700">Effortless for Clients.</span> Powerful for
              Operators.
            </h1>
            <p className="max-w-2xl text-body-lg text-fg-muted">
              Fondasi visual Digivit: logo, token warna, tipografi, spacing, dan komponen dasar beserta seluruh state
              interaksinya. Semua angka dan nama di halaman ini adalah data <strong className="text-fg">DEMO</strong>.
            </p>
          </div>
          <svg
            aria-hidden
            viewBox="0 0 200 200"
            className="pointer-events-none absolute right-0 top-10 hidden size-64 text-gold-200 lg:block"
            fill="none"
          >
            <circle cx="100" cy="100" r="90" stroke="currentColor" strokeWidth="1" />
            <circle cx="100" cy="100" r="60" stroke="currentColor" strokeWidth="1" strokeDasharray="2 6" />
            <circle cx="163.6" cy="36.4" r="7" className="fill-gold-500" />
          </svg>
        </div>

        <BrandSection />
        <ColorSection />
        <TypographySection />
        <FoundationsSection />
        <ButtonsSection />
        <FormsSection />
        <CardsSection />
        <BadgesSection />
        <TableSection />
        <FeedbackSection />
        <StatesSection />
      </main>

      <footer className="border-t border-border bg-white">
        <div className="container-app flex flex-col items-start justify-between gap-3 py-8 sm:flex-row sm:items-center">
          <Logo title="Digivit" className="h-7" />
          <p className="text-body-sm text-fg-muted">Undangan Digital. Kehadiran Lebih Berkesan.</p>
        </div>
      </footer>
    </>
  );
}
