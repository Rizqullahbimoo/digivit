import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import type { AdminSession } from "@/lib/auth";
import type { Package, VendorSettings } from "@/lib/domain/types";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { db } from "./mock-db";
import { audit, newId } from "./mutations";
import { isUuid, packageFromRow, packageToRow, settingsFromRow, settingsPatchToRow, type PackageInput, type PackageRow, type VendorSettingsRow } from "./vendor-rows";

/**
 * Sumber tunggal paket & pengaturan vendor (Tahap 6, bagian 1).
 * Supabase dikonfigurasi → tabel `packages` & `vendor_settings`; belum → data DEMO di memori.
 *
 * Cakupan akses:
 * - "admin": memakai sesi admin (RLS: hanya vendor sendiri, termasuk paket nonaktif).
 * - "public": katalog & form pesanan (paket AKTIF saja, lewat RLS publik) dan identitas usaha
 *   untuk portal klien / link tamu (service role di server; hanya kolom yang tidak rahasia).
 */

type Result = { ok: true } | { ok: false; reason: string };

const PACKAGE_COLUMNS = "id, vendor_id, name, description, max_invites, features, price, is_active, is_recommended, sort_order";
const SETTINGS_COLUMNS =
  "vendor_id, vendor_name, vendor_address, vendor_npwp, admin_name, admin_email, contact_whatsapp, bank_accounts, qris_merchant_name";

function fail(what: string, error: { message: string } | null): never {
  throw new Error(`Gagal ${what}: ${error?.message ?? "galat tidak diketahui"}`);
}

/* ------------------------------ Paket ------------------------------ */

const byOrder = (a: Package, b: Package) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "id");

/** Semua paket vendor admin (aktif & nonaktif). */
export async function listPackagesForAdmin(): Promise<Package[]> {
  await connection();
  if (!isSupabaseConfigured()) return structuredClone(db().packages).sort(byOrder);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("packages").select(PACKAGE_COLUMNS).order("sort_order").order("name");
  if (error) fail("memuat paket", error);
  return (data as PackageRow[]).map(packageFromRow);
}

/** Paket aktif untuk katalog publik & form pesanan. */
export async function listActivePackages(): Promise<Package[]> {
  await connection();
  if (!isSupabaseConfigured()) return structuredClone(db().packages.filter((p) => p.isActive)).sort(byOrder);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("packages").select(PACKAGE_COLUMNS).eq("is_active", true).order("sort_order").order("name");
  if (error) fail("memuat paket", error);
  return (data as PackageRow[]).map(packageFromRow);
}

/** Paket aktif berdasarkan id (untuk membuat pesanan). null bila tidak ada/nonaktif. */
export async function getActivePackage(id: string): Promise<Package | null> {
  if (!isSupabaseConfigured()) {
    const p = db().packages.find((x) => x.id === id && x.isActive);
    return p ? structuredClone(p) : null;
  }
  if (!isUuid(id)) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("packages").select(PACKAGE_COLUMNS).eq("id", id).eq("is_active", true).maybeSingle();
  if (error) fail("memuat paket", error);
  return data ? packageFromRow(data as PackageRow) : null;
}

/** Tambah (tanpa id) atau ubah paket. Hanya satu paket yang boleh "direkomendasikan". */
export async function savePackage(input: PackageInput & { id?: string }, admin: AdminSession): Promise<Result> {
  const summary = `Paket "${input.name}" disimpan. Pesanan lama tetap memakai snapshot paket.`;
  if (!isSupabaseConfigured()) {
    const d = db();
    let id = input.id;
    if (id) {
      const p = d.packages.find((x) => x.id === id);
      if (!p) return { ok: false, reason: "Paket tidak ditemukan." };
      Object.assign(p, packageFields(input));
    } else {
      id = newId("pkg");
      d.packages.push({ ...packageFields(input), id, vendorId: d.vendorId, sortOrder: d.packages.length + 1 });
    }
    if (input.isRecommended) for (const p of d.packages) p.isRecommended = p.id === id;
    audit({ actor: admin.name, action: "package_saved", summary });
    return { ok: true };
  }

  const supabase = await createSupabaseServerClient();
  let id = input.id;
  if (id) {
    if (!isUuid(id)) return { ok: false, reason: "Paket tidak ditemukan." };
    const { data, error } = await supabase.from("packages").update(packageToRow(input)).eq("id", id).select("id");
    if (error) return { ok: false, reason: "Paket gagal disimpan. Coba lagi." };
    if (!data?.length) return { ok: false, reason: "Paket tidak ditemukan." };
  } else {
    const { data: last } = await supabase.from("packages").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await supabase
      .from("packages")
      .insert({ ...packageToRow(input), vendor_id: admin.vendorId, sort_order: (last?.sort_order ?? 0) + 1 })
      .select("id")
      .single();
    if (error || !data) return { ok: false, reason: "Paket gagal disimpan. Coba lagi." };
    id = data.id as string;
  }
  if (input.isRecommended) {
    const { error } = await supabase.from("packages").update({ is_recommended: false }).eq("vendor_id", admin.vendorId).neq("id", id);
    if (error) return { ok: false, reason: "Paket tersimpan, tetapi rekomendasi paket lain gagal dilepas. Coba simpan lagi." };
  }
  await writeAudit(admin, "package_saved", summary);
  return { ok: true };
}

