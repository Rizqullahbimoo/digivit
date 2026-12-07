import type { Package, VendorSettings } from "@/lib/domain/types";

/**
 * Konversi baris tabel Supabase (snake_case) ↔ tipe domain (camelCase) untuk paket & pengaturan vendor.
 * Murni (tanpa I/O) agar bisa dites.
 */

export type PackageRow = {
  id: string;
  vendor_id: string;
  name: string;
  description: string;
  max_invites: number;
  features: string[] | null;
  price: number | string;
  is_active: boolean;
  is_recommended: boolean;
  sort_order: number;
};

export type VendorSettingsRow = {
  vendor_id: string;
  vendor_name: string;
  vendor_address: string;
  vendor_npwp: string;
  admin_name: string;
  admin_email: string;
  contact_whatsapp: string;
  bank_accounts: unknown;
  qris_merchant_name: string;
};

export function packageFromRow(r: PackageRow): Package {
  return {
    id: r.id,
    vendorId: r.vendor_id,
    name: r.name,
    description: r.description,
    maxInvites: r.max_invites,
    features: [...(r.features ?? [])],
    // bigint dari PostgREST bisa berupa string bila sangat besar; harga rupiah aman sebagai number.
    price: Number(r.price),
    isActive: r.is_active,
    isRecommended: r.is_recommended,
    sortOrder: r.sort_order,
  };
}

export type PackageInput = Omit<Package, "id" | "vendorId" | "sortOrder">;

export function packageToRow(p: PackageInput) {
  return {
    name: p.name,
    description: p.description,
    max_invites: p.maxInvites,
    features: p.features,
    price: p.price,
    is_active: p.isActive,
    is_recommended: p.isRecommended,
  };
}

function bankAccounts(v: unknown): VendorSettings["bankAccounts"] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((a): a is Record<string, unknown> => typeof a === "object" && a !== null)
    .map((a) => ({ bank: String(a.bank ?? ""), number: String(a.number ?? ""), holder: String(a.holder ?? "") }));
}

export function settingsFromRow(r: VendorSettingsRow): VendorSettings {
  return {
    vendorName: r.vendor_name,
    vendorAddress: r.vendor_address,
    vendorNpwp: r.vendor_npwp,
    adminName: r.admin_name,
    adminEmail: r.admin_email,
    contactWhatsapp: r.contact_whatsapp,
    bankAccounts: bankAccounts(r.bank_accounts),
    qrisMerchantName: r.qris_merchant_name,
  };
}

/** Hanya kolom yang ada di patch yang ikut diperbarui. */
export function settingsPatchToRow(p: Partial<VendorSettings>) {
  const row: Partial<Omit<VendorSettingsRow, "vendor_id">> & { updated_at?: string } = {};
  if (p.vendorName !== undefined) row.vendor_name = p.vendorName;
  if (p.vendorAddress !== undefined) row.vendor_address = p.vendorAddress;
  if (p.vendorNpwp !== undefined) row.vendor_npwp = p.vendorNpwp;
  if (p.adminName !== undefined) row.admin_name = p.adminName;
  if (p.adminEmail !== undefined) row.admin_email = p.adminEmail;
  if (p.contactWhatsapp !== undefined) row.contact_whatsapp = p.contactWhatsapp;
  if (p.bankAccounts !== undefined) row.bank_accounts = p.bankAccounts;
  if (p.qrisMerchantName !== undefined) row.qris_merchant_name = p.qrisMerchantName;
  return row;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** id dari browser/URL dicek dulu agar query ke kolom uuid tidak gagal dengan galat Postgres. */
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);
