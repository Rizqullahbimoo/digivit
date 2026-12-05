"use client";

import { ListPlus, PenLine, Settings2 } from "lucide-react";
import { useState } from "react";
import { ActionDialog } from "@/components/admin/action-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox, Field, Input, Radio, Select, Textarea } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { NoticeOpeningPicker } from "./notice-opening";
import { createQueueAction, editLockedTextAction, updateRulesAction } from "@/lib/actions/send-queue";
import type { QueueBoard } from "@/lib/data/send-queue-repo";
import { RULE_LIMITS, SALUTATIONS, validateMessageText } from "@/lib/domain/send-queue";
import type { SendRules } from "@/lib/domain/types";
import { formatDate, formatTime } from "@/lib/format";
import { TextIssues } from "@/components/send/text-issues";

/** F-WAQ-10/11: pilih tamu (semua / per kategori) + sapaan per kategori, lalu buat/tambah antrian. */
export function CreateQueuePanel({ board }: { board: QueueBoard }) {
  const existing = Boolean(board.queue);
  const [mode, setMode] = useState<"all" | "categories">("all");
  const [cats, setCats] = useState<string[]>([]);
  const [sal, setSal] = useState<Record<string, string>>(board.queue?.salutationByCategory ?? {});
  const [busy, setBusy] = useState(false);
  const total = board.notInQueue.length;
  const noPhone = board.notInQueue.filter((g) => !g.hasPhone).length;

  async function submit() {
    setBusy(true);
    const res = await createQueueAction({
      eventId: board.event.id,
      selection: mode === "all" ? { mode: "all" } : { mode: "categories", categoryIds: cats },
      salutationByCategory: sal,
    });
    setBusy(false);
    if (res.ok) notify.success(res.message);
    else notify.error(res.message);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ListPlus aria-hidden className="size-5" /> {existing ? "Tambahkan tamu ke antrian" : "Buat antrian kirim"}
        </CardTitle>
        <CardDescription>
          {total} tamu undangan belum masuk antrian{noPhone ? `, ${noPhone} di antaranya tanpa nomor valid (masuk sebagai Perlu perbaikan)` : ""}. Tamu susulan yang ditambahkan nanti otomatis masuk sebagai Belum.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <fieldset className="flex flex-col">
          <legend className="text-body-sm font-semibold text-fg">Tamu</legend>
          <Radio name="sel" checked={mode === "all"} onChange={() => setMode("all")} label={`Semua tamu (${total})`} />
          <Radio name="sel" checked={mode === "categories"} onChange={() => setMode("categories")} label="Per kategori" />
        </fieldset>
        {board.categories.length ? (
          <div className="flex flex-col gap-1">
            <p className="text-body-sm font-semibold text-fg">{mode === "categories" ? "Kategori & sapaan" : "Sapaan per kategori (opsional)"}</p>
            {board.categories.map((c) => (
              <div key={c.id} className="flex flex-col gap-2 border-b border-border py-1 last:border-0 sm:flex-row sm:items-center">
                <div className="flex-1">
                  {mode === "categories" ? (
                    <Checkbox
                      checked={cats.includes(c.id)}
                      onChange={(e) => setCats(e.target.checked ? [...cats, c.id] : cats.filter((x) => x !== c.id))}
                      label={`${c.name} (${c.notInQueue})`}
                    />
                  ) : (
                    <p className="py-2 text-body-sm text-fg">
                      {c.name} <span className="text-fg-muted">({c.notInQueue})</span>
                    </p>
                  )}
                </div>
                <Select aria-label={`Sapaan untuk ${c.name}`} value={sal[c.id] ?? ""} onChange={(e) => setSal({ ...sal, [c.id]: e.target.value })} className="sm:w-44">
                  <option value="">Tanpa sapaan</option>
                  {SALUTATIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </div>
            ))}
          </div>
        ) : null}
        <div>
          <Button onClick={submit} loading={busy} disabled={total === 0 || (mode === "categories" && cats.length === 0)}>
            {existing ? "Tambahkan ke antrian" : "Buat antrian"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/** Teks undangan & pengingat yang dikunci; ubah hanya dengan alasan (F-WAQ-04), tercatat di riwayat. */
export function TextPanel({ board, appHost }: { board: QueueBoard; appHost: string }) {
  const q = board.queue!;
  const tz = board.event.timezone;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Teks pesan</CardTitle>
        <CardDescription>Teks disetujui dan dikunci. Perubahan hanya berlaku untuk pesan yang belum terkirim dan tercatat di riwayat.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <LockedText eventId={board.event.id} kind="invitation" label="Teks undangan" body={q.messageBody} appHost={appHost} />
        <LockedText eventId={board.event.id} kind="reminder" label="Teks pengingat (kirim ulang sebagai pengingat)" body={q.reminderBody} appHost={appHost} />
        <div className="border-t border-border pt-4">
          <NoticeOpeningPicker eventId={board.event.id} value={board.event.noticeOpening} />
        </div>
        {q.textHistory.length ? (
          <div>
            <p className="text-body-sm font-semibold text-fg">Riwayat perubahan</p>
            <ul className="mt-1 flex flex-col gap-1 text-caption text-fg-muted">
              {[...q.textHistory].reverse().map((h) => (
                <li key={h.at}>
                  {formatDate(new Date(h.at), tz)}, {formatTime(new Date(h.at), tz)} · {h.by} · {h.kind === "invitation" ? "undangan" : "pengingat"}: {h.reason}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function LockedText({ eventId, kind, label, body, appHost }: { eventId: string; kind: "invitation" | "reminder"; label: string; body: string; appHost: string }) {
  const [text, setText] = useState(body);
  const issues = validateMessageText(text, appHost);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-body-sm font-semibold text-fg">{label}</p>
        <ActionDialog
          trigger={
            <Button variant="tertiary" size="sm" onClick={() => setText(body)}>
              <PenLine aria-hidden /> Ubah
            </Button>
          }
          title={`Ubah ${label.toLowerCase()}`}
          description="Teks sudah dikunci. Tulis alasan perubahan; pesan yang sudah terkirim tidak berubah."
          confirmLabel="Simpan perubahan"
          note={{ label: "Alasan perubahan", required: true }}
          onSubmit={(reason) => editLockedTextAction({ eventId, kind, text, reason })}
        >
          <Field label="Teks" hint={`${text.length} karakter`}>
            <Textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <TextIssues issues={issues} />
        </ActionDialog>
      </div>
      <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-input bg-gray-50 p-3 font-sans text-body-sm text-fg-body">{body}</pre>
    </div>
  );
}

const RULE_FIELDS: { key: keyof typeof RULE_LIMITS; label: string; unit: "detik" | "menit" | "pesan" | "kali" }[] = [
  { key: "batchSize", label: "Ukuran batch", unit: "pesan" },
  { key: "delayMinSec", label: "Jeda minimum antar pesan", unit: "detik" },
  { key: "delayJitterSec", label: "Tambahan jeda acak", unit: "detik" },
  { key: "breakMinSec", label: "Istirahat antar batch", unit: "menit" },
  { key: "breakJitterSec", label: "Tambahan istirahat acak", unit: "menit" },
  { key: "dailyLimit", label: "Batas harian per nomor klien", unit: "pesan" },
  { key: "failStreakLimit", label: "Jeda otomatis setelah gagal beruntun", unit: "kali" },
];

/** Bagian 6: aturan batas kirim (bawaan aman, bisa diubah dalam rentang). */
export function RulesPanel({ board }: { board: QueueBoard }) {
  const q = board.queue!;
  const [r, setR] = useState<SendRules>(q.rules);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const shown = (k: keyof typeof RULE_LIMITS, unit: string) => (unit === "menit" ? Math.round(r[k] / 60) : r[k]);
  const set = (k: keyof typeof RULE_LIMITS, unit: string, v: string) => setR({ ...r, [k]: unit === "menit" ? Number(v) * 60 : Number(v) });

  async function save() {
    setBusy(true);
    const res = await updateRulesAction({ eventId: board.event.id, rules: r });
    setBusy(false);
    setErrors(Object.fromEntries(Object.entries(res.ok ? {} : res.fieldErrors ?? {}).map(([k, v]) => [k.replace(/^rules\./, ""), v])));
    if (res.ok) notify.success(res.message);
    else notify.error(res.message);
  }

  return (
    <Card>
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 p-5 text-body font-semibold text-fg">
          <Settings2 aria-hidden className="size-5" /> Aturan kirim
          <span className="text-body-sm font-normal text-fg-muted">
            batch {q.effective.batchSize} · jeda {q.rules.delayMinSec}–{q.rules.delayMinSec + q.rules.delayJitterSec} dtk · istirahat {Math.round(q.rules.breakMinSec / 60)} mnt · {q.effective.dailyLimit}/hari
          </span>
        </summary>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {RULE_FIELDS.map((f) => {
              const [min, max] = RULE_LIMITS[f.key];
              const div = f.unit === "menit" ? 60 : 1;
              return (
                <Field key={f.key} label={f.label} hint={`${min / div}–${max / div} ${f.unit}`} error={errors[f.key]}>
                  <Input type="number" inputMode="numeric" value={shown(f.key, f.unit)} min={min / div} max={max / div} onChange={(e) => set(f.key, f.unit, e.target.value)} />
                </Field>
              );
            })}
          </div>
          <Checkbox
            checked={r.newAccount}
            onChange={(e) => setR({ ...r, newAccount: e.target.checked })}
            label="Nomor klien baru / jarang dipakai"
            description="Batas harian maksimal 100 dan batch maksimal 30."
          />
          <div>
            <Button onClick={save} loading={busy}>
              Simpan aturan
            </Button>
          </div>
        </CardContent>
      </details>
    </Card>
  );
}
