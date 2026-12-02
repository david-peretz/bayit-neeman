-- העתק של המיגרציה make_referees_optional שהוחלה על הפרויקט ב-Supabase.
-- ממליצים הופכים לרשות. ממליץ שנמסר חייב להיות שלם: שם, טלפון וקשר.
alter table public.registrations
  alter column ref1_name drop not null,
  alter column ref1_phone drop not null,
  alter column ref1_relation drop not null,
  alter column ref2_name drop not null,
  alter column ref2_phone drop not null,
  alter column ref2_relation drop not null,
  add constraint ref1_complete check (
    (ref1_name is null and ref1_phone is null and ref1_relation is null)
    or (ref1_name is not null and ref1_phone is not null and ref1_relation is not null)),
  add constraint ref2_complete check (
    (ref2_name is null and ref2_phone is null and ref2_relation is null)
    or (ref2_name is not null and ref2_phone is not null and ref2_relation is not null));
