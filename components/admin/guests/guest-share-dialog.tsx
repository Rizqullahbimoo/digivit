"use client";

import { Download, MessageCircle, Share2 } from "lucide-react";
import { CopyButton } from "@/components/admin/copy-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import type { GuestRow } from "@/lib/data/repo";
import { waMeLink } from "@/lib/domain/phone";
import { DEFAULT_MESSAGE_TEMPLATE, fillMessage } from "@/lib/messaging/template";

/** PRD US-A05: salin link, unduh QR (PNG), buka wa.me dengan pesan terisi. */
export function GuestShareDialog({ guest, onClose, appUrl, eventName, eventDateLabel }: { guest: GuestRow | null; onClose: () => void; appUrl: string; eventName: string; eventDateLabel: string }) {
  const link = guest ? `${appUrl}/g/${guest.code}` : "";
  const message = guest ? fillMessage(DEFAULT_MESSAGE_TEMPLATE, { nama: guest.name, link, acara: eventName, tanggal: eventDateLabel }) : "";
  return (
    <Dialog open={guest !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader icon={<Share2 />}>
          <DialogTitle>Link & QR pribadi</DialogTitle>
          <DialogDescription>{guest?.name}. Link ini khusus untuk tamu tersebut; jangan dibagikan ke grup.</DialogDescription>
        </DialogHeader>
        {guest ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
              {/* eslint-disable-next-line @next/next/no-img-element -- PNG dinamis dari route handler admin */}
              <img src={`/api/admin/tamu/${guest.id}/qr?v=${guest.code}`} alt={`QR undangan ${guest.name}`} width={160} height={160} className="size-40 rounded-card border border-border bg-white p-2" />
              <div className="flex w-full flex-col gap-2">
                <p className="text-caption text-fg-muted">Kode undangan</p>
                <p className="font-mono text-body font-semibold tracking-wider text-fg">{guest.code}</p>
                <Button asChild variant="secondary" size="sm" className="w-fit">
                  <a href={`/api/admin/tamu/${guest.id}/qr?download=1`} download>
                    <Download />
                    Unduh QR (PNG)
                  </a>
                </Button>
              </div>
            </div>
            <Field label="Link pribadi tamu" helper="Halaman link dibangun di tahap berikutnya (Tahap 5).">
              <div className="flex gap-2">
                <Input readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
                <CopyButton value={link} label="Salin link" size="icon" className="size-11 shrink-0" copiedMessage="Link tamu disalin." />
              </div>
            </Field>
            {guest.phone ? (
              <Button asChild variant="accent">
                <a href={waMeLink(guest.phone, message)} target="_blank" rel="noreferrer">
                  <MessageCircle />
                  Kirim manual via WhatsApp (wa.me)
                </a>
              </Button>
            ) : (
              <Banner tone="warning" title="Tamu belum punya nomor WhatsApp">
                Salin link lalu kirim lewat kanal lain, atau tambahkan nomor di menu Edit.
              </Banner>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
