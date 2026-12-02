import { birthDateFromParts, normalizePhone } from './logic';
import { Eda, FilledBy, Gender, MaritalStatus, ReligiousLevel, StaffCard } from './models';

/** הערכים הגולמיים של טופס הכרטיס במסך הניהול. רק שם וטלפון חובה. */
export interface StaffCardFormValue {
  first_name: string;
  last_name: string;
  phone: string;
  gender: Gender | '';
  birth_day: string;
  birth_month: string;
  birth_year: string;
  city: string;
  marital_status: MaritalStatus | '';
  children_count: number | null;
  religious_level: ReligiousLevel | '';
  eda: Eda | '';
  height_cm: number | null;
  occupation: string;
  education: string;
  about: string;
  looking_for: string;
  pref_age_min: number | null;
  pref_age_max: number | null;
  email: string;
  filled_by: FilledBy;
  filler_name: string;
  filler_phone: string;
  ref1_name: string;
  ref1_phone: string;
  ref1_relation: string;
  ref2_name: string;
  ref2_phone: string;
  ref2_relation: string;
  staff_note: string;
  /** השדכן מאשר שהמועמד/ת יודע/ת ומסכים/ה להיכלל במאגר. */
  consent: boolean;
}

const text = (v: string) => v.trim().replace(/[ \t]+/g, ' ');
const optional = (v: string) => text(v) || null;
const whole = (n: number | null) => (n == null || !Number.isFinite(n) ? null : Math.round(n));

function referee(name: string, phone: string, relation: string): [string, string, string] | [null, null, null] {
  const complete = text(name) && normalizePhone(phone) && text(relation);
  return complete ? [text(name), normalizePhone(phone), text(relation)] : [null, null, null];
}

/** מה חסר כדי שהכרטיס ייחשב שלם. רשימה ריקה = הכרטיס שלם. */
export function missingForComplete(card: Omit<StaffCard, 'is_complete'>): string[] {
  const missing: string[] = [];
  if (!card.gender) missing.push('מין');
  if (!card.birth_date) missing.push('תאריך לידה');
  if (!card.city) missing.push('עיר מגורים');
  if (!card.marital_status) missing.push('מצב משפחתי');
  if (!card.religious_level) missing.push('רמה דתית');
  if (!card.occupation) missing.push('עיסוק');
  if (!card.about) missing.push('כמה מילים על המועמד/ת');
  if (!card.looking_for) missing.push('מה מחפשים בבן/בת הזוג');
  if (!card.consent) missing.push('אישור שהמועמד/ת מסכים/ה להיכלל במאגר');
  return missing;
}

/**
 * הופך טופס ניהול תקין לשורה למסד. הכרטיס מסומן שלם רק אם לא חסר בו דבר,
 * כך ששדכן לא יכול לסמן בטעות כרטיס חלקי כשלם.
 */
export function buildStaffCard(
  v: StaffCardFormValue,
  id: string,
  photoPath: string | null,
  consentVersion: string,
): StaffCard {
  const anyBirthPart = v.birth_day || v.birth_month || v.birth_year;
  const birth = anyBirthPart
    ? birthDateFromParts(Number(v.birth_year), Number(v.birth_month), Number(v.birth_day))
    : null;
  if (anyBirthPart && !birth) throw new Error('buildStaffCard called with an invalid birth date');

  const [r1n, r1p, r1r] = referee(v.ref1_name, v.ref1_phone, v.ref1_relation);
  const [r2n, r2p, r2r] = referee(v.ref2_name, v.ref2_phone, v.ref2_relation);
  const byOther = v.filled_by !== 'self';
  const single = v.marital_status === 'single' || v.marital_status === '';

  const card: Omit<StaffCard, 'is_complete'> = {
    id,
    filled_by: v.filled_by,
    filler_name: byOther ? optional(v.filler_name) : null,
    filler_phone: byOther ? normalizePhone(v.filler_phone) || null : null,
    candidate_knows: byOther && v.consent,
    first_name: text(v.first_name),
    last_name: text(v.last_name),
    gender: v.gender || null,
    birth_date: birth,
    city: optional(v.city),
    marital_status: v.marital_status || null,
    children_count: single ? 0 : Math.max(0, whole(v.children_count) ?? 0),
    religious_level: v.religious_level || null,
    eda: v.eda || null,
    height_cm: whole(v.height_cm),
    occupation: optional(v.occupation),
    education: optional(v.education),
    about: v.about.trim() || null,
    looking_for: v.looking_for.trim() || null,
    pref_age_min: whole(v.pref_age_min),
    pref_age_max: whole(v.pref_age_max),
    phone: normalizePhone(v.phone),
    email: optional(v.email)?.toLowerCase() ?? null,
    photo_path: photoPath,
    ref1_name: r1n, ref1_phone: r1p, ref1_relation: r1r,
    ref2_name: r2n, ref2_phone: r2p, ref2_relation: r2r,
    staff_note: v.staff_note.trim() || null,
    consent: v.consent ? true : null,
    consent_version: v.consent ? consentVersion : null,
  };
  return { ...card, is_complete: missingForComplete(card).length === 0 };
}
