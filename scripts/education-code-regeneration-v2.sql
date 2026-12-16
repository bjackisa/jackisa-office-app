-- Regenerate education identifiers into non-sequential, non-guessable formats:
--   modules:  MOD-YYYY-XXXX-XXXX
--   students: STU-YYYY-XXXX-XXXX
--
-- Tokens use Crockford Base32 (no I, L, O or U), so they are easy to read
-- aloud and impossible to infer from another record. Run once.

create or replace function public.education_random_code(p_prefix text, p_year int)
returns text
language plpgsql
volatile
as $$
declare
  alphabet text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  bytes bytea := gen_random_bytes(8);
  token text := '';
  i int;
begin
  for i in 0..7 loop
    token := token || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
  end loop;
  return p_prefix || '-' || p_year || '-' || substr(token, 1, 4) || '-' || substr(token, 5, 4);
end;
$$;

do $$
declare
  row record;
  next_code text;
  attempts int;
begin
  for row in select id, created_at from public.education_modules loop
    attempts := 0;
    loop
      next_code := public.education_random_code('MOD', extract(year from coalesce(row.created_at, now()))::int);
      begin
        update public.education_modules set module_code = next_code where id = row.id;
        exit;
      exception when unique_violation then
        attempts := attempts + 1;
        if attempts >= 20 then raise; end if;
      end;
    end loop;
  end loop;
end;
$$;

do $$
declare
  row record;
  next_code text;
  attempts int;
begin
  for row in select id, created_at from public.students loop
    attempts := 0;
    loop
      next_code := public.education_random_code('STU', extract(year from coalesce(row.created_at, now()))::int);
      begin
        update public.students set student_id = next_code where id = row.id;
        exit;
      exception when unique_violation then
        attempts := attempts + 1;
        if attempts >= 20 then raise; end if;
      end;
    end loop;
  end loop;
end;
$$;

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

drop function public.education_random_code(text, int);
