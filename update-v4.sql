-- Barwise Live Labs v4: department version (teachers, PINs, labs by grade).
-- Run once in Supabase -> SQL Editor -> New query -> Run. Safe to run more than once.

create table if not exists teachers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  courses jsonb not null default '[]'::jsonb,   -- grades they teach: "6", "7", "8"
  pin_hash text,                                  -- set by the teacher the first time they sign in
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table teachers enable row level security;
drop policy if exists "lab all" on teachers;
create policy "lab all" on teachers for all to anon, authenticated using (true) with check (true);

-- The history department (only added if the table is empty)
insert into teachers (name, courses, is_admin)
select * from (values
  ('Chartier',  '["6"]'::jsonb,      false),
  ('Skeeler',   '["6","7"]'::jsonb,  false),
  ('Thorne',    '["6"]'::jsonb,      false),
  ('Jumper',    '["6"]'::jsonb,      false),
  ('Dorman',    '["7"]'::jsonb,      true),
  ('Wilkinson', '["7"]'::jsonb,      false),
  ('Burross',   '["8"]'::jsonb,      false),
  ('Picht',     '["8"]'::jsonb,      false),
  ('Wood',      '["8"]'::jsonb,      false)
) as v(name, courses, is_admin)
where not exists (select 1 from teachers);

-- Labs belong to a grade and a unit
alter table labs add column if not exists course text;
alter table labs add column if not exists unit text;
alter table labs add column if not exists added_by uuid;
update labs set course = '7' where course is null;
update labs set unit = 'Unit 7 · Early Statehood' where unit is null;
update labs set added_by = (select id from teachers where name = 'Dorman' limit 1) where added_by is null;

-- Games belong to the teacher who hosted them
alter table sessions add column if not exists teacher_id uuid;
update sessions set teacher_id = (select id from teachers where name = 'Dorman' limit 1) where teacher_id is null;