/** Hanya kolom yang boleh diubah lewat form (tanpa id/vendor/urutan dari browser). */
function packageFields(p: PackageInput): PackageInput {
  return {
    name: p.name,
    description: p.description,
    maxInvites: p.maxInvites,
    features: [...p.features],
    price: p.price,
    isActive: p.isActive,
    isRecommended: p.isRecommended,
  };
}

/* ------------------------ Pengaturan vendor ------------------------ */

/** Pengaturan lengkap untuk panel admin (sesi admin, RLS vendor sendiri). */
export async function getVendorSettingsForAdmin(admin: AdminSession): Promise<VendorSettings> {
  await connection();
  if (!isSupabaseConfigured()) return structuredClone(db().settings);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("vendor_settings").select(SETTINGS_COLUMNS).eq("vendor_id", admin.vendorId).maybeSingle();
  if (error) fail("memuat pengaturan", error);
  if (!data) fail("memuat pengaturan", { message: "baris vendor_settings belum dibuat (jalankan supabase/admin-pertama.sql)" });
  return settingsFromRow(data as VendorSettingsRow);
}

/**
 * Identitas usaha untuk portal klien, invoice, dan link tamu (pengunjung tanpa sesi Supabase).
 * Satu vendor (Digivit): baris vendor pertama. Dibaca server dengan service role; tidak berisi rahasia.
 * Di-cache per request.
 */
export const getPublicVendorSettings = cache(async (): Promise<VendorSettings> => {
  await connection();
  if (!isSupabaseConfigured()) return structuredClone(db().settings);
  const supabase = createSupabaseServiceClient();
  const { data: vendor, error: vErr } = await supabase.from("vendors").select("id").order("created_at").limit(1).maybeSingle();
  if (vErr) fail("memuat vendor", vErr);
  if (!vendor) fail("memuat vendor", { message: "belum ada vendor (jalankan supabase/admin-pertama.sql)" });
  const { data, error } = await supabase.from("vendor_settings").select(SETTINGS_COLUMNS).eq("vendor_id", vendor.id).maybeSingle();
  if (error) fail("memuat pengaturan", error);
  if (!data) fail("memuat pengaturan", { message: "baris vendor_settings belum dibuat" });
  return settingsFromRow(data as VendorSettingsRow);
});

export async function saveVendorSettings(patch: Partial<VendorSettings>, admin: AdminSession): Promise<Result> {
  if (!isSupabaseConfigured()) {
    Object.assign(db().settings, patch);
    audit({ actor: admin.name, action: "settings_updated", summary: "Pengaturan akun diperbarui." });
    return { ok: true };
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("vendor_settings")
    .update({ ...settingsPatchToRow(patch), updated_at: new Date().toISOString() })
    .eq("vendor_id", admin.vendorId)
    .select("vendor_id");
  if (error) return { ok: false, reason: "Pengaturan gagal disimpan. Coba lagi." };
  if (!data?.length) return { ok: false, reason: "Pengaturan vendor tidak ditemukan." };
  await writeAudit(admin, "settings_updated", "Pengaturan akun diperbarui.");
  return { ok: true };
}

/* ------------------------------ Audit ------------------------------ */

/** Catatan audit di Supabase (RLS: admin hanya bisa menambah untuk vendor-nya). Gagal audit tidak membatalkan aksi. */
async function writeAudit(admin: AdminSession, action: string, summary: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("audit_logs").insert({ vendor_id: admin.vendorId, actor: admin.name, action, summary });
  if (error) console.error("[audit] gagal mencatat", action, error.message);
}
