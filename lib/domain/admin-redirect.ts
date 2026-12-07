/**
 * Tujuan setelah admin masuk. Hanya path internal panel admin yang diterima
 * (mencegah open redirect lewat ?lanjut=https://situs-lain atau //situs-lain).
 */
export function safeAdminNext(raw: unknown): string {
  const v = typeof raw === "string" ? raw.trim() : "";
  if (!v.startsWith("/admin")) return "/admin";
  if (v.startsWith("//") || v.includes("\\") || /[\u0000-\u001f]/.test(v)) return "/admin";
  if (v !== "/admin" && !/^\/admin[/?#]/.test(v)) return "/admin";
  if (/^\/admin\/masuk(?:[/?#]|$)/.test(v)) return "/admin";
  return v;
}
