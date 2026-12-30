import { NewRegistration, OwnCard, Registration, Shadchan, StaffCard } from './models';
import { Answer, Proposal, ProposalPatch, ProposalView, Side } from './proposals';

/** כל הגישה לנתונים עוברת דרך הממשק הזה. יש מימוש אמיתי (Supabase) ומימוש הדגמה. */
export abstract class DataService {
  /**
   * שולח כרטיס חדש. photo הוא JPEG מוקטן, או null אם לא צורפה תמונה.
   * editTokenHash הוא גיבוב הסוד של הקישור האישי (ראו card-link.ts).
   */
  abstract submit(registration: NewRegistration, photo: Blob | null, editTokenHash: string): Promise<void>;

  /** הכרטיס של בעל הקישור האישי, או null אם הקישור אינו תקף. */
  abstract myCard(id: string, token: string): Promise<OwnCard | null>;
  /** קישור זמני לתמונה השמורה של בעל הקישור האישי, או null אם אין תמונה או שהקישור אינו תקף. */
  abstract myCardPhotoUrl(id: string, token: string): Promise<string | null>;
  /** בעל הקישור מעדכן את הכרטיס שלו. photo (אם יש) מועלה לנתיב card.photo_path. */
  abstract updateMyCard(token: string, card: NewRegistration, photo: Blob | null): Promise<void>;
  abstract deleteMyCard(id: string, token: string): Promise<void>;

  abstract signIn(email: string, password: string): Promise<void>;
  abstract signOut(): Promise<void>;
  /** השדכן המחובר, או null אם אין התחברות או שהחשבון אינו מורשה. */
  abstract currentShadchan(): Promise<Shadchan | null>;

  abstract list(): Promise<Registration[]>;
  abstract get(id: string): Promise<Registration | null>;
  /** כתובת זמנית לצפייה בתמונה, או null אם אין. */
  abstract photoUrl(registration: Registration): Promise<string | null>;
  abstract remove(registration: Registration): Promise<void>;

  /**
   * שדכן מוסיף כרטיס (existing = null) או מעדכן כרטיס קיים. הכרטיס יכול להיות חלקי.
   * photo הוא JPEG חדש להעלאה, או null אם התמונה לא הוחלפה.
   * אם card.photo_path ריק ולכרטיס הקיים הייתה תמונה, היא נמחקת.
   */
  /** שדכן יוצר קישור אישי חדש לכרטיס. קישור קודם, אם היה, מפסיק לעבוד. */
  abstract setEditToken(id: string, editTokenHash: string): Promise<void>;

  /** מוחק מהאחסון תמונות של כרטיסים שנרשמים מחקו או החליפו. שקט: כישלון אינו מפריע למסך. */
  abstract purgeDeletedPhotos(): Promise<void>;

  abstract saveStaffCard(card: StaffCard, photo: Blob | null, existing: Registration | null): Promise<void>;

  // הצעות שידוך (שדכנים)
  abstract listProposals(): Promise<Proposal[]>;
  abstract getProposal(id: string): Promise<Proposal | null>;
  /** יוצר הצעה ומחזיר את המזהה שלה. זורק אם הזוג כבר הוצע. */
  abstract createProposal(manId: string, womanId: string): Promise<string>;
  abstract updateProposal(id: string, patch: ProposalPatch): Promise<void>;
  /** יוצר קישור חשיפה חדש לצד בהצעה. קישור קודם של אותו צד מפסיק לעבוד. */
  abstract setProposalToken(id: string, side: Side, tokenHash: string): Promise<void>;
  abstract deleteProposal(id: string): Promise<void>;

  // קישור החשיפה (הצדדים עצמם, בלי התחברות)
  /** מה שצד בהצעה רואה, או null אם הקישור אינו תקף. */
  abstract viewProposal(id: string, token: string): Promise<ProposalView | null>;
  /** קישור זמני לתמונה של הצד השני בהצעה. null כל עוד לא שני הצדדים הסכימו, או כשאין תמונה. */
  abstract proposalPhotoUrl(id: string, token: string): Promise<string | null>;
  abstract answerProposal(id: string, token: string, answer: Answer): Promise<ProposalView | null>;
}

/** שגיאה עם הודעה בעברית שמותר להציג למשתמש. */
export class UserFacingError extends Error {}
