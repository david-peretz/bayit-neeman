import { ageOn } from './logic';
import { Eda, Gender, MaritalStatus, Registration, ReligiousLevel } from './models';

export type Answer = 'yes' | 'no';
export type ProposalStatus = 'open' | 'met' | 'closed';
export type Side = 'man' | 'woman';

/** הצעת שידוך כפי שהיא שמורה במאגר (לעיני שדכנים בלבד). */
export interface Proposal {
  id: string;
  created_at: string;
  updated_at: string;
  created_by: string;
  man_id: string;
  woman_id: string;
  status: ProposalStatus;
  man_answer: Answer | null;
  man_answered_at: string | null;
  woman_answer: Answer | null;
  woman_answered_at: string | null;
  /** גיבוב הסוד של קישור החשיפה; null = לא נוצר קישור לצד הזה. */
  man_token_hash: string | null;
  woman_token_hash: string | null;
  note: string | null;
}

/** שינויים ששדכן יכול לעשות בהצעה. */
export type ProposalPatch = Partial<Pick<Proposal, 'status' | 'man_answer' | 'woman_answer' | 'note'>>;

/** מצב ההצעה כפי שמציגים אותו לשדכן, נגזר מהסטטוס ומהתשובות. */
export type ProposalState = 'closed' | 'met' | 'declined' | 'mutual' | 'one_yes' | 'waiting';

export function proposalState(p: Pick<Proposal, 'status' | 'man_answer' | 'woman_answer'>): ProposalState {
  if (p.status === 'closed') return 'closed';
  if (p.status === 'met') return 'met';
  if (p.man_answer === 'no' || p.woman_answer === 'no') return 'declined';
  if (p.man_answer === 'yes' && p.woman_answer === 'yes') return 'mutual';
  if (p.man_answer === 'yes' || p.woman_answer === 'yes') return 'one_yes';
  return 'waiting';
}

export const PROPOSAL_STATE_LABELS: Record<ProposalState, string> = {
  waiting: 'ממתינה לתשובות',
  one_yes: 'צד אחד הסכים',
  mutual: 'שני הצדדים הסכימו',
  declined: 'לא התאים לאחד הצדדים',
  met: 'נפגשו',
  closed: 'נסגרה',
};

/** הצעה שעדיין דורשת טיפול של השדכן. */
export function isActive(state: ProposalState): boolean {
  return state === 'waiting' || state === 'one_yes' || state === 'mutual' || state === 'met';
}

export function answerLabel(answer: Answer | null, gender: Gender): string {
  if (answer === 'yes') return gender === 'female' ? 'מעוניינת' : 'מעוניין';
  if (answer === 'no') return 'לא מתאים';
  return gender === 'female' ? 'עדיין לא ענתה' : 'עדיין לא ענה';
}

/** הצד השני כפי שהוא מוצג בקישור החשיפה: בלי שם משפחה, טלפון ותמונה (הם נחשפים רק בהסכמה הדדית). */
export interface ExposedCard {
  first_name: string;
  gender: Gender;
  // בכרטיס חלקי חלק מהפרטים עדיין חסרים, ולכן השדות האלה יכולים להיות null.
  age: number | null;
  city: string | null;
  marital_status: MaritalStatus | null;
  children_count: number;
  religious_level: ReligiousLevel | null;
  eda: Eda | null;
  height_cm: number | null;
  occupation: string | null;
  education: string | null;
  about: string | null;
  looking_for: string | null;
}

/** מה שצד בהצעה רואה דרך קישור החשיפה שלו. */
export interface ProposalView {
  side: Side;
  /** open = מחכים לתשובות; mutual = שניהם הסכימו; inactive = ההצעה אינה פעילה. */
  state: 'open' | 'mutual' | 'inactive';
  my_answer: Answer | null;
  other: ExposedCard | null;
  /** נחשף רק כששני הצדדים הסכימו. */
  contact: { last_name: string; phone: string } | null;
}

export function buildProposalLink(origin: string, id: string, token: string): string {
  return `${origin}/proposal#${id}.${token}`;
}

/** קישור לשליחת הודעה בוואטסאפ למספר ישראלי. null אם המספר אינו נייד תקין. */
export function whatsappLink(phone: string, text: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (!/^05\d{8}$/.test(digits)) return null;
  return `https://wa.me/972${digits.slice(1)}?text=${encodeURIComponent(text)}`;
}

type AgePrefs = Pick<Registration, 'birth_date' | 'pref_age_min' | 'pref_age_max'>;

function withinPrefs(age: number | null, prefs: AgePrefs): boolean {
  if (age === null) return true; // בלי גיל ידוע אי אפשר לפסול
  if (prefs.pref_age_min != null && age < prefs.pref_age_min) return false;
  if (prefs.pref_age_max != null && age > prefs.pref_age_max) return false;
  return true;
}

/** האם הגיל של כל צד נמצא בטווח הגילים שהצד השני ביקש. טווח שלא צוין אינו פוסל. */
export function agesFit(a: AgePrefs, b: AgePrefs, today: Date = new Date()): boolean {
  const ageA = a.birth_date ? ageOn(a.birth_date, today) : null;
  const ageB = b.birth_date ? ageOn(b.birth_date, today) : null;
  return withinPrefs(ageB, a) && withinPrefs(ageA, b);
}

/**
 * הכרטיסים שאפשר להציע לכרטיס נתון: כל כרטיס מהמין השני, גם חלקי.
 * כרטיס בלי מין ידוע אינו יכול להשתתף בהצעה.
 */
export function proposalCandidates<T extends Pick<Registration, 'id' | 'gender'>>(card: T, cards: T[]): T[] {
  if (!card.gender) return [];
  return cards.filter(c => c.id !== card.id && !!c.gender && c.gender !== card.gender);
}
