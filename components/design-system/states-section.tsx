"use client";

import { FileSpreadsheet, Lock, Mail, ScanLine, Upload, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState, InlineLoading, PageLoading, Skeleton } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { Code, Section, Specimen, Sub } from "./section";

export function StatesSection() {
  const [retrying, setRetrying] = useState(false);

  function retry() {
    setRetrying(true);
    window.setTimeout(() => {
      setRetrying(false);
      notify.error("Masih belum bisa terhubung ke server.", { description: "Contoh state gagal — DEMO." });
    }, 1400);
  }

  return (
    <Section
      id="state"
      eyebrow="11 · Komponen"
      title="Empty, loading & error state"
      description={
        <>
          Setiap daftar punya empty state; setiap pemuatan punya skeleton atau spinner; setiap kegagalan punya
          penjelasan dan tombol coba lagi. Komponen: <Code>components/ui/empty-state.tsx</Code>,{" "}
          <Code>components/ui/state.tsx</Code>.
        </>
      }
    >
      <Sub title="Empty state">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <EmptyState
              icon={<Users />}
              title="Belum ada tamu"
              description="Tambahkan tamu satu per satu atau impor dari file Excel."
              action={
                <Button size="sm" onClick={() => notify.info("Impor Excel tersedia di Tahap 2.")}>
                  <Upload />
                  Impor Excel
                </Button>
              }
            />
          </Card>
          <Card>
            <EmptyState
              icon={<ScanLine />}
              title="Belum ada tamu yang check-in"
              description="Kehadiran akan muncul otomatis saat usher memindai QR tamu."
            />
          </Card>
          <Card>
            <EmptyState
              icon={<Mail />}
              title="Belum ada undangan terkirim"
              description="Undangan dikirim setelah pratinjau disetujui dan pesanan siap disebar."
            />
          </Card>
        </div>
      </Sub>

      <Sub title="Loading">
        <div className="grid gap-4 lg:grid-cols-3">
          <Specimen className="flex flex-col gap-4">
            <p className="text-caption text-fg-muted">Skeleton</p>
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
            <Skeleton className="h-24 w-full rounded-card" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20 rounded-pill" />
              <Skeleton className="h-6 w-16 rounded-pill" />
            </div>
          </Specimen>
          <Specimen className="flex flex-col gap-4">
            <p className="text-caption text-fg-muted">Inline spinner</p>
            <InlineLoading label="Memuat daftar tamu…" />
            <Button loading loadingText="Mengunduh laporan…" variant="secondary">
              Unduh
            </Button>
          </Specimen>
          <Specimen className="p-0">
            <p className="px-5 pt-5 text-caption text-fg-muted">Full-page loading</p>
            <PageLoading className="min-h-56" label="Menyiapkan dashboard…" />
          </Specimen>
        </div>
      </Sub>

      <Sub title="Error, offline & izin ditolak">
        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <ErrorState onRetry={retry} retrying={retrying} />
          </Card>
          <Card>
            <ErrorState kind="offline" />
          </Card>
          <Card>
            <ErrorState kind="forbidden" />
          </Card>
        </div>
      </Sub>

      <Sub title="Hasil terkunci (belum lunas)" description="Pesan dari prompt desain 7.8; aturan dari PRD 4.4.">
        <Card size="lg" className="bg-ivory">
          <EmptyState
            icon={<Lock />}
            title="Data kehadiran Anda sudah siap."
            description="Silakan selesaikan pelunasan untuk membuka daftar hadir dan laporan acara. Layanan hari-H tetap berjalan seperti biasa."
            action={
              <Button variant="accent" onClick={() => notify.info("Halaman pelunasan tersedia di Tahap 4.")}>
                Selesaikan Pelunasan
              </Button>
            }
            secondaryAction={
              <Button variant="tertiary" onClick={() => notify.info("Invoice tersedia di Tahap 4.")}>
                <FileSpreadsheet />
                Lihat Invoice
              </Button>
            }
          />
        </Card>
      </Sub>
    </Section>
  );
}
