"use client";

import { ArrowLeft, ArrowRight, Check, CloudCheck, Send } from "lucide-react";
import { getCulture } from "@/templates/undangan/adat-nusantara/cultures";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WA_CLAUSE_IS_DRAFT, WA_CLAUSE_POINTS, WA_CLAUSE_TITLE } from "@/config/whatsapp";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { removeOrderPhoto, resubmitClientOrder, saveOrderDraft, submitClientOrder, uploadOrderPhoto } from "@/lib/actions/client";
import { fromLocalInput } from "@/lib/domain/dates";
import { EVENT_TYPE_LABEL } from "@/lib/domain/labels";
import { ORDER_STEPS, validateStep } from "@/lib/domain/order-form";
import { computeDp } from "@/lib/domain/payments";
import { formatPhone, normalizePhone } from "@/lib/domain/phone";
import { getTemplate } from "@/lib/domain/templates";
import type { OrderFormDraftData, Package, TemplateId } from "@/lib/domain/types";
import { compressImage } from "@/lib/usher/compress-image";
import { formatDate, formatRupiah, formatTime, type EventTimezone } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BookerStep, EventStep, GuestsStep, PackageStep, PhotoPicker, TemplateStep } from "./steps";

type Props =
  | { mode: "new"; draftId: string | null; initialStep: number; initial: OrderFormDraftData; packages: Package[] }
  | { mode: "revise"; orderId: string; orderNumber: string; adminNote: string | null; initial: OrderFormDraftData; packages: Package[]; guestsEditable: boolean };

const LAST_INPUT_STEP = 5; // ringkasan; langkah 7 = halaman bayar setelah kirim

/**
 * Form pemesanan multi-langkah (desain 7.3, PRD US-K04/K05). Isian tidak hilang saat pindah
 * langkah; draf disimpan otomatis ke server (mode baru). Validasi per langkah di browser, lalu
 * diulang penuh di server saat dikirim.
 */
