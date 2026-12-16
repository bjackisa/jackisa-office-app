-- Regenerate education identifiers into compact, non-sequential formats:
--   modules:  M + 7 random characters  (e.g. M2692889)
--   students: ST + 6 random characters (e.g. ST62UC99)
--
-- The alphabet is 2-9 plus A-Z without I and O, so codes are easy to read
-- aloud and cannot be inferred from another record. Run once.

create or replace function public.education_random_code(p_prefix text, p_length int)
returns text
language plpgsql
volatile
as $$
declare
  alphabet text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  first_alphabet text := '23456789ABCDEFGHJKLMNPQRSTVWXYZ';
  bytes bytea := gen_random_bytes(p_length);
  chars text;
  token text := '';
  i int;
begin
  for i in 0..p_length - 1 loop
    chars := case when i = 0 and p_prefix = 'ST' then first_alphabet else alphabet end;
    token := token || substr(chars, (get_byte(bytes, i) % length(chars)) + 1, 1);
  end loop;
  return p_prefix || token;
end;
$$;

do $$
declare
  row record;
  next_code text;
  attempts int;
begin
  for row in select id from public.education_modules loop
    attempts := 0;
    loop
      next_code := public.education_random_code('M', 7);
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
  for row in select id from public.students loop
    attempts := 0;
    loop
      next_code := public.education_random_code('ST', 6);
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
