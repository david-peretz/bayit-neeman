import { describe, expect, it } from 'vitest';
import { RegistrationFormValue, buildRegistration } from './build-registration';

const ID = '11111111-2222-4333-8444-555555555555';

function value(over: Partial<RegistrationFormValue> = {}): RegistrationFormValue {
  return {
    filled_by: 'self', filler_name: '', filler_phone: '', candidate_knows: false,
    first_name: '  דוד ', last_name: 'בן   חיים', gender: 'male',
    birth_day: '7', birth_month: '5', birth_year: '1999',
    city: ' רעננה', marital_status: 'single', children_count: 3,
    religious_level: 'torani', eda: '', height_cm: 177.6,
    occupation: 'מתכנת', education: '   ', about: '  ' + 'א'.repeat(30) + '  ',
    looking_for: 'ב'.repeat(30), pref_age_min: null, pref_age_max: 27,
    phone: '+972 50-123-4567', email: ' David@Example.ORG ',
    ref1_name: 'ראובן', ref1_phone: '052 111 1111', ref1_relation: 'חבר',
    ref2_name: 'שמעון', ref2_phone: '09-7654321', ref2_relation: 'רב',
    ...over,
  };
}

describe('buildRegistration', () => {
  it('trims text, collapses spaces and normalizes phones and email', () => {
    const r = buildRegistration(value(), ID, false, 'v1');
    expect(r.first_name).toBe('דוד');
    expect(r.last_name).toBe('בן חיים');
    expect(r.city).toBe('רעננה');
    expect(r.about).toBe('א'.repeat(30));
    expect(r.phone).toBe('0501234567');
    expect(r.ref1_phone).toBe('0521111111');
    expect(r.ref2_phone).toBe('097654321');
    expect(r.email).toBe('david@example.org');
    expect(r.birth_date).toBe('1999-05-07');
    expect(r.consent).toBe(true);
    expect(r.consent_version).toBe('v1');
  });

  it('stores empty optional fields as null and rounds numbers', () => {
    const r = buildRegistration(value({ email: '' }), ID, false, 'v1');
    expect(r.education).toBeNull();
    expect(r.eda).toBeNull();
    expect(r.email).toBeNull();
    expect(r.pref_age_min).toBeNull();
    expect(r.pref_age_max).toBe(27);
    expect(r.height_cm).toBe(178);
  });

  it('drops filler details when the candidate filled the form', () => {
    const r = buildRegistration(
      value({ filler_name: 'אמא', filler_phone: '0500000000', candidate_knows: true }), ID, false, 'v1');
    expect(r.filler_name).toBeNull();
    expect(r.filler_phone).toBeNull();
    expect(r.candidate_knows).toBe(false);
  });

  it('keeps filler details when a parent filled the form', () => {
    const r = buildRegistration(
      value({ filled_by: 'parent', filler_name: ' רבקה ', filler_phone: '050-0000000', candidate_knows: true }),
      ID, false, 'v1');
    expect(r.filler_name).toBe('רבקה');
    expect(r.filler_phone).toBe('0500000000');
    expect(r.candidate_knows).toBe(true);
  });

  it('zeroes children for singles and keeps them otherwise', () => {
    expect(buildRegistration(value(), ID, false, 'v1').children_count).toBe(0);
    expect(buildRegistration(value({ marital_status: 'divorced' }), ID, false, 'v1').children_count).toBe(3);
    expect(buildRegistration(value({ marital_status: 'widowed', children_count: null }), ID, false, 'v1').children_count).toBe(0);
  });

  it('stores a referee only when name, phone and relation were all given', () => {
    const none = buildRegistration(
      value({ ref1_name: '', ref1_phone: '', ref1_relation: '', ref2_name: ' ', ref2_phone: '', ref2_relation: '' }),
      ID, false, 'v1');
    expect([none.ref1_name, none.ref1_phone, none.ref1_relation]).toEqual([null, null, null]);
    expect([none.ref2_name, none.ref2_phone, none.ref2_relation]).toEqual([null, null, null]);

    const partial = buildRegistration(value({ ref2_phone: '' }), ID, false, 'v1');
    expect(partial.ref1_name).toBe('ראובן');
    expect([partial.ref2_name, partial.ref2_phone, partial.ref2_relation]).toEqual([null, null, null]);
  });

  it('derives the photo path from the id only when a photo was attached', () => {
    expect(buildRegistration(value(), ID, true, 'v1').photo_path).toBe(`${ID}.jpg`);
    expect(buildRegistration(value(), ID, false, 'v1').photo_path).toBeNull();
  });

  it('refuses a form with an impossible birth date', () => {
    expect(() => buildRegistration(value({ birth_day: '31', birth_month: '2' }), ID, false, 'v1')).toThrow();
  });
});
