import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Layout masuk klien (desain 7.1): kiri form, kanan visual editorial acara; mobile form penuh. */
export default function ClientAuthLayout({ children }: LayoutProps<"/klien">) {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col bg-surface px-4 py-8 sm:px-10">
        <Link href="/" className="focus-ring flex h-11 w-fit items-center rounded-button" aria-label="Digivit — Beranda">
          <Logo className="h-8" />
        </Link>
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </main>
        <p className="text-center text-caption text-fg-muted">
          Butuh bantuan? Hubungi admin Digivit lewat WhatsApp yang tertera di invoice atau halaman{" "}
          <Link href="/paket" className="focus-ring rounded font-semibold text-navy-900 underline underline-offset-2">
            Paket
          </Link>
          .
        </p>
      </div>
      <EditorialPanel />
    </div>
  );
}

function EditorialPanel() {
  return (
    <aside aria-hidden className="relative hidden overflow-hidden bg-navy-900 text-white lg:flex lg:flex-col lg:justify-end">
      <svg viewBox="0 0 600 700" className="absolute inset-x-0 top-0 h-[58%] w-full" preserveAspectRatio="xMidYMid meet" fill="none">
        <rect x="70" y="90" width="460" height="560" rx="6" className="stroke-gold-500/50" strokeWidth="1.5" />
        <rect x="92" y="112" width="416" height="516" rx="4" className="stroke-gold-200/25" strokeWidth="1" />
        <circle cx="508" cy="112" r="14" className="fill-gold-500" />
        <path d="M200 300 h200 M240 330 h120" className="stroke-gold-200/40" strokeWidth="1" />
        <circle cx="300" cy="420" r="70" className="stroke-gold-200/20" strokeWidth="1" />
      </svg>
      <div className="relative p-12">
        <p className="text-caption font-semibold uppercase tracking-[0.25em] text-gold-200">Digivit</p>
        <p className="mt-3 max-w-md font-display text-[2.25rem] leading-tight text-white">Setiap tamu disambut dengan rapi, sejak undangan pertama.</p>
        <p className="mt-3 max-w-md text-body-sm text-white/75">Pantau pesanan, setujui undangan, dan lihat kehadiran tamu Anda dari satu tempat.</p>
      </div>
    </aside>
  );
}
