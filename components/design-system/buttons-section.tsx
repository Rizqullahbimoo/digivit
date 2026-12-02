"use client";

import { Download, Plus, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { notify } from "@/components/ui/toast";
import { Code, Section, Specimen, Sub } from "./section";

const VARIANTS = [
  { v: "primary", label: "Simpan Perubahan", note: "Aksi utama halaman" },
  { v: "secondary", label: "Lihat Detail", note: "Aksi pendamping" },
  { v: "tertiary", label: "Batal", note: "Aksi ringan" },
  { v: "accent", label: "Lanjutkan Pemesanan", note: "CTA terbatas/dekoratif" },
  { v: "danger", label: "Hapus Tamu", note: "Aksi merusak" },
] as const;

export function ButtonsSection() {
  const [busy, setBusy] = useState(false);

  function simulate() {
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      notify.success("Perubahan detail acara berhasil disimpan.");
    }, 1600);
  }

  return (
    <Section
      id="tombol"
      eyebrow="05 · Komponen"
      title="Tombol"
      description={
        <>
          Lima varian, tiga ukuran (36/44/52px). Ukuran kecil tetap punya area sentuh 44px. State: default, hover,
          focus-visible (coba tombol Tab), active, disabled, loading. Komponen: <Code>components/ui/button.tsx</Code>.
        </>
      }
    >
      <Sub title="Varian">
        <Specimen>
          <ul className="flex flex-col divide-y divide-border">
            {VARIANTS.map(({ v, label, note }) => (
              <li key={v} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:flex-row md:items-center">
                <div className="w-40 shrink-0">
                  <p className="text-body-sm font-semibold capitalize text-fg">{v}</p>
                  <p className="text-caption text-fg-muted">{note}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant={v} onClick={() => notify.info(`Tombol "${label}" ditekan.`)}>
                    {label}
                  </Button>
                  <Button variant={v} disabled>
                    {label}
                  </Button>
                  <Button variant={v} loading loadingText="Memproses…">
                    {label}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-caption text-fg-muted">Kolom: default · disabled · loading</p>
        </Specimen>
      </Sub>

      <div className="grid gap-10 lg:grid-cols-2">
        <Sub title="Ukuran">
          <Specimen className="flex flex-wrap items-end gap-3">
            <Button size="sm">Kecil 36px</Button>
            <Button size="md">Sedang 44px</Button>
            <Button size="lg">Besar 52px</Button>
          </Specimen>
        </Sub>
        <Sub title="Dengan ikon & coba loading">
          <Specimen className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={() => notify.info("Ekspor Excel akan tersedia di Tahap 2.")}>
              <Download />
              Ekspor Excel
            </Button>
            <Button variant="tertiary" onClick={() => notify.info("Form tambah tamu akan tersedia di Tahap 2.")}>
              <Plus />
              Tambah Tamu
            </Button>
            <Button loading={busy} loadingText="Menyimpan…" onClick={simulate}>
              <Send />
              Simpan &amp; Kirim
            </Button>
          </Specimen>
        </Sub>
      </div>

      <Sub title="Di atas latar navy">
        <Specimen dark className="flex flex-wrap items-center gap-3">
          <Button variant="accent">Bayar DP</Button>
          <Button variant="secondary" className="border-white">
            Lihat Template
          </Button>
        </Specimen>
      </Sub>
    </Section>
  );
}
