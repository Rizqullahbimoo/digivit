import "server-only";

/**
 * Autentikasi admin — BELUM TERSAMBUNG (Tahap 2 memakai data DEMO).
 * Saat Supabase Auth dipasang, fungsi ini harus membaca sesi, memastikan baris
 * `admin_users` ada, dan melempar/redirect bila tidak. Semua server action admin
 * sudah memanggil fungsi ini sehingga pemeriksaan cukup ditambahkan di satu tempat.
 */
export async function requireAdmin() {
  return { id: "admin_demo", name: "Admin Digivit (DEMO)", vendorId: "vendor_digivit" };
}
