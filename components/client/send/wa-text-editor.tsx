"use client";

import { Keyboard, Send, Save, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/admin/copy-button";
import { TextIssues } from "@/components/send/text-issues";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Radio, Select, Textarea } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { ANTI_SCAM_ADVICE, antiScamAdviceText, earlyNoticeText } from "@/config/whatsapp";
import type { NoticeOpening } from "@/lib/domain/types";
import { clientSaveWaTextAction } from "@/lib/actions/send-queue";
import { MESSAGE_MAX_LENGTH, MESSAGE_VARIABLES, hasErrors, renderMessage, validateMessageText, type MessageVars } from "@/lib/domain/send-queue";
import { cn } from "@/lib/utils";

type Template = { id: string; title: string; body: string };
type PreviewGuest = { id: string; name: string; vars: MessageVars };

const LABEL = Object.fromEntries(MESSAGE_VARIABLES.map((v) => [v.key, v.label])) as Record<string, string>;
const CHIP = "mx-0.5 inline-flex select-none items-center rounded-pill border border-navy-900/20 bg-navy-900/[0.06] px-2 align-baseline text-caption font-semibold text-navy-900";

/* -------- Editor chip: variabel tampil sebagai chip yang tidak bisa diketik di dalamnya -------- */

function toDom(root: HTMLElement, text: string) {
  root.replaceChildren();
  const re = /\{([a-z_]+)\}/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) root.append(document.createTextNode(text.slice(last, m.index)));
    root.append(LABEL[m[1]] ? chipNode(m[1]) : document.createTextNode(m[0]));
    last = m.index! + m[0].length;
  }
  if (last < text.length) root.append(document.createTextNode(text.slice(last)));
}

function chipNode(key: string) {
  const s = document.createElement("span");
  s.contentEditable = "false";
  s.dataset.var = key;
  s.className = CHIP;
  s.textContent = LABEL[key];
  s.setAttribute("aria-label", `Variabel ${LABEL[key]}`);
  return s;
}

/** DOM → teks dengan {variabel}. Menangani <br> dan <div> yang disisipkan browser saat Enter. */
function serialize(root: Node): string {
  let out = "";
  root.childNodes.forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) out += n.textContent ?? "";
    else if (n instanceof HTMLElement) {
      if (n.dataset.var) out += `{${n.dataset.var}}`;
      else if (n.tagName === "BR") out += "\n";
      else if (n.tagName === "DIV" || n.tagName === "P") {
        if (out && !out.endsWith("\n")) out += "\n";
        out += serialize(n);
      } else out += serialize(n);
    }
  });
  return out;
}

