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

export interface Registration extends NewRegistration {
  created_at: string;
}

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
}

export const EMPTY_FILTERS: ListFilters = {
  text: '',
  gender: '',
  religious_level: '',
  marital_status: '',
  ageMin: null,
  ageMax: null,
};
