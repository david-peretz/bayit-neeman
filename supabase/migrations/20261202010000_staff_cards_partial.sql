-- העתק של המיגרציה staff_cards_partial שהוחלה על הפרויקט ב-Supabase.
-- כרטיס חלקי: שדכן מורשה יכול להוסיף כרטיס עם שם וטלפון בלבד ולהשלים אותו אחר כך.
-- הטופס הציבורי ממשיך לדרוש כרטיס שלם.

alter table public.registrations
  add column is_complete boolean not null default true,
  add column created_by  text check (char_length(created_by) <= 254),
  add column staff_note  text check (char_length(staff_note) <= 1000),
  alter column gender drop not null,
  alter column birth_date drop not null,
  alter column city drop not null,
  alter column marital_status drop not null,
  alter column religious_level drop not null,
  alter column occupation drop not null,
  alter column about drop not null,
  alter column looking_for drop not null,
  alter column consent drop not null,
  alter column consent_version drop not null,
  drop constraint filler_details,
  add constraint filler_details check (
    created_by is not null
    or filled_by = 'self'
    or (filler_name is not null and char_length(filler_name) >= 2
        and filler_phone is not null and candidate_knows)),
  add constraint complete_card check (
    not is_complete
    or (gender is not null and birth_date is not null and city is not null
        and marital_status is not null and religious_level is not null
        and occupation is not null and about is not null and looking_for is not null
        and consent is true and consent_version is not null));

drop policy "anyone can submit a registration" on public.registrations;
create policy "anyone can submit a complete registration"
  on public.registrations for insert to anon, authenticated
  with check (consent is true and is_complete and created_by is null and staff_note is null);

create policy "shadchanim add cards"
  on public.registrations for insert to authenticated
  with check ((select private.is_shadchan())
              and created_by = lower((select auth.jwt()) ->> 'email'));

create policy "shadchanim edit cards"
  on public.registrations for update to authenticated
  using ((select private.is_shadchan()))
  with check ((select private.is_shadchan()));

grant insert (is_complete, created_by, staff_note) on public.registrations to authenticated;
grant update (
  is_complete, staff_note,
  filled_by, filler_name, filler_phone, candidate_knows,
  first_name, last_name, gender, birth_date, city, marital_status, children_count,
  religious_level, eda, height_cm, occupation, education, about, looking_for,
  pref_age_min, pref_age_max, phone, email, photo_path,
  ref1_name, ref1_phone, ref1_relation, ref2_name, ref2_phone, ref2_relation,
  consent, consent_version
) on public.registrations to authenticated;