function ChipEditor({ initial, onChange, editorRef, labelId }: { initial: string; onChange: (v: string) => void; editorRef: React.RefObject<HTMLDivElement | null>; labelId: string }) {
  useEffect(() => {
    if (editorRef.current) toDom(editorRef.current, initial);
    // hanya saat dipasang (remount lewat key saat ganti teks bawaan)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div
      ref={editorRef}
      role="textbox"
      aria-multiline="true"
      aria-labelledby={labelId}
      contentEditable
      suppressContentEditableWarning
      onInput={(e) => onChange(serialize(e.currentTarget))}
      onPaste={(e) => {
        e.preventDefault();
        document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
      }}
      className="focus-ring min-h-64 whitespace-pre-wrap rounded-input border border-border-strong bg-surface p-3 text-body-sm leading-7 text-fg"
    />
  );
}

/* --------------------------------------- Halaman --------------------------------------- */

export function WaTextEditor({
  orderId,
  initial,
  templates,
  previewGuests,
  sampleVars,
  appHost,
  editable,
  noticeOpening,
}: {
  orderId: string;
  initial: { templateId: string | null; text: string };
  templates: Template[];
  previewGuests: PreviewGuest[];
  sampleVars: MessageVars;
  appHost: string;
  editable: boolean;
  noticeOpening: NoticeOpening;
}) {
  const notice = earlyNoticeText(noticeOpening);
  const [templateId, setTemplateId] = useState<string | null>(initial.templateId ?? (initial.text ? null : templates[0]?.id ?? null));
  const [text, setText] = useState(initial.text || templates[0]?.body || "");
  const [version, setVersion] = useState(0);
  const [plain, setPlain] = useState(false);
  const [busy, setBusy] = useState<null | "save" | "submit">(null);
  const [guestId, setGuestId] = useState(previewGuests[0]?.id ?? "");
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRange = useRef<Range | null>(null);
  const issues = validateMessageText(text, appHost);
  const vars = previewGuests.find((g) => g.id === guestId)?.vars ?? sampleVars;
  const preview = renderMessage(text, vars, guestId || "contoh");

  useEffect(() => {
    const onSel = () => {
      const sel = document.getSelection();
      if (sel?.rangeCount && editorRef.current?.contains(sel.anchorNode)) savedRange.current = sel.getRangeAt(0).cloneRange();
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, []);

  const pickTemplate = (t: Template) => {
    if (text !== (templates.find((x) => x.id === templateId)?.body ?? "") && text.trim() && !window.confirm("Ganti teks? Suntingan Anda akan diganti teks bawaan.")) return;
    setTemplateId(t.id);
    setText(t.body);
    setVersion((v) => v + 1);
  };

  const insertVar = useCallback(
    (key: string) => {
      if (plain) {
        setText((t) => `${t}{${key}}`);
        return;
      }
      const root = editorRef.current;
      if (!root) return;
      root.focus();
      const sel = document.getSelection()!;
      let range = savedRange.current && root.contains(savedRange.current.startContainer) ? savedRange.current : null;
      if (!range) {
        range = document.createRange();
        range.selectNodeContents(root);
        range.collapse(false);
      }
      range.deleteContents();
      const chip = chipNode(key);
      range.insertNode(chip);
      const after = document.createRange();
      after.setStartAfter(chip);
      after.collapse(true);
      sel.removeAllRanges();
      sel.addRange(after);
      savedRange.current = after.cloneRange();
      setText(serialize(root));
    },
    [plain],
  );

  async function save(submit: boolean) {
    setBusy(submit ? "submit" : "save");
    const res = await clientSaveWaTextAction({ orderId, templateId, text, submit });
    setBusy(null);
    if (res.ok) notify.success(res.message);
    else notify.error(res.message);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-6">
        {editable ? (
          <Card>
            <CardHeader>
              <CardTitle>1. Pilih teks bawaan</CardTitle>
              <CardDescription>Pilih gaya yang paling cocok, lalu sunting dengan bahasa Anda sendiri.</CardDescription>
            </CardHeader>
            <CardContent>
              <fieldset className="grid gap-2 sm:grid-cols-3">
                <legend className="sr-only">Teks bawaan</legend>
                {templates.map((t) => (
                  <div key={t.id} className={cn("rounded-card border px-3", templateId === t.id ? "border-navy-900 bg-navy-900/[0.04]" : "border-border")}>
                    <Radio name="tpl" checked={templateId === t.id} onChange={() => pickTemplate(t)} label={t.title} />
                  </div>
                ))}
              </fieldset>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle id="wa-text-label">{editable ? "2. Sunting teks" : "Teks undangan"}</CardTitle>
              <CardDescription>
                Kotak biru adalah data yang terisi otomatis untuk setiap tamu. Wajib ada Nama tamu dan Link undangan. Variasi kalimat ditulis [[pilihan 1|pilihan 2]].
              </CardDescription>
            </div>
            {editable ? (
              <Button variant="tertiary" size="sm" onClick={() => (setPlain(!plain), setVersion((v) => v + 1))}>
                <Keyboard aria-hidden /> {plain ? "Mode kotak data" : "Mode teks biasa"}
              </Button>
            ) : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {editable ? (
              <>
                <div className="flex flex-wrap gap-1.5" aria-label="Sisipkan data otomatis">
                  {MESSAGE_VARIABLES.filter((v) => v.key !== "link_qr").map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insertVar(v.key)}
                      className="focus-ring min-h-11 rounded-pill border border-border bg-surface px-3 text-body-sm font-medium text-navy-900 hover:bg-gray-50"
                    >
                      + {v.label}
                    </button>
                  ))}
                </div>
                {plain ? (
                  <Field label="Teks (variabel ditulis {nama_variabel})" hint={`${text.length}/${MESSAGE_MAX_LENGTH}`}>
                    <Textarea rows={14} value={text} onChange={(e) => setText(e.target.value)} />
                  </Field>
                ) : (
                  <>
                    <ChipEditor key={version} initial={text} onChange={setText} editorRef={editorRef} labelId="wa-text-label" />
                    <p className="text-right text-caption text-fg-muted">
                      {text.length}/{MESSAGE_MAX_LENGTH} karakter
                    </p>
                  </>
                )}
                <TextIssues issues={issues} />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => save(true)} loading={busy === "submit"} disabled={hasErrors(issues) || busy !== null}>
                    <Send aria-hidden /> Kirim ke admin untuk disetujui
                  </Button>
                  <Button variant="secondary" onClick={() => save(false)} loading={busy === "save"} disabled={busy !== null}>
                    <Save aria-hidden /> Simpan draf
                  </Button>
                </div>
              </>
            ) : (
              <pre className="whitespace-pre-wrap rounded-input bg-gray-50 p-3 font-sans text-body-sm text-fg-body">{text}</pre>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck aria-hidden className="size-5" /> Agar undangan tidak dikira penipuan
              </CardTitle>
              <CardDescription>Banyak penipuan memakai &quot;undangan digital&quot; berisi file APK. Tamu Anda lebih tenang bila tahu undangan akan datang.</CardDescription>
            </div>
            <CopyButton value={antiScamAdviceText()} label="Salin imbauan" copiedMessage="Imbauan disalin." />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-body-sm text-fg-body">
              {ANTI_SCAM_ADVICE.map((a) => (
                <li key={a.title}>
                  <span className="font-semibold text-fg">{a.title}.</span> {a.body}
                </li>
              ))}
            </ol>
            <div className="flex flex-col gap-2 rounded-card border border-border p-3">
              <p className="text-body-sm font-semibold text-fg">Contoh pemberitahuan awal untuk grup atau status WhatsApp</p>
              <p className="text-body-sm text-fg-body">{notice}</p>
              <div>
                <CopyButton value={notice} label="Salin pemberitahuan" copiedMessage="Pemberitahuan disalin." />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle>Pratinjau pesan</CardTitle>
            <CardDescription>{previewGuests.length ? "Memakai data tamu Anda yang sebenarnya." : "Memakai data contoh (daftar tamu belum ada)."}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {previewGuests.length > 1 ? (
              <Field label="Lihat sebagai tamu">
                <Select value={guestId} onChange={(e) => setGuestId(e.target.value)}>
                  {previewGuests.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
            <div className="rounded-card bg-success-bg p-3">
              <p className="whitespace-pre-wrap rounded-input bg-surface p-3 text-body-sm text-fg shadow-sm [overflow-wrap:anywhere]">{preview}</p>
            </div>
          </CardContent>
        </Card>
        {editable ? (
          <Banner tone="info" title="Setelah disetujui, teks dikunci">
            Admin memeriksa teks Anda. Setelah disetujui, teks tidak bisa diubah dari portal; hubungi admin bila perlu perubahan.
          </Banner>
        ) : null}
      </div>
    </div>
  );
}
