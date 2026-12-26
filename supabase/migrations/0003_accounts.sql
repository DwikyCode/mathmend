-- MathMend: akun guru, satu akun admin, dan batas percobaan masuk.
-- Jalankan sekali di Supabase > SQL Editor, setelah file 0001 dan 0002.
-- Kalau ada bagian 1-6 yang gagal, semuanya dibatalkan (begin ... commit).
-- Kelas dan jawaban siswa yang sudah ada tidak diubah atau dihapus.

begin;

-- 1. PROFIL -----------------------------------------------------------------

-- Email dan kata sandi disimpan Supabase Auth. Peran disimpan di sini karena
-- pengguna tidak punya izin apa pun ke tabel ini.
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  role text not null default 'teacher' check (role in ('teacher', 'admin')),
  active boolean not null default true,
  -- Kosong berarti pemilik email belum terbukti, walaupun Supabase menandainya
  -- terkonfirmasi. Diisi hanya setelah pengguna membuka link dari email itu.
  email_proven_at timestamptz,
  created_at timestamptz not null default now(),
  check (role <> 'admin' or active)
);

-- Database menolak admin kedua.
create unique index profiles_one_admin on public.profiles (role) where role = 'admin';

-- Setiap akun baru selalu menjadi guru, apa pun yang dikirim pendaftarnya.
create function public.add_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, name)
  values (new.id, coalesce(
    nullif(left(btrim(new.raw_user_meta_data ->> 'name'), 80), ''),
    nullif(left(split_part(new.email, '@', 1), 80), ''),
    'Guru'));
  return new;
end $$;

create trigger add_profile after insert on auth.users
  for each row execute function public.add_profile();

-- Email yang diganti harus dibuktikan lagi.
create function public.email_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email_proven_at = null where user_id = new.id;
  return new;
end $$;

create trigger email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.email_changed();

-- Akun yang sudah ada sebelum file ini dijalankan.
insert into public.profiles (user_id, name)
select id, coalesce(nullif(left(split_part(email, '@', 1), 80), ''), 'Guru') from auth.users
on conflict do nothing;

-- 2. SIAPA YANG SEDANG MASUK ------------------------------------------------

-- Sesinya dicocokkan ke auth.sessions, jadi perangkat yang sudah dikeluarkan
-- dan akun yang dinonaktifkan langsung ditolak tanpa menunggu tokennya habis.
create function public.my_account()
returns table (user_id uuid, name text, email text, role text, active boolean)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.name, u.email::text, p.role, p.active
  from public.profiles p
  join auth.users u on u.id = p.user_id
  join auth.sessions s on s.user_id = p.user_id
  where p.user_id = (select auth.uid())
    and s.id = ((select auth.jwt()) ->> 'session_id')::uuid
$$;

create function public.is_active_teacher() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.my_account() a where a.active and a.role = 'teacher')
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.my_account() a where a.active and a.role = 'admin')
$$;

-- 3. SETIAP GURU HANYA KELASNYA SENDIRI ---------------------------------------

-- Aturan tabel siswa, kuis, jawaban, dan latihan (file 0001 dan 0002) membaca
-- tabel kelas, jadi syarat di sini berlaku juga untuk semuanya.
drop policy "teacher owns class" on public.classes;
create policy "teacher owns class" on public.classes
  for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_active_teacher()))
  with check (owner_id = (select auth.uid()) and (select public.is_active_teacher()));

-- Hanya kolom yang memang boleh diisi guru. Jawaban siswa tidak bisa diubah guru.
grant select, delete on public.classes, public.students, public.quizzes,
  public.quiz_attempts, public.bridge_edits, public.bridge_attempts to authenticated;
grant insert (owner_id, name, grade) on public.classes to authenticated;
grant insert (class_id, name, position), update (name) on public.students to authenticated;
grant insert (class_id, code, chapter_id, custom_chapter, skill_ids, question_ids),
  update (is_open, start_skill, bridge_open) on public.quizzes to authenticated;
grant insert (quiz_id, skill_id, content, updated_at),
  update (quiz_id, skill_id, content, updated_at) on public.bridge_edits to authenticated;

-- 4. HALAMAN ADMIN ----------------------------------------------------------

