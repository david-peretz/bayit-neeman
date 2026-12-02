import { describe, expect, it } from 'vitest';
import { StaffCardFormValue, buildStaffCard, missingForComplete } from './staff-card';

const ID = '11111111-2222-4333-8444-555555555555';

const minimal: StaffCardFormValue = {
  first_name: ' דניאל ', last_name: 'מרום', phone: '052-738 2412',
  gender: '', birth_day: '', birth_month: '', birth_year: '', city: '', marital_status: '',
  children_count: null, religious_level: '', eda: '', height_cm: null, occupation: '', education: '',
  about: '', looking_for: '', pref_age_min: null, pref_age_max: null, email: '',
  filled_by: 'parent', filler_name: '', filler_phone: '',
  ref1_name: '', ref1_phone: '', ref1_relation: '', ref2_name: '', ref2_phone: '', ref2_relation: '',
  staff_note: '', consent: false,
};

const full: StaffCardFormValue = {
  ...minimal,
  gender: 'male', birth_day: '3', birth_month: '9', birth_year: '1998', city: 'ראש העין',
  marital_status: 'single', religious_level: 'torani', occupation: 'חשמלאי',
  about: 'א'.repeat(25), looking_for: 'ב'.repeat(25), consent: true,
};

describe('buildStaffCard', () => {
  it('accepts a card with only a name and a phone and marks it partial', () => {
    const card = buildStaffCard(minimal, ID, null, 'v1');
    expect(card.first_name).toBe('דניאל');
    expect(card.phone).toBe('0527382412');
    expect(card.is_complete).toBe(false);
    expect(card.gender).toBeNull();
    expect(card.birth_date).toBeNull();
    expect(card.city).toBeNull();
    expect(card.about).toBeNull();
    expect(card.consent).toBeNull();
    expect(card.consent_version).toBeNull();
    expect(card.filler_phone).toBeNull();
    expect(card.children_count).toBe(0);
  });

  it('marks the card complete only when nothing is missing', () => {
    expect(buildStaffCard(full, ID, null, 'v1').is_complete).toBe(true);
    expect(buildStaffCard({ ...full, consent: false }, ID, null, 'v1').is_complete).toBe(false);
    expect(buildStaffCard({ ...full, about: '   ' }, ID, null, 'v1').is_complete).toBe(false);
    expect(buildStaffCard({ ...full, birth_day: '', birth_month: '', birth_year: '' }, ID, null, 'v1').is_complete).toBe(false);
  });

  it('records consent with its version, and that the candidate knows when someone else gave the details', () => {
    const card = buildStaffCard({ ...full, filler_name: 'מרים מרום' }, ID, null, 'v1');
    expect(card.consent).toBe(true);
    expect(card.consent_version).toBe('v1');
    expect(card.candidate_knows).toBe(true);
    expect(card.filler_name).toBe('מרים מרום');
    expect(buildStaffCard({ ...full, filled_by: 'self' }, ID, null, 'v1').candidate_knows).toBe(false);
  });

  it('keeps the photo path it is given and the internal note', () => {
    const card = buildStaffCard({ ...minimal, staff_note: ' מהפתק של האמא ' }, ID, `${ID}.jpg`, 'v1');
    expect(card.photo_path).toBe(`${ID}.jpg`);
    expect(card.staff_note).toBe('מהפתק של האמא');
  });

  it('refuses a half-chosen or impossible birth date', () => {
    expect(() => buildStaffCard({ ...minimal, birth_day: '31', birth_month: '2', birth_year: '2000' }, ID, null, 'v1')).toThrow();
    expect(() => buildStaffCard({ ...minimal, birth_year: '2000' }, ID, null, 'v1')).toThrow();
  });
});

describe('missingForComplete', () => {
  it('lists every missing item for a minimal card and nothing for a full one', () => {
    const { is_complete: _a, ...partial } = buildStaffCard(minimal, ID, null, 'v1');
    expect(missingForComplete(partial)).toEqual([
      'מין', 'תאריך לידה', 'עיר מגורים', 'מצב משפחתי', 'רמה דתית', 'עיסוק',
      'כמה מילים על המועמד/ת', 'מה מחפשים בבן/בת הזוג', 'אישור שהמועמד/ת מסכים/ה להיכלל במאגר',
    ]);
    const { is_complete: _b, ...complete } = buildStaffCard(full, ID, null, 'v1');
    expect(missingForComplete(complete)).toEqual([]);
  });
});
