import { Check, X } from "lucide-react";
import { contrastRatio, passesAA } from "@/lib/contrast";
import { brandColors, neutralColors, semanticColors, uiAliases, type ColorToken } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { Code, Section, Sub } from "./section";

function Swatch({ c }: { c: ColorToken }) {
  const onWhite = contrastRatio(c.hex, "#FFFFFF");
  return (
    <li className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="h-20 border-b border-border" style={{ backgroundColor: `var(--color-${c.token})` }} />
      <div className="flex flex-col gap-0.5 p-3">
        <p className="text-body-sm font-semibold text-fg">{c.name}</p>
        <p className="font-mono text-caption text-fg-muted">
          {c.hex} · {c.token}
        </p>
        <p className="text-caption text-fg-muted">{c.usage}</p>
        <p className="mt-1 text-caption text-fg-muted">vs putih {onWhite.toFixed(2)}:1</p>
      </div>
    </li>
  );
}

const PAIRS: { fg: string; bg: string; label: string; kind: "text" | "large" | "ui" }[] = [
  { fg: "#14243A", bg: "#FFFFFF", label: "Navy 900 di putih (heading)", kind: "text" },
  { fg: "#334155", bg: "#FFFFFF", label: "Gray 700 di putih (teks isi)", kind: "text" },
  { fg: "#5B6A80", bg: "#FFFFFF", label: "Muted di putih (teks sekunder)", kind: "text" },
  { fg: "#5B6A80", bg: "#F8F6F1", label: "Muted di ivory", kind: "text" },
  { fg: "#5B6A80", bg: "#F1F5F9", label: "Muted di gray 100", kind: "text" },
  { fg: "#64748B", bg: "#FFFFFF", label: "Placeholder di putih", kind: "text" },
  { fg: "#FFFFFF", bg: "#14243A", label: "Putih di navy (tombol primary)", kind: "text" },
  { fg: "#14243A", bg: "#C5A46D", label: "Navy di gold (tombol accent)", kind: "text" },
  { fg: "#C5A46D", bg: "#14243A", label: "Gold di navy (aksen di latar gelap)", kind: "text" },
  { fg: "#7A5F2C", bg: "#FFFFFF", label: "Gold 700 di putih (teks emas kecil)", kind: "text" },
  { fg: "#7A5F2C", bg: "#F8F6F1", label: "Gold 700 di ivory", kind: "text" },
  { fg: "#FFFFFF", bg: "#C24141", label: "Putih di danger (tombol danger)", kind: "text" },
  { fg: "#137A52", bg: "#E8F7EF", label: "Success fg di success bg (badge)", kind: "text" },
  { fg: "#94600F", bg: "#FFF5DF", label: "Warning fg di warning bg (badge)", kind: "text" },
  { fg: "#A83636", bg: "#FDECEC", label: "Danger fg di danger bg (badge)", kind: "text" },
  { fg: "#1D4ED8", bg: "#EFF6FF", label: "Info fg di info bg (badge)", kind: "text" },
  { fg: "#8391A6", bg: "#FFFFFF", label: "Border strong (batas input)", kind: "ui" },
  { fg: "#1D3552", bg: "#FFFFFF", label: "Ring fokus", kind: "ui" },
  { fg: "#C5A46D", bg: "#FFFFFF", label: "Gold 500 di putih — hanya dekorasi", kind: "text" },
];

export function ColorSection() {
  return (
    <Section
      id="warna"
      eyebrow="02 · Warna"
      title="Palet warna"
      description={
        <>
          Token tersedia sebagai utilitas Tailwind (<Code>bg-navy-900</Code>, <Code>text-fg-muted</Code>) dan CSS
          variable (<Code>var(--color-navy-900)</Code>). Proporsi dashboard: 65% putih/neutral, 20% navy, 10% abu
          muda, 5% gold.
        </>
      }
    >
      <Sub title="Brand">
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {brandColors.map((c) => (
            <Swatch key={c.token} c={c} />
          ))}
        </ul>
      </Sub>

      <Sub title="Neutral">
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
          {neutralColors.map((c) => (
            <Swatch key={c.token} c={c} />
          ))}
        </ul>
      </Sub>

      <Sub title="Semantic" description="Setiap status punya warna dasar (ikon, garis), latar, dan warna teks yang lolos AA di atas latarnya.">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {semanticColors.map((s) => (
            <li key={s.token} className="overflow-hidden rounded-card border border-border bg-surface">
              <div className="flex h-20">
                <div className="flex-1" style={{ backgroundColor: s.base }} />
                <div className="flex flex-1 items-center justify-center" style={{ backgroundColor: s.bg }}>
                  <span className="text-body-sm font-semibold" style={{ color: s.fg }}>
                    Aa
                  </span>
                </div>
              </div>
              <div className="p-3">
                <p className="text-body-sm font-semibold text-fg">{s.name}</p>
                <p className="font-mono text-caption text-fg-muted">
                  {s.base} · bg {s.bg} · fg {s.fg}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Sub>

      <Sub title="Alias UI" description="Pakai alias ini di komponen, bukan hex langsung.">
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {uiAliases.map((c) => (
            <Swatch key={c.token} c={c} />
          ))}
        </ul>
      </Sub>

      <Sub
        title="Pemeriksaan kontras WCAG AA"
        description="Dihitung otomatis dari nilai token. Teks normal ≥4.5:1, teks besar & komponen UI ≥3:1."
      >
        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <ul className="divide-y divide-border">
            {PAIRS.map((p) => {
              const r = contrastRatio(p.fg, p.bg);
              const ok = passesAA(r, p.kind);
              const decorativeOnly = p.label.includes("dekorasi");
              return (
                <li key={p.label} className="flex items-center gap-3 px-4 py-3">
                  <span
                    aria-hidden
                    className="flex h-10 w-14 shrink-0 items-center justify-center rounded-input border border-border text-body-sm font-semibold"
                    style={{ backgroundColor: p.bg, color: p.fg }}
                  >
                    Aa
                  </span>
                  <span className="min-w-0 flex-1 text-body-sm text-fg-body">{p.label}</span>
                  <span className="font-mono text-body-sm tabular-nums text-fg">{r.toFixed(2)}:1</span>
                  <span
                    className={cn(
                      "inline-flex w-24 items-center justify-center gap-1 rounded-pill px-2 py-0.5 text-caption",
                      ok ? "bg-success-bg text-success-fg" : decorativeOnly ? "bg-gray-100 text-gray-700" : "bg-danger-bg text-danger-fg",
                    )}
                  >
                    {ok ? <Check aria-hidden className="size-3.5" /> : <X aria-hidden className="size-3.5" />}
                    {ok ? (p.kind === "ui" ? "AA UI" : "AA") : decorativeOnly ? "Dekoratif" : "Gagal"}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </Sub>
    </Section>
  );
}
