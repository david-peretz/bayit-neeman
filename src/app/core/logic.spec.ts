import { describe, expect, it } from 'vitest';
import {
  ageOn, birthDateFromParts, csvCell, filterRegistrations, formatPhone, isAdult, isValidPhone,
  normalizePhone, toCsv,
} from './logic';
import { EMPTY_FILTERS, Registration } from './models';

const today = new Date(2026, 10, 28); // 28.11.2026

function reg(over: Partial<Registration>): Registration {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    created_at: '2026-11-20T10:00:00Z',
    filled_by: 'self', filler_name: null, filler_phone: null, candidate_knows: false,
    first_name: 'אברהם', last_name: 'כהן', gender: 'male', birth_date: '1999-05-10',
    city: 'רעננה', marital_status: 'single', children_count: 0, religious_level: 'torani',
    eda: null, height_cm: null, occupation: 'מהנדס תוכנה', education: null,
    about: 'א'.repeat(25), looking_for: 'ב'.repeat(25), pref_age_min: null, pref_age_max: null,
    phone: '0501234567', email: null, photo_path: null,
    ref1_name: 'ר1', ref1_phone: '0521111111', ref1_relation: 'חבר',
    ref2_name: 'ר2', ref2_phone: '0522222222', ref2_relation: 'רב',
    consent: true, consent_version: 't', is_complete: true, created_by: null, staff_note: null, ...over,
  };
}

describe('ageOn', () => {
  it('counts full years only', () => {
    expect(ageOn('2000-11-28', today)).toBe(26);
    expect(ageOn('2000-11-29', today)).toBe(25);
    expect(ageOn('2000-01-01', today)).toBe(26);
  });
  it('handles a 29 February birthday', () => {
    expect(ageOn('2004-02-29', new Date(2026, 1, 28))).toBe(21);
    expect(ageOn('2004-02-29', new Date(2026, 2, 1))).toBe(22);
  });
});

describe('birthDateFromParts', () => {
  it('formats a real date as YYYY-MM-DD', () => {
    expect(birthDateFromParts(1999, 5, 7)).toBe('1999-05-07');
  });
  it('rejects dates that do not exist', () => {
    expect(birthDateFromParts(2001, 2, 30)).toBeNull();
    expect(birthDateFromParts(2001, 13, 1)).toBeNull();
    expect(birthDateFromParts(0, 1, 1)).toBeNull();
    expect(birthDateFromParts(NaN, 1, 1)).toBeNull();
  });
});

describe('isAdult', () => {
  it('is true exactly from the 18th birthday', () => {
    expect(isAdult('2008-11-28', today)).toBe(true);
    expect(isAdult('2008-11-29', today)).toBe(false);
  });
});

describe('phone', () => {
  it('normalizes spaces, dashes and the +972 prefix', () => {
    expect(normalizePhone('050-123 4567')).toBe('0501234567');
    expect(normalizePhone('+972 50-123-4567')).toBe('0501234567');
    expect(normalizePhone('972501234567')).toBe('0501234567');
    expect(normalizePhone(' 09-7654321 ')).toBe('097654321');
  });
  it('accepts Israeli mobile and landline numbers only', () => {
    expect(isValidPhone('050-1234567')).toBe(true);
    expect(isValidPhone('09-7654321')).toBe(true);
    expect(isValidPhone('+972501234567')).toBe(true);
    expect(isValidPhone('12345')).toBe(false);
    expect(isValidPhone('0501234567890')).toBe(false);
    expect(isValidPhone('abc')).toBe(false);
    expect(isValidPhone('')).toBe(false);
  });
});

describe('formatPhone', () => {
  it('adds a dash after the prefix', () => {
    expect(formatPhone('0501234567')).toBe('050-1234567');
    expect(formatPhone('097654321')).toBe('09-7654321');
    expect(formatPhone(null)).toBe('');
  });
});