-- Hanya jumlah kelas. Tidak ada nama kelas, nama siswa, atau nilai.
create function public.admin_teachers()
returns table (user_id uuid, name text, email text, active boolean, created_at timestamptz, classes bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  return query
    select p.user_id, p.name, u.email::text, p.active, p.created_at,
      (select count(*) from public.classes c where c.owner_id = p.user_id)
    from public.profiles p join auth.users u on u.id = p.user_id
    where p.role = 'teacher'
    order by p.created_at desc;
end $$;

create function public.admin_set_active(p_teacher uuid, p_active boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update public.profiles p set active = p_active where p.user_id = p_teacher and p.role = 'teacher';
  return found;
end $$;

-- 5. BATAS PERCOBAAN --------------------------------------------------------

-- `key` adalah sidik (hash) dari email dan alamat jaringan. Alamat aslinya
-- tidak pernah disimpan, dan barisnya dihapus setelah satu jam.
create table public.auth_limits (
  key text primary key check (key ~ '^[0-9a-f]{64}$'),
  tries integer not null default 0,
  blocked_until timestamptz,
  last_at timestamptz not null default now()
);
create index auth_limits_last_idx on public.auth_limits (last_at);

-- Dihitung sebelum kata sandi diperiksa, supaya banyak percobaan sekaligus tidak lolos.
-- wait_now: masih harus menunggu berapa detik (0 = boleh mencoba).
-- wait_next: lama menunggu kalau percobaan ini ternyata salah.
create function public.auth_try(p_key text, p_free integer, p_waits integer[])
returns table (wait_now integer, wait_next integer)
language plpgsql security definer set search_path = '' as $$
declare
  spot public.auth_limits;
  pause integer := 0;
begin
  delete from public.auth_limits where key in (
    select l.key from public.auth_limits l
    where l.last_at < now() - interval '1 hour' for update skip locked);
  insert into public.auth_limits as l (key) values (p_key)
    on conflict (key) do update set last_at = l.last_at
    returning * into spot;
  if spot.blocked_until > clock_timestamp() then
    return query select ceil(extract(epoch from spot.blocked_until - clock_timestamp()))::integer, 0;
    return;
  end if;
  if spot.tries + 1 >= p_free then
    pause := p_waits[least(spot.tries + 2 - p_free, cardinality(p_waits))];
  end if;
  update public.auth_limits set tries = spot.tries + 1, last_at = clock_timestamp(),
    blocked_until = case when pause > 0 then clock_timestamp() + make_interval(secs => pause) end
    where key = p_key;
  return query select 0, pause;
end $$;

-- Setelah berhasil: hitungan orang itu dihapus, dan percobaannya tidak dihitung untuk jaringannya.
create function public.auth_passed(p_person text, p_network text) returns void
language sql security definer set search_path = '' as $$
  delete from public.auth_limits where key = p_person;
  update public.auth_limits set tries = greatest(tries - 1, 0), blocked_until = null where key = p_network;
$$;

-- 6. IZIN AKSES -------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.auth_limits enable row level security;
revoke all on public.profiles, public.auth_limits from public, anon, authenticated;
grant select, update on public.profiles to service_role;
grant select, delete on public.auth_limits to service_role;

revoke all on function public.add_profile(), public.email_changed(), public.my_account(),
  public.is_active_teacher(), public.is_admin(), public.admin_teachers(),
  public.admin_set_active(uuid, boolean), public.auth_try(text, integer, integer[]),
  public.auth_passed(text, text) from public, anon, authenticated;
grant execute on function public.my_account(), public.is_active_teacher(),
  public.admin_teachers(), public.admin_set_active(uuid, boolean) to authenticated;
grant execute on function public.auth_try(text, integer, integer[]),
  public.auth_passed(text, text) to service_role;

commit;

-- Beri tahu Data API bahwa ada tabel dan fungsi baru.
notify pgrst, 'reload schema';

-- 7. HAPUS OTOMATIS ---------------------------------------------------------

-- Setiap 15 menit, hitungan yang lebih lama dari satu jam dihapus,
-- juga kalau tidak ada yang sedang membuka website.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('mathmend-auth-limits', '*/15 * * * *', $$
  delete from public.auth_limits where last_at < now() - interval '1 hour';
  delete from cron.job_run_details where end_time < now() - interval '2 days';
$$);

-- Hasil yang benar: satu baris bernama mathmend-auth-limits.
select jobname, schedule, active from cron.job where jobname = 'mathmend-auth-limits';
