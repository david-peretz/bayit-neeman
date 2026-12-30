import { describe, expect, it } from 'vitest';
import { agesFit, answerLabel, proposalCandidates, buildProposalLink, isActive, proposalState, whatsappLink } from './proposals';

const p = (status: 'open' | 'met' | 'closed', man: 'yes' | 'no' | null, woman: 'yes' | 'no' | null) =>
  ({ status, man_answer: man, woman_answer: woman });

describe('proposalState', () => {
  it('follows the answers while the proposal is open', () => {
    expect(proposalState(p('open', null, null))).toBe('waiting');
    expect(proposalState(p('open', 'yes', null))).toBe('one_yes');
    expect(proposalState(p('open', null, 'yes'))).toBe('one_yes');
    expect(proposalState(p('open', 'yes', 'yes'))).toBe('mutual');
  });
  it('treats a single no as declined, whatever the other side said', () => {
    expect(proposalState(p('open', 'no', null))).toBe('declined');
    expect(proposalState(p('open', 'yes', 'no'))).toBe('declined');
  });
  it('lets the shadchan status win over the answers', () => {
    expect(proposalState(p('met', 'yes', 'yes'))).toBe('met');
    expect(proposalState(p('closed', 'yes', 'yes'))).toBe('closed');
    expect(proposalState(p('closed', null, null))).toBe('closed');
  });
  it('knows which states still need attention', () => {
    expect(['waiting', 'one_yes', 'mutual', 'met'].every(s => isActive(s as never))).toBe(true);
    expect(isActive('declined')).toBe(false);
    expect(isActive('closed')).toBe(false);
  });
});

describe('answerLabel', () => {
  it('matches the gender', () => {
    expect(answerLabel('yes', 'male')).toBe('מעוניין');
    expect(answerLabel('yes', 'female')).toBe('מעוניינת');
    expect(answerLabel(null, 'male')).toBe('עדיין לא ענה');
    expect(answerLabel(null, 'female')).toBe('עדיין לא ענתה');
    expect(answerLabel('no', 'female')).toBe('לא מתאים');
  });
});

describe('links', () => {
  it('builds the exposure link with the secret after the #', () => {
    expect(buildProposalLink('https://x.org', 'ID', 'TOKEN')).toBe('https://x.org/proposal#ID.TOKEN');
  });
  it('builds a WhatsApp link for Israeli mobile numbers only', () => {
    expect(whatsappLink('050-1234567', 'שלום')).toBe('https://wa.me/972501234567?text=' + encodeURIComponent('שלום'));
    expect(whatsappLink('0501234567', 'a b')).toBe('https://wa.me/972501234567?text=a%20b');
    expect(whatsappLink('09-7654321', 'x')).toBeNull();
    expect(whatsappLink('', 'x')).toBeNull();
  });
});

describe('agesFit', () => {
  const today = new Date(2026, 11, 28);
  const person = (birth: string | null, min: number | null, max: number | null) =>
    ({ birth_date: birth, pref_age_min: min, pref_age_max: max });

  it("requires each age to be inside the other side's requested range", () => {
    const man = person('1998-01-01', 22, 27);   // בן 28
    const woman = person('2001-01-01', 26, 30); // בת 25
    expect(agesFit(man, woman, today)).toBe(true);
    expect(agesFit(man, person('2001-01-01', 30, 35), today)).toBe(false); // הוא צעיר מדי בשבילה
    expect(agesFit(person('1998-01-01', 26, 30), woman, today)).toBe(false); // היא צעירה מדי בשבילו
  });
  it('treats a missing range or a missing birth date as no restriction', () => {
    expect(agesFit(person('1998-01-01', null, null), person('2001-01-01', null, null), today)).toBe(true);
    expect(agesFit(person('1998-01-01', null, 26), person('2001-01-01', 27, null), today)).toBe(true);
    expect(agesFit(person(null, 20, 22), person('1980-01-01', 20, 22), today)).toBe(false);
    expect(agesFit(person(null, null, null), person('1980-01-01', 20, 22), today)).toBe(true);
  });
});

describe('proposalCandidates', () => {
  const c = (id: string, gender: 'male' | 'female' | null, is_complete = true) => ({ id, gender, is_complete });

  it('offers cards of the other gender, partial cards included', () => {
    const woman = c('w', 'female');
    const cards = [woman, c('m1', 'male'), c('m2', 'male', false), c('w2', 'female'), c('x', null, false)];
    expect(proposalCandidates(woman, cards).map(x => x.id)).toEqual(['m1', 'm2']);
  });
  it('lets a partial card with a known gender be proposed', () => {
    const man = c('m', 'male', false);
    expect(proposalCandidates(man, [man, c('w', 'female')]).map(x => x.id)).toEqual(['w']);
  });
  it('offers nothing for a card without a gender', () => {
    expect(proposalCandidates(c('x', null, false), [c('w', 'female'), c('m', 'male')])).toEqual([]);
  });
});
