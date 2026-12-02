"use client";

import { Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { Code, Section, Specimen, Sub } from "./section";

/** Normalisasi sederhana untuk demo validasi (logika final ada di skill guest-import-export). */
function isValidWhatsapp(v: string) {
  const digits = v.replace(/[\s-]/g, "");
  return /^(\+62|62|0)8\d{7,11}$/.test(digits);
}

export function FormsSection() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [saving, setSaving] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Nama tamu wajib diisi.";
    if (!phone.trim()) next.phone = "Nomor WhatsApp wajib diisi.";
    else if (!isValidWhatsapp(phone)) next.phone = "Nomor WhatsApp belum valid. Gunakan format 08… atau 62….";
    setErrors(next);
    if (Object.keys(next).length) {
      notify.error("Periksa kembali data tamu yang belum lengkap.");
      return;
    }
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      notify.success(`Tamu "${name.trim()}" berhasil ditambahkan.`, { description: "Contoh saja — data tidak disimpan (DEMO)." });
      setName("");
      setPhone("");
      setNote("");
    }, 1200);
  }

  return (
    <Section
      id="form"
      eyebrow="06 · Komponen"
      title="Input & form"
      description={
        <>
          Tinggi 44px, label di atas, placeholder informatif, helper text, pesan error di bawah, penanda wajib. State:
          default, focus, filled, error, disabled, read-only. Komponen: <Code>components/ui/field.tsx</Code>.
        </>
      }
    >
      <div className="grid gap-10 lg:grid-cols-2">
        <Sub title="State input">
          <Specimen className="flex flex-col gap-5">
            <Field label="Nama acara" helper="Tampil di undangan dan laporan.">
              <Input placeholder="Contoh: Resepsi Pernikahan Anisa & Bima" />
            </Field>
            <Field label="Nama instansi" hint="Opsional">
              <Input defaultValue="Contoh Instansi Demo" />
            </Field>
            <Field label="Nomor WhatsApp" required error="Nomor WhatsApp belum valid. Gunakan format 08… atau 62….">
              <Input inputMode="tel" defaultValue="0812-34" />
            </Field>
            <Field label="Kuota undangan" disabled helper="Diatur oleh paket yang dipilih.">
              <Input defaultValue="300 tamu" />
            </Field>
            <Field label="Nomor pesanan" helper="Dibuat otomatis oleh sistem.">
              <Input readOnly defaultValue="DGV-2612-0001" />
            </Field>
            <Field label="Cari tamu">
              <Input type="search" leading={<Search />} placeholder="Cari nama, instansi, atau nomor" />
            </Field>
          </Specimen>
        </Sub>

        <Sub title="Contoh form dengan validasi" description="Kirim form kosong atau nomor yang salah untuk melihat error.">
          <Specimen>
            <form onSubmit={submit} noValidate className="flex flex-col gap-5">
              <Field label="Nama tamu" required error={errors.name}>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  autoComplete="off"
                />
              </Field>
              <Field
                label="Nomor WhatsApp"
                required
                error={errors.phone}
                helper="Undangan dikirim otomatis ke nomor ini."
              >
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  inputMode="tel"
                  placeholder="Contoh: 0812 3456 7890"
                  autoComplete="off"
                />
              </Field>
              <Field label="Catatan" hint={`${note.length}/200`}>
                <Textarea
                  value={note}
                  maxLength={200}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Tamu VIP, kursi baris depan"
                />
              </Field>
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => {
                    setName("");
                    setPhone("");
                    setNote("");
                    setErrors({});
                  }}
                >
                  Kosongkan
                </Button>
                <Button type="submit" loading={saving} loadingText="Menyimpan…">
                  Simpan Tamu
                </Button>
              </div>
            </form>
          </Specimen>
        </Sub>
      </div>
    </Section>
  );
}
