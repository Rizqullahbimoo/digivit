import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("server-only", () => ({}));

import type { AdminSession } from "@/lib/auth";
import { resetDb } from "./mock-db";
import { isUuid, packageFromRow, packageToRow, settingsFromRow, settingsPatchToRow } from "./vendor-rows";
import { getActivePackage, listActivePackages, listPackagesForAdmin, savePackage, saveVendorSettings, getVendorSettingsForAdmin } from "./vendor-store";

const admin: AdminSession = { id: "admin_demo", name: "Admin Uji", email: "a@contoh.test", vendorId: "vendor_digivit", role: "owner", demo: true };

describe("konversi baris Supabase", () => {
  it("paket: snake_case ↔ camelCase, harga bigint string → number", () => {
    const p = packageFromRow({ id: "11111111-1111-4111-8111-111111111111", vendor_id: "v", name: "A", description: "", max_invites: 300, features: null, price: "5000000", is_active: true, is_recommended: false, sort_order: 2 });
    expect(p).toMatchObject({ maxInvites: 300, features: [], price: 5_000_000, isActive: true, sortOrder: 2 });
    expect(packageToRow({ name: "A", description: "d", maxInvites: 10, features: ["x"], price: 1, isActive: false, isRecommended: true })).toEqual({ name: "A", description: "d", max_invites: 10, features: ["x"], price: 1, is_active: false, is_recommended: true });
  });

  it("pengaturan: rekening dibersihkan, patch hanya kolom yang diisi", () => {
    const s = settingsFromRow({ vendor_id: "v", vendor_name: "Digivit", vendor_address: "", vendor_npwp: "", admin_name: "", admin_email: "", contact_whatsapp: "", qris_merchant_name: "", bank_accounts: [{ bank: "BCA", number: 123, holder: "X" }, null, "aneh"] });
    expect(s.bankAccounts).toEqual([{ bank: "BCA", number: "123", holder: "X" }]);
    expect(settingsFromRow({ bank_accounts: "bukan array" } as unknown as Parameters<typeof settingsFromRow>[0]).bankAccounts).toEqual([]);
    expect(settingsPatchToRow({ vendorName: "Baru" })).toEqual({ vendor_name: "Baru" });
  });

  it("id non-UUID dikenali sebelum query", () => {
    expect(isUuid("11111111-1111-4111-8111-111111111111")).toBe(true);
    expect(isUuid("demo-paket-a")).toBe(false);
    expect(isUuid(undefined)).toBe(false);
  });
});

describe("vendor-store mode DEMO", () => {
  beforeEach(() => resetDb());

  it("hanya satu paket direkomendasikan setelah menyimpan paket rekomendasi baru", async () => {
    const r = await savePackage({ name: "Paket Uji", description: "", maxInvites: 50, features: [], price: 1_000_000, isActive: true, isRecommended: true }, admin);
    expect(r.ok).toBe(true);
    const all = await listPackagesForAdmin();
    const rec = all.filter((p) => p.isRecommended);
    expect(rec).toHaveLength(1);
    expect(rec[0].name).toBe("Paket Uji");
  });

  it("paket nonaktif tidak muncul di katalog dan tidak bisa dipesan", async () => {
    const [first] = await listActivePackages();
    await savePackage({ ...first, isActive: false }, admin);
    expect((await listActivePackages()).some((p) => p.id === first.id)).toBe(false);
    expect(await getActivePackage(first.id)).toBeNull();
    expect((await listPackagesForAdmin()).some((p) => p.id === first.id)).toBe(true);
  });

  it("paket yang tidak ada ditolak", async () => {
    const r = await savePackage({ id: "tidak-ada", name: "X", description: "", maxInvites: 1, features: [], price: 0, isActive: true, isRecommended: false }, admin);
    expect(r.ok).toBe(false);
  });

  it("pengaturan tersimpan", async () => {
    await saveVendorSettings({ vendorName: "Digivit Uji" }, admin);
    expect((await getVendorSettingsForAdmin(admin)).vendorName).toBe("Digivit Uji");
  });
});
