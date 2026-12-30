-- גם כרטיס חלקי (שהזין שדכן וממתין להשלמה) יכול להשתתף בהצעה.
-- נשארת הבדיקה שהצדדים הם גבר ואישה, ולכן כרטיס בלי מין ידוע עדיין אינו יכול להשתתף.
create or replace function private.check_proposal_sides()
returns trigger
language plpgsql
set search_path to ''
as $$
declare
  m public.registrations; w public.registrations;
begin
  select * into m from public.registrations where id = new.man_id;
  select * into w from public.registrations where id = new.woman_id;
  if m.gender is distinct from 'male' or w.gender is distinct from 'female' then
    raise exception 'proposal sides must be a man and a woman';
  end if;
  return new;
end;
$$;
