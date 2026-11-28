import { Eda, FilledBy, Gender, MaritalStatus, ReligiousLevel } from './models';

export const GENDER_LABELS: Record<Gender, string> = { male: 'גבר', female: 'אישה' };

export const FILLED_BY_LABELS: Record<FilledBy, string> = {
  self: 'המועמד/ת עצמו/ה',
  parent: 'הורה',
  relative: 'קרוב/ת משפחה',
};

export const RELIGIOUS_LEVEL_LABELS: Record<ReligiousLevel, string> = {
  haredi: 'חרדי',
  hardal: 'חרדי-לאומי (חרד"ל)',
  torani: 'דתי-לאומי תורני',
  dati_leumi: 'דתי-לאומי',
  masorti: 'מסורתי',
  other: 'אחר',
};

export const EDA_LABELS: Record<Eda, string> = {
  ashkenazi: 'אשכנזי',
  sephardi: 'ספרדי / עדות המזרח',
  yemenite: 'תימני',
  mixed: 'מעורב',
  other: 'אחר',
};

/** מצב משפחתי בניסוח שמתאים למגדר. */
export function maritalLabel(status: MaritalStatus, gender: Gender | '' = ''): string {
  const forms: Record<MaritalStatus, [string, string, string]> = {
    single: ['רווק', 'רווקה', 'רווק/ה'],
    divorced: ['גרוש', 'גרושה', 'גרוש/ה'],
    widowed: ['אלמן', 'אלמנה', 'אלמן/ה'],
  };
  const [m, f, n] = forms[status];
  return gender === 'male' ? m : gender === 'female' ? f : n;
}

export const RELIGIOUS_LEVELS = Object.keys(RELIGIOUS_LEVEL_LABELS) as ReligiousLevel[];
export const EDOT = Object.keys(EDA_LABELS) as Eda[];
export const MARITAL_STATUSES: MaritalStatus[] = ['single', 'divorced', 'widowed'];