export function OrderWizard(props: Props) {
  const router = useRouter();
  const revise = props.mode === "revise";
  const [data, setData] = useState<OrderFormDraftData>(props.initial);
  const [step, setStep] = useState(revise ? 1 : Math.min(props.mode === "new" ? props.initialStep : 0, LAST_INPUT_STEP));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [draftId, setDraftId] = useState<string | null>(props.mode === "new" ? props.draftId : null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [terms, setTerms] = useState(false);
  const [waClause, setWaClause] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const dirty = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const pkg = props.packages.find((p) => p.id === data.packageId) ?? null;

  const save = useCallback(
    async (nextStep: number) => {
      if (revise) return draftId;
      setSaving(true);
      const r = await saveOrderDraft({ draftId, step: nextStep, data });
      setSaving(false);
      if (!r.ok) {
        notify.error(r.message);
        return null;
      }
      dirty.current = false;
      setSavedAt(new Date());
      if (!draftId && r.data) {
        setDraftId(r.data.draftId);
        router.replace(`/klien/pesanan/baru?draf=${r.data.draftId}`, { scroll: false });
      }
      return r.data?.draftId ?? draftId;
    },
    [data, draftId, revise, router],
  );

  // Autosave 2 detik setelah perubahan terakhir (mode pesanan baru).
  useEffect(() => {
    if (revise || !dirty.current) return;
    const t = setTimeout(() => void save(step), 2000);
    return () => clearTimeout(t);
  }, [data, revise, save, step]);

  const update = <K extends keyof OrderFormDraftData>(k: K) => (v: OrderFormDraftData[K]) => {
    dirty.current = true;
    const nextData = { ...data, [k]: v };
    setData(nextData);
    // Setelah percobaan "Lanjut" gagal, pesan galat diperbarui langsung saat isian dibetulkan.
    if (Object.keys(errors).length && step <= 4) setErrors(validateStep(step, nextData));
  };

  function goto(s: number) {
    setStep(s);
    setErrors({});
    requestAnimationFrame(() => {
      headingRef.current?.focus();
      headingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  async function next() {
    const errs = step <= 4 ? validateStep(step, revise && step === 2 ? { ...data } : data) : {};
    if (revise && step === 4 && !(props as { guestsEditable: boolean }).guestsEditable) delete errs.guests;
    if (Object.keys(errs).length) {
      setErrors(errs);
      notify.error("Periksa kembali isian yang ditandai.");
      return;
    }
    await save(step + 1);
    goto(step + 1);
  }

  async function addPhoto(f: File) {
    setPhotoBusy(true);
    try {
      const id = draftId ?? (await save(step));
      if (!id) return;
      const url = await compressImage(f);
      const r = await uploadOrderPhoto({ draftId: id, dataUrl: url });
      if (!r.ok) return notify.error(r.message);
      setData((d) => ({ ...d, photoIds: [...d.photoIds, r.data!.photoId] }));
    } catch {
      notify.error("Foto tidak bisa dibaca. Gunakan JPG atau PNG.");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function submit() {
    // Validasi ulang semua langkah sebelum kirim; lompat ke langkah pertama yang bermasalah.
    for (let s = 0; s <= 4; s++) {
      if (revise && (s === 0 || s === 2)) continue;
      const errs = validateStep(s, data);
      if (revise && s === 4 && !(props as { guestsEditable: boolean }).guestsEditable) delete errs.guests;
      if (Object.keys(errs).length) {
        goto(s);
        setErrors(errs);
        notify.error(`Langkah “${ORDER_STEPS[s].label}” perlu dilengkapi.`);
        return;
      }
    }
    setSubmitting(true);
    if (props.mode === "revise") {
      const r = await resubmitClientOrder({ orderId: props.orderId, data });
      setSubmitting(false);
      if (!r.ok) return notify.error(r.message);
      notify.success(r.message);
      router.replace(`/klien/pesanan/${props.orderId}`);
      return;
    }
    const id = await save(step);
    if (!id) return setSubmitting(false);
    const r = await submitClientOrder({ draftId: id, termsAccepted: terms, waClauseAccepted: waClause });
    if (!r.ok) {
      setSubmitting(false);
      if (r.fieldErrors?.step) goto(Number(r.fieldErrors.step));
      return notify.error(r.message);
    }
    notify.success(r.message);
    router.replace(`/klien/pesanan/${r.data!.orderId}/bayar`);
  }

  const visibleSteps = ORDER_STEPS.map((s, i) => ({ ...s, i }));

  return (
    <div className="flex flex-col gap-6">
      {props.mode === "revise" && props.adminNote ? (
        <Banner tone="warning" title="Catatan admin">
          {props.adminNote}
        </Banner>
      ) : null}

      {/* Indikator progres (desain 7.3: harus terlihat jelas) */}
      <nav aria-label="Langkah pemesanan">
        <p className="mb-2 text-body-sm font-semibold text-fg sm:hidden">
          Langkah {step + 1} dari {ORDER_STEPS.length}: {ORDER_STEPS[step].label}
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-gray-200 sm:hidden" aria-hidden>
          <div className="h-full rounded-full bg-navy-900 transition-[width]" style={{ width: `${((step + 1) / ORDER_STEPS.length) * 100}%` }} />
        </div>
        <ol className="hidden grid-cols-7 gap-2 sm:grid">
          {visibleSteps.map((s) => {
            const done = s.i < step;
            const current = s.i === step;
            const canJump = done && !(revise && s.i === 0);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={!canJump}
                  onClick={() => canJump && goto(s.i)}
                  aria-current={current ? "step" : undefined}
                  className={cn("focus-ring flex min-h-11 w-full flex-col items-start gap-1.5 rounded-input border-t-4 pt-2 text-left", done ? "border-success" : current ? "border-navy-900" : "border-gray-200", canJump ? "cursor-pointer hover:bg-gray-50" : "cursor-default")}
                >
                  <span className={cn("flex items-center gap-1 text-caption font-semibold", current ? "text-navy-900" : done ? "text-success-fg" : "text-fg-muted")}>
                    {done ? <Check aria-hidden className="size-3.5" /> : null}
                    Langkah {s.i + 1}
                  </span>
                  <span className={cn("text-caption", current ? "font-semibold text-fg" : "text-fg-muted")}>{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <Card>
        <CardContent className="flex flex-col gap-6 p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 ref={headingRef} tabIndex={-1} className="text-h3 text-fg outline-none">
              {ORDER_STEPS[step].label}
            </h2>
            {!revise ? (
              <p className="flex items-center gap-1.5 text-caption text-fg-muted" aria-live="polite">
                {saving ? "Menyimpan draf…" : savedAt ? (
                  <>
                    <CloudCheck aria-hidden className="size-4 text-success" />
                    Draf tersimpan {savedAt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(":", ".")}
                  </>
                ) : (
                  "Draf disimpan otomatis"
                )}
              </p>
            ) : null}
          </div>

          {step === 0 ? <BookerStep value={data.booker} set={update("booker")} errors={errors} readOnly={revise} /> : null}
          {step === 1 ? (
            <EventStep
              value={data.event}
              set={update("event")}
              errors={errors}
              photos={
                !revise ? (
                  <PhotoPicker
                    photoIds={data.photoIds}
                    busy={photoBusy}
                    onAdd={addPhoto}
                    onRemove={async (pid) => {
                      if (!draftId) return;
                      const r = await removeOrderPhoto({ draftId, photoId: pid });
                      if (!r.ok) return notify.error(r.message);
                      setData((d) => ({ ...d, photoIds: d.photoIds.filter((x) => x !== pid) }));
                    }}
                  />
                ) : null
              }
            />
          ) : null}
          {step === 2 ? <PackageStep packages={props.packages} value={data.packageId} onChange={update("packageId")} error={errors.packageId} locked={revise} /> : null}
          {step === 3 ? (
            <TemplateStep
              value={data.templateId}
              onChange={(v) => update("templateId")(v as TemplateId)}
              error={errors.templateId}
              cultureId={data.cultureId}
              onCulture={update("cultureId")}
              music={data.music}
              onMusic={update("music")}
              errors={errors}
            />
          ) : null}
          {step === 4 ? <GuestsStep guests={data.guests} set={update("guests")} error={errors.guests} maxInvites={pkg?.maxInvites ?? null} editable={!revise || (props as { guestsEditable: boolean }).guestsEditable} /> : null}
          {step === 5 ? <Summary data={data} pkg={pkg} onEdit={goto} revise={revise} terms={terms} setTerms={setTerms} waClause={waClause} setWaClause={setWaClause} /> : null}

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-between">
            {step > (revise ? 1 : 0) ? (
              <Button variant="secondary" onClick={() => goto(step - 1)} disabled={submitting}>
                <ArrowLeft aria-hidden />
                Kembali
              </Button>
            ) : (
              <span />
            )}
            {step < LAST_INPUT_STEP ? (
              <Button onClick={next} loading={saving && !submitting} loadingText="Menyimpan…">
                Lanjut
                <ArrowRight aria-hidden />
              </Button>
            ) : (
              <Button size="lg" onClick={submit} disabled={!revise && (!terms || !waClause)} loading={submitting} loadingText="Mengirim…">
                <Send aria-hidden />
                {revise ? "Kirim Perbaikan" : "Kirim Pesanan & Lanjut Bayar DP"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Summary({ data, pkg, onEdit, revise, terms, setTerms, waClause, setWaClause }: { data: OrderFormDraftData; pkg: Package | null; onEdit: (s: number) => void; revise: boolean; terms: boolean; setTerms: (v: boolean) => void; waClause: boolean; setWaClause: (v: boolean) => void }) {
  const tz = data.event.timezone as EventTimezone;
  const at = data.event.date && data.event.time ? fromLocalInput(`${data.event.date}T${data.event.time}`, tz) : null;
  const tpl = data.templateId ? getTemplate(data.templateId as TemplateId) : null;
  const dp = pkg ? computeDp(pkg.price) : 0;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <SummarySection revise={revise} onEdit={onEdit} title="Pemesan" step={0}>
          <p className="font-semibold">{data.booker.name}</p>
          <p className="text-fg-muted">{data.booker.email} · {normalizePhone(data.booker.phone) ? formatPhone(normalizePhone(data.booker.phone)) : data.booker.phone}</p>
          {data.booker.institution ? <p className="text-fg-muted">{data.booker.institution}</p> : null}
        </SummarySection>
        <SummarySection revise={revise} onEdit={onEdit} title="Acara" step={1}>
          <p className="font-semibold">{data.event.name}</p>
          <p className="text-fg-muted">
            {data.event.type ? EVENT_TYPE_LABEL[data.event.type] : "—"} · {at ? `${formatDate(new Date(at), tz)}, ${formatTime(new Date(at), tz)}` : "—"}
          </p>
          <p className="text-fg-muted">{data.event.venueName}, {data.event.venueAddress}</p>
          {data.event.sessions.length ? <p className="text-fg-muted">+{data.event.sessions.length} sesi tambahan</p> : null}
          {data.photoIds.length ? <p className="text-fg-muted">{data.photoIds.length} foto undangan</p> : null}
        </SummarySection>
        <SummarySection revise={revise} onEdit={onEdit} title="Paket" step={2}>
          <p className="font-semibold">{pkg?.name ?? "—"}</p>
          <p className="text-fg-muted">Kuota {pkg?.maxInvites ?? "—"} undangan</p>
        </SummarySection>
        <SummarySection revise={revise} onEdit={onEdit} title="Template & tamu" step={3}>
          <p className="font-semibold">
            {tpl?.name ?? "—"}
            {data.templateId === "adat-nusantara" && data.cultureId ? ` · ${getCulture(data.cultureId).name}` : ""}
          </p>
          <p className="text-fg-muted">{data.music.wanted ? `Pakai musik${data.music.note.trim() ? `: ${data.music.note.trim()}` : ""}` : data.music.wanted === false ? "Tanpa musik" : "Musik belum dipilih"}</p>
          <p className="text-fg-muted">{data.guests.length} tamu</p>
        </SummarySection>
      </div>
      {pkg && !revise ? (
        <dl className="flex flex-col gap-2 rounded-card bg-gray-50 p-4 text-body-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-fg-muted">Total harga paket</dt>
            <dd className="tabular-nums">{formatRupiah(pkg.price)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="font-semibold">DP 50% (dibayar sekarang, maks. 2 × 24 jam)</dt>
            <dd className="font-semibold tabular-nums text-navy-900">{formatRupiah(dp)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-fg-muted">Sisa pembayaran (jatuh tempo H-1 acara)</dt>
            <dd className="tabular-nums">{formatRupiah(pkg.price - dp)}</dd>
          </div>
        </dl>
      ) : null}
      {!revise ? (
        <div className="flex flex-col gap-2 rounded-card border border-warning/30 bg-warning-bg p-4 text-body-sm text-warning-fg">
          <p className="font-semibold">Ketentuan pembatalan</p>
          <ul className="list-disc pl-5">
            <li>DP harus dibayar dalam 2 × 24 jam setelah pesanan dikirim; lewat dari itu pesanan kedaluwarsa otomatis.</li>
            <li>DP tidak dikembalikan apabila Anda membatalkan pesanan.</li>
            <li>Pelunasan jatuh tempo H-1 acara. Laporan kehadiran dibuka setelah lunas.</li>
          </ul>
          <Checkbox checked={terms} onChange={(e) => setTerms(e.target.checked)} label="Saya telah membaca dan menyetujui ketentuan pembatalan di atas." className="text-fg" />
        </div>
      ) : null}
      {!revise ? (
        <div className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4 text-body-sm">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-fg">{WA_CLAUSE_TITLE}</p>
            {WA_CLAUSE_IS_DRAFT ? <Badge tone="warning">Draf, menunggu tinjauan hukum</Badge> : null}
          </div>
          <p className="text-fg-muted">Undangan dikirim tim Digivit dari nomor WhatsApp Anda sendiri, agar tamu menerima pesan dari nomor yang mereka kenal.</p>
          <ol className="list-decimal pl-5 text-fg-muted">
            {WA_CLAUSE_POINTS.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
          <Checkbox checked={waClause} onChange={(e) => setWaClause(e.target.checked)} label="Saya menyetujui ketentuan pengiriman undangan WhatsApp di atas." className="text-fg" />
        </div>
      ) : (
        <Banner tone="info">Perbaikan dikirim kembali ke admin Digivit untuk diverifikasi. Paket dan invoice tidak berubah.</Banner>
      )}
    </div>
  );
}

function SummarySection({ title, step, children, revise, onEdit }: { title: string; step: number; children: React.ReactNode; revise: boolean; onEdit: (s: number) => void }) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-body font-semibold text-fg">{title}</h3>
        {!(revise && (step === 0 || step === 2)) ? (
          <Button variant="tertiary" size="sm" onClick={() => onEdit(step)}>
            Ubah
          </Button>
        ) : null}
      </div>
      <div className="text-body-sm text-fg">{children}</div>
    </section>
  );
}
