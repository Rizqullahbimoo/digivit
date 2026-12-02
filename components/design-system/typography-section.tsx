import { typeScale } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { Code, Section, Specimen, Sub } from "./section";

export function TypographySection() {
  return (
    <Section
      id="tipografi"
      eyebrow="03 · Tipografi"
      title="Tipografi"
      description={
        <>
          Plus Jakarta Sans untuk antarmuka, Playfair Display untuk headline editorial, Cormorant Garamond hanya untuk
          template undangan tertentu. Ukuran berpindah dari mobile ke desktop di ≥1024px. Gunakan kelas{" "}
          <Code>text-h1</Code>, <Code>text-body</Code>, dst.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Specimen className="flex flex-col gap-3">
          <p className="text-caption text-fg-muted">Plus Jakarta Sans · 400 500 600 700</p>
          <p className="text-h2 font-sans text-fg">Aa Bb Cc</p>
          <p className="text-body-sm text-fg-muted">Dashboard, form, navigasi, tabel, tombol, teks isi.</p>
          <div className="flex flex-wrap gap-x-4 text-body">
            <span className="font-normal">Regular</span>
            <span className="font-medium">Medium</span>
            <span className="font-semibold">Semibold</span>
            <span className="font-bold">Bold</span>
          </div>
        </Specimen>
        <Specimen className="flex flex-col gap-3 bg-ivory">
          <p className="text-caption text-fg-muted">Playfair Display · 400 500 600</p>
          <p className="font-display text-h2 text-navy-900">Aa Bb Cc</p>
          <p className="text-body-sm text-fg-muted">Headline landing page, judul undangan, nama pasangan.</p>
          <p className="font-display text-body-lg italic text-navy-900">“Setiap kehadiran punya makna.”</p>
        </Specimen>
        <Specimen className="flex flex-col gap-3 bg-ivory">
          <p className="text-caption text-fg-muted">Cormorant Garamond · khusus template</p>
          <p className="font-formal text-h2 font-medium text-navy-900">Aa Bb Cc</p>
          <p className="text-body-sm text-fg-muted">Template Floral/Rustic dan Adat/Nusantara saja.</p>
          <p className="font-formal text-h4 font-medium italic text-navy-900">Sabtu, 19 Desember 2026</p>
        </Specimen>
      </div>

      <Sub title="Skala tipografi">
        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <ul className="divide-y divide-border">
            {typeScale.map((t) => (
              <li key={t.name} className="flex flex-col gap-2 p-4 md:flex-row md:items-baseline md:gap-6 md:p-5">
                <div className="w-full shrink-0 md:w-44">
                  <p className="text-body-sm font-semibold text-fg">{t.name}</p>
                  <p className="font-mono text-caption text-fg-muted">
                    {t.desktop}/{t.mobile}px · {t.weight} · {t.lh}
                  </p>
                </div>
                <p className={cn(t.cls, t.font === "display" && "font-display", "min-w-0 break-words text-fg")}>
                  {t.name === "Button" ? "Simpan Perubahan" : t.name === "Caption" ? "Terakhir diperbarui 19.00 WIB" : "Undangan Digital. Kehadiran Lebih Berkesan."}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </Sub>
    </Section>
  );
}
