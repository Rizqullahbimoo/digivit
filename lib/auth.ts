import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminSession = {
  id: string;
  name: string;
  email: string;
  vendorId: string;
  role: "owner" | "staff";
  /** true bila Supabase belum dikonfigurasi (tanpa login sungguhan). */
  demo: boolean;
};

const DEMO_ADMIN: AdminSession = {
  id: "admin_demo",
  name: "Admin Digivit (DEMO)",
  email: "admin@contoh.id",
  vendorId: "vendor_digivit",
  role: "owner",
  demo: true,
};

/**
 * Admin yang sedang login, atau null. Sesi diverifikasi lewat getClaims() (bukan getSession),
 * lalu keanggotaan dicek di tabel admin_users (RLS: admin hanya melihat rekan vendor-nya sendiri).
 * Mode DEMO (Supabase belum dikonfigurasi): selalu admin DEMO.
 * Di-cache per request agar layout, halaman, dan action tidak mengulang query.
 */
export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  if (!isSupabaseConfigured()) return DEMO_ADMIN;
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return null;
  const { data: row } = await supabase
    .from("admin_users")
    .select("id, name, email, vendor_id, role")
    .eq("id", userId)
    .maybeSingle();
  if (!row) return null;
  return { id: row.id, name: row.name, email: row.email, vendorId: row.vendor_id, role: row.role, demo: false };
});

/**
 * Wajib dipanggil di setiap server action, route handler, dan halaman admin.
 * Tanpa sesi admin yang sah: dialihkan ke halaman masuk.
 */
export async function requireAdmin(): Promise<AdminSession> {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/masuk?galat=akses");
  return admin;
}
