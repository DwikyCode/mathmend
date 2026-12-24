-- MathMend, Chat 1: kelas, siswa, kuis, dan jawaban siswa.
-- Jalankan sekali di Supabase > SQL Editor. Kalau ada bagian yang gagal,
-- seluruh perubahan dibatalkan (begin ... commit).

begin;

-- 1. TABEL ------------------------------------------------------------------

-- owner_id masih kosong sampai akun guru dibuat (Chat 3).
-- Sebelum itu, kelas dikenali dari kunci acak di browser guru;
-- yang disimpan di sini hanya sidik (hash) kuncinya.
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete cascade,
  device_key_hash text,
  name text not null check (char_length(name) between 1 and 80),
  grade smallint not null check (grade between 7 and 9),
  created_at timestamptz not null default now(),
  check (owner_id is not null or device_key_hash is not null)
);

-- Hanya nama panggilan atau inisial; tidak ada data lain tentang siswa.
create table public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (class_id, name)
);

create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{8,16}$'),
  chapter_id text,
  custom_chapter text check (char_length(custom_chapter) between 1 and 120),
  skill_ids text[] not null check (cardinality(skill_ids) between 1 and 4),
  question_ids text[] not null check (cardinality(question_ids) between 1 and 40),
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  check ((chapter_id is null) <> (custom_chapter is null))
);

-- Satu siswa punya satu pengerjaan per kuis.
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  source text not null default 'link' check (source in ('link', 'paper')),
  device_key_hash text,
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  correct_by_skill jsonb,
  total_correct smallint check (total_correct >= 0),
  blank_count smallint check (blank_count >= 0),
  left_page_count integer not null default 0 check (left_page_count >= 0),
  started_at timestamptz not null default now(),
  saved_at timestamptz not null default now(),
  submitted_at timestamptz,
  unique (quiz_id, student_id)
);

create index classes_owner_idx on public.classes (owner_id);
create index classes_device_idx on public.classes (device_key_hash);
create index quizzes_class_idx on public.quizzes (class_id);
create index quiz_attempts_student_idx on public.quiz_attempts (student_id);

-- 2. ROW LEVEL SECURITY -----------------------------------------------------

alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_attempts enable row level security;

-- Disiapkan untuk akun guru: setiap guru hanya untuk kelasnya sendiri.
create policy "teacher owns class" on public.classes
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "teacher owns students" on public.students
  for all to authenticated
  using (exists (select 1 from public.classes c
    where c.id = class_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.classes c
    where c.id = class_id and c.owner_id = (select auth.uid())));

create policy "teacher owns quizzes" on public.quizzes
  for all to authenticated
  using (exists (select 1 from public.classes c
    where c.id = class_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.classes c
    where c.id = class_id and c.owner_id = (select auth.uid())));

create policy "teacher owns attempts" on public.quiz_attempts
  for all to authenticated
  using (exists (select 1 from public.quizzes q
    join public.classes c on c.id = q.class_id
    where q.id = quiz_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.quizzes q
    join public.classes c on c.id = q.class_id
    where q.id = quiz_id and c.owner_id = (select auth.uid())));

-- 3. IZIN AKSES -------------------------------------------------------------

-- Browser (anon dan authenticated) belum diberi izin apa pun.
-- Semua baca-tulis lewat server MathMend (service_role = kunci secret).
revoke all on public.classes, public.students, public.quizzes, public.quiz_attempts
  from public, anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete
  on public.classes, public.students, public.quizzes, public.quiz_attempts
  to service_role;

commit;

-- Beri tahu Data API bahwa ada tabel baru.
notify pgrst, 'reload schema';
