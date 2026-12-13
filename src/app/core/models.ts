export type FilledBy = 'self' | 'parent' | 'relative';
export type Gender = 'male' | 'female';
export type MaritalStatus = 'single' | 'divorced' | 'widowed';
export type ReligiousLevel = 'haredi' | 'hardal' | 'torani' | 'dati_leumi' | 'masorti' | 'other';
export type Eda = 'ashkenazi' | 'sephardi' | 'yemenite' | 'mixed' | 'other';

/** כרטיס כפי שנשלח מהטופס. שמות השדות זהים לעמודות בטבלת registrations. */
export interface NewRegistration {
  id: string;
  filled_by: FilledBy;
  filler_name: string | null;
  filler_phone: string | null;
  candidate_knows: boolean;
  first_name: string;
  last_name: string;
  gender: Gender;
  birth_date: string; // YYYY-MM-DD
  city: string;
  marital_status: MaritalStatus;
  children_count: number;
  religious_level: ReligiousLevel;
  eda: Eda | null;
  height_cm: number | null;
  occupation: string;
  education: string | null;
  about: string;
  looking_for: string;
  pref_age_min: number | null;
  pref_age_max: number | null;
  phone: string;
  email: string | null;
  photo_path: string | null;
  /** ממליצים הם רשות. ממליץ שנמסר כולל תמיד שם, טלפון וקשר. */
  ref1_name: string | null;
  ref1_phone: string | null;
  ref1_relation: string | null;
  ref2_name: string | null;
  ref2_phone: string | null;
  ref2_relation: string | null;
  consent: true;
  consent_version: string;
}

/** שדות שחובה בטופס הציבורי אבל יכולים להיות ריקים בכרטיס חלקי שהזין שדכן. */
type CompletableFields =
  | 'gender' | 'birth_date' | 'city' | 'marital_status' | 'religious_level'
  | 'occupation' | 'about' | 'looking_for';

/** כרטיס כפי שהוא שמור במאגר: שלם (מהטופס הציבורי או אחרי השלמה) או חלקי. */
export interface Registration extends Omit<NewRegistration, CompletableFields | 'consent' | 'consent_version'> {
  created_at: string;
  /** false = כרטיס חלקי שממתין להשלמה. */
  is_complete: boolean;
  /** אימייל השדכן שהזין את הכרטיס; null אם הגיע מהטופס הציבורי. */
  created_by: string | null;
  staff_note: string | null;
  gender: Gender | null;
  birth_date: string | null;
  city: string | null;
  marital_status: MaritalStatus | null;
  religious_level: ReligiousLevel | null;
  occupation: string | null;
  about: string | null;
  looking_for: string | null;
  consent: true | null;
  consent_version: string | null;
}

/** הכרטיס כפי שבעל הקישור האישי רואה אותו: בלי השדות הפנימיים של הצוות. */
export type OwnCard = Omit<Registration, 'staff_note' | 'created_by'>;

/** כרטיס שהזין או ערך שדכן: כל עמודות הכרטיס חוץ מאלה שהמערכת קובעת. */
export type StaffCard = Omit<Registration, 'created_at' | 'created_by'>;

export interface Shadchan {
  email: string;
  full_name: string;
}

export interface ListFilters {
  text: string;
  gender: Gender | '';
  religious_level: ReligiousLevel | '';
  marital_status: MaritalStatus | '';
  ageMin: number | null;
  ageMax: number | null;
  completeness: '' | 'complete' | 'partial';
}

export const EMPTY_FILTERS: ListFilters = {
  text: '',
  gender: '',
  religious_level: '',
  marital_status: '',
  ageMin: null,
  ageMax: null,
  completeness: '',
};
