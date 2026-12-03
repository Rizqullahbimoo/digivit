"use client";

import { Archive, ArchiveRestore, CheckCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { deleteEvent, setEventStatus } from "@/lib/actions/admin";
import type { DigivitEvent } from "@/lib/domain/types";
import { ActionDialog } from "./action-dialog";

export function EventDangerZone({ eventId, name, status, fromOrder }: { eventId: string; name: string; status: DigivitEvent["status"]; fromOrder: boolean }) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  return (
    <Card className="border-danger/30">
      <CardHeader>
        <CardTitle>Status & Penghapusan</CardTitle>
        <CardDescription>Arsipkan acara yang sudah lewat agar daftar tetap rapi. Data tidak hilang.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {status === "draft" ? (
          <ActionDialog trigger={<Button variant="secondary">Aktifkan Acara</Button>} title="Aktifkan acara?" description="Acara aktif tampil di dashboard dan bisa dipakai untuk check-in." confirmLabel="Aktifkan" onSubmit={() => setEventStatus(eventId, "active")} />
        ) : null}
        {status === "active" ? (
          <ActionDialog trigger={<Button variant="secondary"><CheckCheck />Tandai Selesai</Button>} title="Tandai acara selesai?" description="Check-in baru tetap tercatat bila usher masih memindai." confirmLabel="Tandai Selesai" onSubmit={() => setEventStatus(eventId, "finished")} />
        ) : null}
        {status !== "archived" ? (
          <ActionDialog trigger={<Button variant="secondary"><Archive />Arsipkan</Button>} title="Arsipkan acara?" description="Acara disembunyikan dari daftar utama. Data tamu dan laporan tetap tersimpan dan bisa dibuka kembali." confirmLabel="Arsipkan" icon={<Archive />} onSubmit={() => setEventStatus(eventId, "archived")} />
        ) : (
          <ActionDialog trigger={<Button variant="secondary"><ArchiveRestore />Buka dari Arsip</Button>} title="Buka acara dari arsip?" description="Acara kembali berstatus selesai." confirmLabel="Buka dari Arsip" onSubmit={() => setEventStatus(eventId, "finished")} />
        )}
        {fromOrder ? (
          <p className="text-body-sm text-fg-muted sm:basis-full">Acara dari pesanan tidak bisa dihapus. Arsipkan, atau batalkan pesanannya.</p>
        ) : (
          <ActionDialog
            trigger={<Button variant="danger"><Trash2 />Hapus Acara</Button>}
            title="Hapus acara secara permanen?"
            description="Seluruh tamu, kode QR, check-in, dan akses usher acara ini ikut terhapus. Tindakan ini tidak bisa dibatalkan."
            icon={<Trash2 />}
            confirmLabel="Hapus Permanen"
            loadingLabel="Menghapus…"
            confirmVariant="danger"
            onSubmit={() => deleteEvent(eventId, typed)}
            onSuccess={() => router.push("/admin/acara")}
          >
            <Field label={`Ketik nama acara untuk konfirmasi: ${name}`}>
              <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            </Field>
          </ActionDialog>
        )}
      </CardContent>
    </Card>
  );
}
