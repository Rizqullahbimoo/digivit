import { describe, expect, it } from "vitest";
import { safeAdminNext } from "./admin-redirect";

describe("safeAdminNext", () => {
  it("menerima path panel admin", () => {
    expect(safeAdminNext("/admin")).toBe("/admin");
    expect(safeAdminNext("/admin/pesanan")).toBe("/admin/pesanan");
    expect(safeAdminNext("/admin/cari?q=budi")).toBe("/admin/cari?q=budi");
  });

  it("menolak tujuan di luar panel admin", () => {
    for (const bad of ["https://jahat.test", "//jahat.test", "/klien", "/adminjahat", "/admin\\..\\x", "", null, undefined, 42]) {
      expect(safeAdminNext(bad)).toBe("/admin");
    }
  });

  it("tidak kembali ke halaman masuk (hindari putaran)", () => {
    expect(safeAdminNext("/admin/masuk")).toBe("/admin");
    expect(safeAdminNext("/admin/masuk?galat=akses")).toBe("/admin");
  });
});