describe('filterRegistrations', () => {
  const list = [
    reg({ id: 'a', first_name: 'אברהם', gender: 'male', birth_date: '1999-05-10', city: 'רעננה' }),
    reg({ id: 'b', first_name: 'שרה', last_name: 'לוי', gender: 'female', birth_date: '2002-01-15',
          city: 'ירושלים', religious_level: 'haredi', occupation: 'מורה' }),
    reg({ id: 'c', first_name: 'רחל', last_name: 'מזרחי', gender: 'female', birth_date: '1988-07-01',
          city: 'פתח תקווה', marital_status: 'divorced' }),
  ];
  const ids = (f: object) => filterRegistrations(list, { ...EMPTY_FILTERS, ...f }, today).map(r => r.id);

  it('returns everything when no filter is set', () => {
    expect(ids({})).toEqual(['a', 'b', 'c']);
  });
  it('filters by gender, level and status', () => {
    expect(ids({ gender: 'female' })).toEqual(['b', 'c']);
    expect(ids({ religious_level: 'haredi' })).toEqual(['b']);
    expect(ids({ marital_status: 'divorced' })).toEqual(['c']);
  });
  it('filters by inclusive age range', () => {
    expect(ids({ ageMin: 24, ageMax: 27 })).toEqual(['a', 'b']);
    expect(ids({ ageMin: 30 })).toEqual(['c']);
    expect(ids({ ageMax: 24 })).toEqual(['b']);
  });
  it('searches name, city and occupation, ignoring surrounding spaces', () => {
    expect(ids({ text: '  לוי ' })).toEqual(['b']);
    expect(ids({ text: 'ירושלים' })).toEqual(['b']);
    expect(ids({ text: 'מורה' })).toEqual(['b']);
    expect(ids({ text: 'שרה לוי' })).toEqual(['b']);
    expect(ids({ text: 'אין כזה' })).toEqual([]);
  });
  it('handles partial cards: no birth date means out of any age range, and they can be isolated', () => {
    const withPartial = [
      ...list,
      reg({ id: 'p', first_name: 'דניאל', last_name: 'מרום', is_complete: false, gender: null, birth_date: null,
            city: null, occupation: null, religious_level: null, marital_status: null }),
    ];
    const pick = (f: object) => filterRegistrations(withPartial, { ...EMPTY_FILTERS, ...f }, today).map(r => r.id);
    expect(pick({})).toEqual(['a', 'b', 'c', 'p']);
    expect(pick({ completeness: 'partial' })).toEqual(['p']);
    expect(pick({ completeness: 'complete' })).toEqual(['a', 'b', 'c']);
    expect(pick({ ageMin: 18 })).toEqual(['a', 'b', 'c']);
    expect(pick({ text: 'מרום' })).toEqual(['p']);
  });
  it('combines filters', () => {
    expect(ids({ gender: 'female', ageMin: 30 })).toEqual(['c']);
  });
});

describe('csv', () => {
  it('quotes cells that contain commas, quotes or line breaks', () => {
    expect(csvCell('פשוט')).toBe('פשוט');
    expect(csvCell('א, ב')).toBe('"א, ב"');
    expect(csvCell('חרד"ל')).toBe('"חרד""ל"');
    expect(csvCell('שורה\nשנייה')).toBe('"שורה\nשנייה"');
    expect(csvCell(null)).toBe('');
  });
  it('neutralizes spreadsheet formulas typed into a form field', () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe('"\'=HYPERLINK(""http://x"")"');
    expect(csvCell('+972501234567')).toBe("'+972501234567");
    expect(csvCell('@cmd')).toBe("'@cmd");
    expect(csvCell('-5')).toBe("'-5");
  });
  it('starts with a BOM and a header row and has one line per registration', () => {
    const csv = toCsv([reg({}), reg({ id: 'x', first_name: 'דוד' })], today);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[0].startsWith('תאריך הרשמה,שם פרטי,שם משפחה,מין,גיל')).toBe(true);
    expect(lines[1]).toContain('אברהם,כהן,גבר,27');
    expect(lines[2]).toContain('דוד');
    expect(lines[1]).toContain('050-1234567');
    expect(lines[0].endsWith('כרטיס שלם,הערה פנימית')).toBe(true);
  });
  it('exports a partial card with empty cells instead of crashing', () => {
    const csv = toCsv([reg({ is_complete: false, gender: null, birth_date: null, city: null, marital_status: null,
      religious_level: null, occupation: null, about: null, looking_for: null, staff_note: 'מהפתק' })], today);
    const row = csv.slice(1).split('\r\n')[1];
    expect(row).toContain('אברהם,כהן,,,,,');
    expect(row.endsWith('לא,מהפתק')).toBe(true);
  });
});
