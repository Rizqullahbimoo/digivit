import {
  CalendarDays,
  ClipboardList,
  CreditCard,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  Mail,
  ScanLine,
  Settings,
  Users,
} from "lucide-react";
import { breakpoints, motion, radii, shadows, spacing } from "@/lib/design-tokens";
import { Code, Section, Specimen, Sub } from "./section";

const ICONS = [
  { Icon: LayoutDashboard, name: "Dashboard" },
  { Icon: ClipboardList, name: "Pesanan" },
  { Icon: CalendarDays, name: "Acara" },
  { Icon: Users, name: "Tamu" },
  { Icon: Mail, name: "Undangan" },
  { Icon: CreditCard, name: "Pembayaran" },
  { Icon: FileSpreadsheet, name: "Laporan" },
  { Icon: Settings, name: "Pengaturan" },
  { Icon: ScanLine, name: "Check-in" },
  { Icon: Download, name: "Unduh" },
];

export function FoundationsSection() {
  return (
    <Section
      id="fondasi"
      eyebrow="04 · Fondasi"
      title="Spacing, grid, radius, shadow, motion, ikon"
    >
      <Sub
        title="Spacing (kelipatan 4px)"
        description={
          <>
            Sama dengan skala bawaan Tailwind: <Code>space-N</Code> = <Code>p-N</Code> / <Code>gap-N</Code> = N × 4px.
          </>
        }
      >
        <Specimen>
          <ul className="flex flex-col gap-2.5">
            {spacing.map((s) => (
              <li key={s.token} className="flex items-center gap-4">
                <span className="w-20 shrink-0 font-mono text-caption text-fg-muted">{s.token}</span>
                <span className="w-12 shrink-0 text-right font-mono text-caption tabular-nums text-fg">{s.px}px</span>
                <span className="h-3 rounded-[3px] bg-navy-700" style={{ width: s.px }} />
              </li>
            ))}
          </ul>
        </Specimen>
      </Sub>

      <Sub
        title="Grid & breakpoint"
        description={
          <>
            Container <Code>container-app</Code> (maks. 1280px, padding 16/24/32px) dan grid <Code>grid-app</Code>{" "}
            (4/8/12 kolom). Contoh di bawah mengikuti lebar layar Anda.
          </>
        }
      >
        <Specimen className="flex flex-col gap-5">
          <div className="grid-app">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className={`h-12 items-center justify-center rounded-[6px] bg-gold-200/60 text-caption text-gold-700 ${
                  i < 4 ? "flex" : i < 8 ? "hidden md:flex" : "hidden lg:flex"
                }`}
              >
                {i + 1}
              </div>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-body-sm">
              <caption className="sr-only">Breakpoint</caption>
              <thead>
                <tr className="border-b border-border text-caption uppercase tracking-wide text-fg-muted">
                  <th scope="col" className="py-2 pr-4 font-semibold">Perangkat</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Lebar</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Token</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Kolom</th>
                  <th scope="col" className="py-2 font-semibold">Padding</th>
                </tr>
              </thead>
              <tbody>
                {breakpoints.map((b) => (
                  <tr key={b.name} className="border-b border-border last:border-0">
                    <td className="py-2.5 pr-4 font-medium text-fg">{b.name}</td>
                    <td className="py-2.5 pr-4">{b.range}</td>
                    <td className="py-2.5 pr-4 font-mono text-caption">{b.token}</td>
                    <td className="py-2.5 pr-4">{b.columns}</td>
                    <td className="py-2.5">{b.padding}px</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Specimen>
      </Sub>

      <div className="grid gap-10 lg:grid-cols-2">
        <Sub title="Radius">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4">
            {radii.map((r) => (
              <div key={r.token} className="flex flex-col items-center gap-2">
                <div
                  className="size-16 border-2 border-navy-700 bg-gray-50"
                  style={{ borderRadius: r.px === 999 ? 999 : r.px }}
                />
                <p className="text-center text-caption text-fg">{r.name}</p>
                <p className="font-mono text-caption text-fg-muted">{r.px === 999 ? "999px" : `${r.px}px`}</p>
              </div>
            ))}
          </div>
        </Sub>

        <Sub title="Shadow" description="Halus, tanpa bayangan hitam tebal.">
          <div className="grid gap-4 rounded-card bg-gray-100 p-5 sm:grid-cols-3">
            {shadows.map((s) => (
              <div key={s.token} className="flex flex-col gap-1 rounded-card bg-white p-4" style={{ boxShadow: `var(--${s.token})` }}>
                <p className="text-body-sm font-semibold text-fg">{s.name}</p>
                <p className="font-mono text-caption text-fg-muted">{s.token}</p>
              </div>
            ))}
          </div>
        </Sub>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <Sub
          title="Motion"
          description="Arahkan kursor/ketuk untuk melihat durasi. Dimatikan otomatis bila pengguna memilih reduced motion."
        >
          <ul className="flex flex-col gap-3">
            {motion.map((m) => (
              <li key={m.name} className="group flex items-center gap-4 rounded-card border border-border bg-surface p-3" tabIndex={0}>
                <span className="w-24 shrink-0">
                  <span className="block text-body-sm font-semibold text-fg">{m.name}</span>
                  <span className="font-mono text-caption text-fg-muted">{m.ms}ms</span>
                </span>
                <span className="relative h-2 flex-1 rounded-pill bg-gray-100">
                  <span
                    className="absolute left-0 top-1/2 size-4 -translate-y-1/2 rounded-full bg-gold-500 ease-out group-hover:left-[calc(100%-1rem)] group-focus-visible:left-[calc(100%-1rem)]"
                    style={{ transitionProperty: "left", transitionDuration: `${m.ms}ms` }}
                  />
                </span>
                <span className="hidden w-40 text-caption text-fg-muted sm:block">{m.usage}</span>
              </li>
            ))}
          </ul>
          <p className="text-body-sm text-fg-muted">
            Easing: <Code>ease-out</Code> untuk interaksi, <Code>ease-in-out</Code> untuk transisi layout.
          </p>
        </Sub>

        <Sub title="Ikon" description="Lucide, outline, stroke 1.75–2px, ukuran 16/20/24px. Tanpa emoji sebagai ikon navigasi.">
          <Specimen>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
              {ICONS.map(({ Icon, name }) => (
                <li key={name} className="flex items-center gap-3 text-body-sm text-fg">
                  <span className="flex size-10 items-center justify-center rounded-input bg-gray-100 text-navy-900">
                    <Icon aria-hidden className="size-5" strokeWidth={1.75} />
                  </span>
                  {name}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-end gap-5 border-t border-border pt-4 text-navy-900">
              <ScanLine aria-hidden className="size-4" strokeWidth={2} />
              <ScanLine aria-hidden className="size-5" strokeWidth={1.75} />
              <ScanLine aria-hidden className="size-6" strokeWidth={1.75} />
              <span className="text-caption text-fg-muted">16 · 20 · 24px</span>
            </div>
          </Specimen>
        </Sub>
      </div>
    </Section>
  );
}
