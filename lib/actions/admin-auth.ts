"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { safeAdminNext } from "@/lib/domain/admin-redirect";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminSignInState = { error: string | null; email: string };

const schema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(160)),
  password: z.string().min(1).max(200),
});

/** Pesan galat sengaja umum: tidak membedakan email tak terdaftar, sandi salah, atau bukan admin. */
const GENERIC = "Email atau kata sandi salah.";


export async function signInAdmin(_prev: AdminSignInState, form: FormData): Promise<AdminSignInState> {
  const next = safeAdminNext(form.get("lanjut"));
  if (!isSupabaseConfigured()) redirect(next);

  const parsed = schema.safeParse({ email: form.get("email"), password: form.get("password") });
  const email = typeof form.get("email") === "string" ? String(form.get("email")) : "";
  if (!parsed.success) return { error: GENERIC, email };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    const tooMany = error?.status === 429;
    return { error: tooMany ? "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." : GENERIC, email };
  }

  // Akun Auth yang bukan admin (mis. akun klien) tidak boleh masuk panel admin.
  const { data: admin } = await supabase.from("admin_users").select("id").eq("id", data.user.id).maybeSingle();
  if (!admin) {
    await supabase.auth.signOut();
    return { error: GENERIC, email };
  }
  redirect(next);
}

export async function signOutAdmin() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/masuk");
}
