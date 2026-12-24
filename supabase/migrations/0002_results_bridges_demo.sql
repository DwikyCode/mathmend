-- MathMend: titik mulai pilihan guru, lembar jembatan, cek ulang, dan kelas contoh.
-- Jalankan sekali di Supabase > SQL Editor, setelah file 0001.
-- Kalau ada bagian yang gagal, seluruh perubahan dibatalkan (begin ... commit).
-- Data yang sudah ada tidak dihapus.

begin;

-- 1. KOLOM BARU -------------------------------------------------------------

-- Kelas contoh untuk tombol "Try the demo". Setiap pengunjung mendapat salinannya sendiri.
alter table public.classes
  add column is_sample boolean not null default false;

alter table public.quizzes
  -- Titik mulai yang dipilih guru saat dua dasar nilainya berdekatan.
  add column start_skill text,
  -- Siswa baru bisa membuka jembatan setelah guru membagikannya.
  add column bridge_open boolean not null default false;

-- 2. TABEL BARU -------------------------------------------------------------

-- Hanya berisi jembatan yang sudah diubah guru. Yang belum diubah memakai isi bawaan.
create table public.bridge_edits (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  skill_id text not null,
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  updated_at timestamptz not null default now(),
  unique (quiz_id, skill_id)
);

-- Satu baris untuk setiap lembar jembatan yang dibuka siswa, beserta 2 soal ceknya.
create table public.bridge_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  skill_id text not null,
  device_key_hash text,
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  correct smallint check (correct >= 0),
  question_count smallint check (question_count >= 1),
  started_at timestamptz not null default now(),
  saved_at timestamptz not null default now(),
  submitted_at timestamptz,
  unique (quiz_id, student_id, skill_id)
);

create index bridge_attempts_student_idx on public.bridge_attempts (student_id);

-- 3. ROW LEVEL SECURITY -----------------------------------------------------

alter table public.bridge_edits enable row level security;
alter table public.bridge_attempts enable row level security;

-- Disiapkan untuk akun guru: setiap guru hanya untuk kelasnya sendiri.
create policy "teacher owns bridge edits" on public.bridge_edits
  for all to authenticated
  using (exists (select 1 from public.quizzes q
    join public.classes c on c.id = q.class_id
    where q.id = quiz_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.quizzes q
    join public.classes c on c.id = q.class_id
    where q.id = quiz_id and c.owner_id = (select auth.uid())));

create policy "teacher owns bridge attempts" on public.bridge_attempts
  for all to authenticated
  using (exists (select 1 from public.quizzes q
    join public.classes c on c.id = q.class_id
    where q.id = quiz_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.quizzes q
    join public.classes c on c.id = q.class_id
    where q.id = quiz_id and c.owner_id = (select auth.uid())));

-- 4. IZIN AKSES -------------------------------------------------------------

-- Sama seperti tabel lain: browser tidak punya izin, semua lewat server MathMend.
revoke all on public.bridge_edits, public.bridge_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.bridge_edits, public.bridge_attempts to service_role;

commit;

-- Beri tahu Data API bahwa ada tabel baru.
notify pgrst, 'reload schema';
