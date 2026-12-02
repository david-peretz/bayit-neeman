import {
  EDA_LABELS, FILLED_BY_LABELS, GENDER_LABELS, RELIGIOUS_LEVEL_LABELS, maritalLabel,
} from './labels';
import { ListFilters, Registration } from './models';

/** גיל בשנים מלאות בתאריך נתון. birthDate בפורמט YYYY-MM-DD. */
export function ageOn(birthDate: string, on: Date = new Date()): number {
  const [y, m, d] = birthDate.split('-').map(Number);
  let age = on.getFullYear() - y;
  const month = on.getMonth() + 1;
  if (month < m || (month === m && on.getDate() < d)) age--;
  return age;
}

/** מחזיר YYYY-MM-DD, או null אם התאריך לא קיים בלוח השנה. */
export function birthDateFromParts(year: number, month: number, day: number): string | null {
  if (![year, month, day].every(Number.isInteger) || year < 1) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function isAdult(birthDate: string, on: Date = new Date()): boolean {
  return ageOn(birthDate, on) >= 18;
}

/** מנקה רווחים ומקפים וממיר קידומת 972 ל-0. */
export function normalizePhone(raw: string): string {
  let digits = (raw ?? '').replace(/[^\d+]/g, '');
  if (digits.startsWith('+972')) digits = '0' + digits.slice(4);
  else if (digits.startsWith('972') && digits.length >= 11) digits = '0' + digits.slice(3);
  return digits.replace(/\+/g, '');
}

export function isValidPhone(raw: string): boolean {
  return /^0\d{8,9}$/.test(normalizePhone(raw));
}

/** תצוגה קריאה: 050-1234567 / 09-7654321. גם שומר על האפס המוביל בגיליון. */
export function formatPhone(phone: string | null | undefined): string {
  const p = normalizePhone(phone ?? '');
  if (/^0\d{9}$/.test(p)) return `${p.slice(0, 3)}-${p.slice(3)}`;
  if (/^0\d{8}$/.test(p)) return `${p.slice(0, 2)}-${p.slice(2)}`;
  return phone ?? '';
}

export function filterRegistrations(
  list: readonly Registration[],
  filters: ListFilters,
  today: Date = new Date(),
): Registration[] {
  const words = filters.text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter(r => {
    if (filters.gender && r.gender !== filters.gender) return false;
    if (filters.religious_level && r.religious_level !== filters.religious_level) return false;
    if (filters.marital_status && r.marital_status !== filters.marital_status) return false;
    if (filters.completeness === 'complete' && !r.is_complete) return false;
    if (filters.completeness === 'partial' && r.is_complete) return false;
    if (filters.ageMin != null || filters.ageMax != null) {
      if (!r.birth_date) return false; // בלי תאריך לידה אי אפשר לדעת אם הגיל בטווח
      const age = ageOn(r.birth_date, today);
      if (filters.ageMin != null && age < filters.ageMin) return false;
      if (filters.ageMax != null && age > filters.ageMax) return false;
    }
    if (words.length) {
      const haystack = [r.first_name, r.last_name, r.city ?? '', r.occupation ?? '', r.education ?? '']
        .join(' ').toLowerCase();
      if (!words.every(w => haystack.includes(w))) return false;
    }
    return true;
  });
}

/**
 * תא CSV בטוח: מצטט לפי הצורך, ומנטרל ערכים שגיליון אלקטרוני היה מריץ כנוסחה
 * (הטופס פתוח לציבור, אז אסור לסמוך על התוכן).
 */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function toCsv(list: readonly Registration[], today: Date = new Date()): string {
  const header = [
    'תאריך הרשמה', 'שם פרטי', 'שם משפחה', 'מין', 'גיל', 'תאריך לידה', 'עיר', 'מצב משפחתי',
    'ילדים', 'רמה דתית', 'עדה', 'גובה', 'עיסוק', 'לימודים', 'על עצמי', 'מה אני מחפש/ת',
    'גיל מבוקש מ-', 'גיל מבוקש עד', 'טלפון', 'אימייל', 'יש תמונה', 'מי מילא', 'שם הממלא',
    'טלפון הממלא', 'ממליץ 1', 'טלפון ממליץ 1', 'קשר ממליץ 1', 'ממליץ 2', 'טלפון ממליץ 2',
    'קשר ממליץ 2', 'כרטיס שלם', 'הערה פנימית',
  ];
  const rows = list.map(r => [
    formatDate(r.created_at), r.first_name, r.last_name, r.gender ? GENDER_LABELS[r.gender] : '',
    r.birth_date ? ageOn(r.birth_date, today) : '', r.birth_date, r.city,
    r.marital_status ? maritalLabel(r.marital_status, r.gender ?? '') : '',
    r.children_count, r.religious_level ? RELIGIOUS_LEVEL_LABELS[r.religious_level] : '', r.eda ? EDA_LABELS[r.eda] : '',
    r.height_cm, r.occupation, r.education, r.about, r.looking_for, r.pref_age_min, r.pref_age_max,
    formatPhone(r.phone), r.email, r.photo_path ? 'כן' : 'לא', FILLED_BY_LABELS[r.filled_by], r.filler_name,
    formatPhone(r.filler_phone), r.ref1_name, formatPhone(r.ref1_phone), r.ref1_relation, r.ref2_name, formatPhone(r.ref2_phone),
    r.ref2_relation, r.is_complete ? 'כן' : 'לא', r.staff_note,
  ]);
  return '﻿' + [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
}
