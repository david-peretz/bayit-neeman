import { birthDateFromParts, normalizePhone } from './logic';
import { Eda, FilledBy, Gender, MaritalStatus, NewRegistration, ReligiousLevel } from './models';

/** הערכים הגולמיים של טופס ההרשמה. */
export interface RegistrationFormValue {
  filled_by: FilledBy;
  filler_name: string;
  filler_phone: string;
  candidate_knows: boolean;
  first_name: string;
  last_name: string;
  gender: Gender | '';
  birth_day: string;
  birth_month: string;
  birth_year: string;
  city: string;
  marital_status: MaritalStatus;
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
  phone: string;
  email: string;
  ref1_name: string;
  ref1_phone: string;
  ref1_relation: string;
  ref2_name: string;
  ref2_phone: string;
  ref2_relation: string;
}

const text = (v: string) => v.trim().replace(/[ \t]+/g, ' ');
const optional = (v: string) => text(v) || null;

type RefereeColumns<N extends 1 | 2> = Record<`ref${N}_name` | `ref${N}_phone` | `ref${N}_relation`, string | null>;

/** ממליץ הוא רשות: נשמר רק אם נמסרו שם, טלפון וקשר. אחרת שלושת השדות ריקים. */
function referee<N extends 1 | 2>(n: N, name: string, phone: string, relation: string): RefereeColumns<N> {
  const complete = text(name) && normalizePhone(phone) && text(relation);
  return {
    [`ref${n}_name`]: complete ? text(name) : null,
    [`ref${n}_phone`]: complete ? normalizePhone(phone) : null,
    [`ref${n}_relation`]: complete ? text(relation) : null,
  } as RefereeColumns<N>;
}

/** הופך טופס תקין לשורה למסד: מנקה רווחים, מנרמל טלפונים ומאפס שדות שאינם רלוונטיים. */
export function buildRegistration(
  v: RegistrationFormValue,
  id: string,
  hasPhoto: boolean,
  consentVersion: string,
): NewRegistration {
  const birth = birthDateFromParts(Number(v.birth_year), Number(v.birth_month), Number(v.birth_day));
  if (!birth || !v.gender || !v.religious_level) {
    throw new Error('buildRegistration called with an invalid form');
  }
  const byOther = v.filled_by !== 'self';
  return {
    id,
    filled_by: v.filled_by,
    filler_name: byOther ? text(v.filler_name) : null,
    filler_phone: byOther ? normalizePhone(v.filler_phone) : null,
    candidate_knows: byOther ? v.candidate_knows : false,
    first_name: text(v.first_name),
    last_name: text(v.last_name),
    gender: v.gender,
    birth_date: birth,
    city: text(v.city),
    marital_status: v.marital_status,
    children_count: v.marital_status === 'single' ? 0 : Math.max(0, Math.trunc(v.children_count ?? 0)),
    religious_level: v.religious_level,
    eda: v.eda || null,
    height_cm: v.height_cm == null ? null : Math.round(v.height_cm),
    occupation: text(v.occupation),
    education: optional(v.education),
    about: v.about.trim(),
    looking_for: v.looking_for.trim(),
    pref_age_min: v.pref_age_min == null ? null : Math.round(v.pref_age_min),
    pref_age_max: v.pref_age_max == null ? null : Math.round(v.pref_age_max),
    phone: normalizePhone(v.phone),
    email: optional(v.email)?.toLowerCase() ?? null,
    photo_path: hasPhoto ? `${id}.jpg` : null,
    ...referee(1, v.ref1_name, v.ref1_phone, v.ref1_relation),
    ...referee(2, v.ref2_name, v.ref2_phone, v.ref2_relation),
    consent: true,
    consent_version: consentVersion,
  };
}
