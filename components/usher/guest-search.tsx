"use client";

import { CheckCircle2, Phone, Search, UserCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { CATEGORY_TONE } from "@/lib/domain/labels";
import { formatTime, type EventTimezone } from "@/lib/format";
import type { ManifestGuest } from "@/lib/usher/protocol";

/**
 * Cari tamu manual (PRD F-CHK-05, desain 10.6): nama, instansi, kategori (lokal, bisa offline),
 * nomor telepon (dicari di server, online saja; nomor tidak disimpan di perangkat).
 */
export function GuestSearch({
  guests,
  pendingCodes,
  timezone,
  online,
  searchPhone,
  onCheckin,
}: {
  guests: ManifestGuest[];
  pendingCodes: Set<string>;
  timezone: EventTimezone;
  online: boolean;
  searchPhone: (digits: string) => Promise<string[] | null>;
  onCheckin: (g: ManifestGuest) => void;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [phoneHits, setPhoneHits] = useState<{ q: string; codes: string[] } | null>(null);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [confirm, setConfirm] = useState<ManifestGuest | null>(null);
  const categories = useMemo(() => [...new Set(guests.map((g) => g.category?.name).filter(Boolean))] as string[], [guests]);
  const digits = q.replace(/\D/g, "");
  const isPhone = digits.length >= 4 && digits.length === q.replace(/[\s+()-]/g, "").length;

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = guests;
    if (cat) list = list.filter((g) => g.category?.name === cat);
    if (isPhone) {
      const codes = phoneHits?.q === digits ? new Set(phoneHits.codes) : null;
      return codes ? list.filter((g) => codes.has(g.code)) : [];
    }
    if (needle.length >= 2) list = list.filter((g) => g.name.toLowerCase().includes(needle) || (g.institution ?? "").toLowerCase().includes(needle));
    else if (!cat) return [];
    return list.slice(0, 50);
  }, [guests, q, cat, isPhone, digits, phoneHits]);

  const time = (iso: string) => formatTime(new Date(iso), timezone);

  return (
    <div className="flex flex-col gap-4">
      <form
        role="search"
        className="flex flex-col gap-3 rounded-card-lg bg-surface p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!isPhone) return;
          setPhoneBusy(true);
          const codes = await searchPhone(digits);
          setPhoneBusy(false);
          setPhoneHits(codes ? { q: digits, codes } : null);
        }}
      >
        <label htmlFor="usher-search" className="text-body-sm font-semibold text-fg">
          Nama, instansi, atau nomor HP
        </label>
        <Input
          id="usher-search"
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          leading={<Search />}
          placeholder="Ketik minimal 2 huruf"
          className="text-body-lg"
        />
        <div className="flex gap-3">
          <Select aria-label="Filter kategori" value={cat} onChange={(e) => setCat(e.target.value)} className="flex-1">
            <option value="">Semua kategori</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          {isPhone ? (
            <Button type="submit" variant="secondary" loading={phoneBusy} loadingText="Mencari…" disabled={!online}>
              <Phone />
              Cari Nomor
            </Button>
          ) : null}
        </div>
        {isPhone && !online ? <p className="text-caption text-fg-muted">Cari nomor HP butuh koneksi. Saat offline, cari dengan nama atau instansi.</p> : null}
      </form>

      <p className="sr-only" aria-live="polite">
        {results.length} tamu ditemukan
      </p>
      <ul className="flex flex-col gap-2">
        {results.map((g) => {
          const arrivedAt = g.checkin?.at ?? null;
          const pending = !arrivedAt && pendingCodes.has(g.code);
          const arrived = Boolean(arrivedAt) || pending;
          return (
            <li key={g.id}>
              <button
                type="button"
                onClick={() => (arrived ? setConfirm(null) : setConfirm(g))}
                aria-disabled={arrived}
                className="focus-ring flex min-h-16 w-full items-center gap-3 rounded-card-lg bg-surface px-4 py-3 text-left"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-body-lg font-semibold break-words text-fg">{g.name}</span>
                  <span className="flex flex-wrap items-center gap-2 text-body-sm text-fg-muted">
                    {g.institution ?? (g.source === "walkin" ? "Walk-in" : null)}
                    {g.category ? <Badge tone={CATEGORY_TONE[g.category.color]}>{g.category.name}</Badge> : null}
                  </span>
                </span>
                {arrived ? (
                  <span className="flex shrink-0 flex-col items-end text-success-fg">
                    <CheckCircle2 aria-hidden className="size-6" />
                    <span className="text-caption font-semibold">{arrivedAt ? `Hadir ${time(arrivedAt)}` : "Hadir (belum sinkron)"}</span>
                  </span>
                ) : (
                  <span className="btn-raised shrink-0 rounded-pill bg-navy-900 px-3 py-2 text-body-sm font-semibold text-white">Check-in</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {(q.trim().length >= 2 || cat || (isPhone && phoneHits)) && results.length === 0 ? (
        <p className="rounded-card-lg bg-surface p-4 text-body text-fg-muted">Tidak ada tamu yang cocok. Bila tamu tidak terdaftar, catat lewat Walk-in.</p>
      ) : null}

      {confirm ? (
        <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-4 sm:items-center">
          <div className="flex w-full max-w-md flex-col gap-4 rounded-card-lg bg-surface p-5 animate-slide-up">
            <UserCheck aria-hidden className="size-10 text-navy-900" />
            <h2 id="confirm-title" className="text-h4 text-fg">
              Check-in {confirm.name}?
            </h2>
            <p className="text-body text-fg-muted">Pastikan nama sesuai dengan tamu di depan Anda.</p>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" size="lg" onClick={() => setConfirm(null)}>
                Batal
              </Button>
              <Button
                size="lg"
                autoFocus
                onClick={() => {
                  const g = confirm;
                  setConfirm(null);
                  onCheckin(g);
                }}
              >
                Check-in
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
