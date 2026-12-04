"use client";

import { CheckCircle2, MessageCircle, Monitor, PencilLine, Smartphone } from "lucide-react";
import { useState } from "react";
import { ActionDialog } from "@/components/admin/action-dialog";
import { InvitationPreview, type PreviewSession } from "@/components/invitation/invitation-preview";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/state";
import { decidePreview } from "@/lib/actions/client";
import type { TemplatePalette } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

type PreviewData = { palette: TemplatePalette; title: string; hosts: string; greeting: string; sessions: PreviewSession[]; extraInfo: string; rsvpLabel: string | null };

/** Pratinjau mobile/desktop + Setujui / Minta Revisi (desain 7.6, keputusan founder: revisi maks 3). */
export function PreviewSwitcher({ preview }: { preview: PreviewData }) {
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Ukuran pratinjau" className="mx-auto flex rounded-button border border-border bg-gray-50 p-1">
        {(
          [
            ["mobile", "Ponsel", Smartphone],
            ["desktop", "Desktop", Monitor],
          ] as const
        ).map(([v, label, Icon]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={device === v}
            onClick={() => setDevice(v)}
            className={cn("focus-ring flex min-h-11 items-center gap-2 rounded-input px-4 text-body-sm font-semibold", device === v ? "bg-surface text-navy-900 shadow-card" : "text-fg-muted hover:text-fg")}
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </button>
        ))}
      </div>
      <InvitationPreview {...preview} guestName="Bapak/Ibu Contoh Tamu" device={device} />
    </div>
  );
}

export function PreviewDecision({ orderId, revisionsLeft, contactLink }: { orderId: string; revisionsLeft: number; contactLink: string }) {
  return (
    <div className="flex flex-col gap-3">
      <ActionDialog
        trigger={
          <Button size="lg" fullWidth>
            <CheckCircle2 aria-hidden />
            Setujui Undangan
          </Button>
        }
        icon={<CheckCircle2 />}
        title="Setujui pratinjau undangan?"
        description="Setelah disetujui, undangan siap masuk proses pengiriman ke tamu dan daftar tamu dikunci. Perubahan berikutnya hanya lewat admin Digivit."
        confirmLabel="Ya, Setujui"
        loadingLabel="Menyimpan…"
        onSubmit={() => decidePreview({ orderId, decision: "approve" })}
      />
      {revisionsLeft > 0 ? (
        <ActionDialog
          trigger={
            <Button size="lg" variant="secondary" fullWidth>
              <PencilLine aria-hidden />
              Minta Revisi
            </Button>
          }
          icon={<PencilLine />}
          title="Minta revisi pratinjau"
          description={`Tuliskan bagian yang perlu diubah. Sisa kesempatan revisi: ${revisionsLeft} dari 3.`}
          confirmLabel="Kirim Permintaan Revisi"
          loadingLabel="Mengirim…"
          note={{ label: "Catatan revisi", required: true, placeholder: "Contoh: ejaan nama mempelai pria seharusnya “Dimas Pratama”.", helper: "Minimal 10 karakter. Template tetap; yang bisa diubah adalah isi dan pilihan warna yang disediakan." }}
          onSubmit={(note) => decidePreview({ orderId, decision: "revise", note })}
        />
      ) : (
        <Banner tone="info" title="Kesempatan revisi sudah habis">
          Anda sudah memakai 3 kali revisi. Untuk perubahan lain, hubungi admin Digivit.
          <Button asChild variant="secondary" size="sm" className="mt-2">
            <a href={contactLink} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden />
              Hubungi Admin
            </a>
          </Button>
        </Banner>
      )}
    </div>
  );
}
