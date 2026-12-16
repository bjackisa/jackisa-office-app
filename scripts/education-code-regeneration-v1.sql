-- Regenerate education identifiers into stable, human-readable formats:
--   modules:  MOD-YYYY-NNNN  (sequence per company and year)
--   students: STU-YYYY-NNNNN (sequence per company and year)
--
-- Run once. The script is idempotent and keeps existing rows in creation order.

with ranked as (
  select
    id,
    'MOD-' || to_char(coalesce(created_at, now()), 'YYYY') || '-' ||
      lpad(
        row_number() over (
          partition by company_id, date_trunc('year', coalesce(created_at, now()))
          order by coalesce(created_at, now()), id
        )::text,
        4,
        '0'
      ) as new_code
  from public.education_modules
)
update public.education_modules m
set module_code = ranked.new_code
from ranked
where m.id = ranked.id
  and m.module_code is distinct from ranked.new_code;

with ranked as (
  select
    id,
    'STU-' || to_char(coalesce(created_at, now()), 'YYYY') || '-' ||
      lpad(
        row_number() over (
          partition by company_id, date_trunc('year', coalesce(created_at, now()))
          order by coalesce(created_at, now()), id
        )::text,
        5,
        '0'
      ) as new_code
  from public.students
)
update public.students s
set student_id = ranked.new_code
from ranked
where s.id = ranked.id
  and s.student_id is distinct from ranked.new_code;

update public.student_user_links l
set student_number = s.student_id
from public.students s
where l.student_id = s.id
  and l.student_number is distinct from s.student_id;

create unique index if not exists students_company_student_id_key
  on public.students (company_id, student_id)
  where student_id is not null;

create unique index if not exists education_modules_company_module_code_key
  on public.education_modules (company_id, module_code);
