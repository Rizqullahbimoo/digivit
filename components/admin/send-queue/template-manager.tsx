"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { ActionDialog } from "@/components/admin/action-dialog";
import { TextIssues } from "@/components/send/text-issues";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { saveTemplateAction } from "@/lib/actions/send-queue";
import { MESSAGE_VARIABLES, validateMessageText } from "@/lib/domain/send-queue";

type T = { id: string; title: string; body: string; active: boolean; usedBy: number; sample: string };

/** A21: kelola teks undangan bawaan. */
export function TemplateManager({ templates, appHost }: { templates: T[]; appHost: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <TemplateDialog appHost={appHost} trigger={<Button><Plus aria-hidden /> Tambah teks bawaan</Button>} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {templates.map((t) => (
          <Card key={t.id}>
            <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <CardTitle className="flex flex-wrap items-center gap-2">
                  {t.title}
                  {t.active ? <Badge tone="success">Aktif</Badge> : <Badge>Nonaktif</Badge>}
                </CardTitle>
                <CardDescription>Dipakai {t.usedBy} pesanan</CardDescription>
              </div>
              <TemplateDialog appHost={appHost} initial={t} trigger={<Button variant="secondary" size="sm">Ubah</Button>} />
            </CardHeader>
            <CardContent>
              <p className="mb-1 text-caption font-semibold text-fg-muted">Contoh hasil</p>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-input bg-gray-50 p-3 font-sans text-body-sm text-fg-body">{t.sample}</pre>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function TemplateDialog({ trigger, initial, appHost }: { trigger: React.ReactNode; initial?: T; appHost: string }) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "Halo {nama_tamu},\n\n\n{link_undangan}");
  const [active, setActive] = useState(initial?.active ?? true);
  const issues = validateMessageText(body, appHost);
  return (
    <ActionDialog
      trigger={trigger}
      title={initial ? `Ubah "${initial.title}"` : "Tambah teks bawaan"}
      description="Perubahan tidak memengaruhi teks yang sudah dipilih klien."
      confirmLabel="Simpan"
      onSubmit={() => saveTemplateAction({ id: initial?.id, title, body, active })}
    >
      <div className="flex flex-col gap-3">
        <Field label="Judul" required>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
        </Field>
        <Field label="Teks" required hint={`${body.length} karakter`} helper={`Variabel: ${MESSAGE_VARIABLES.map((v) => `{${v.key}}`).join(" ")}`}>
          <Textarea rows={12} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <TextIssues issues={issues} />
        <Checkbox checked={active} onChange={(e) => setActive(e.target.checked)} label="Aktif (bisa dipilih klien)" />
      </div>
    </ActionDialog>
  );
}
