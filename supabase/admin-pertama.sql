-- Membuat vendor Digivit dan akun admin pertama. Jalankan SEKALI di SQL Editor Supabase,
-- SETELAH tiga file di supabase/migrations dijalankan dan user admin dibuat di
-- Authentication → Users. Ganti dua nilai bertanda GANTI di bawah.

do $$
declare
  v_admin_email text := 'GANTI-email-admin@contoh.com';  -- email user yang dibuat di Authentication → Users
  v_admin_name  text := 'GANTI Nama Admin';
  v_user uuid;
  v_vendor uuid;
begin
  select id into v_user from auth.users where email = v_admin_email;
  if v_user is null then
    raise exception 'User % belum ada. Buat dulu di Authentication → Users.', v_admin_email;
  end if;

  select id into v_vendor from public.vendors order by created_at limit 1;
  if v_vendor is null then
    insert into public.vendors(name) values ('Digivit') returning id into v_vendor;
    insert into public.vendor_settings(vendor_id, vendor_name, admin_name, admin_email)
      values (v_vendor, 'Digivit', v_admin_name, v_admin_email);
  end if;

  insert into public.admin_users(id, vendor_id, name, email, role)
    values (v_user, v_vendor, v_admin_name, v_admin_email, 'owner')
    on conflict (id) do update set name = excluded.name, email = excluded.email;

  raise notice 'Admin % terhubung ke vendor %', v_admin_email, v_vendor;
end $$;
