import { NewRegistration, OwnCard, Registration, Shadchan, StaffCard } from './models';

/** כל הגישה לנתונים עוברת דרך הממשק הזה. יש מימוש אמיתי (Supabase) ומימוש הדגמה. */
export abstract class DataService {
  /**
   * שולח כרטיס חדש. photo הוא JPEG מוקטן, או null אם לא צורפה תמונה.
   * editTokenHash הוא גיבוב הסוד של הקישור האישי (ראו card-link.ts).
   */
  abstract submit(registration: NewRegistration, photo: Blob | null, editTokenHash: string): Promise<void>;

  /** הכרטיס של בעל הקישור האישי, או null אם הקישור אינו תקף. */
  abstract myCard(id: string, token: string): Promise<OwnCard | null>;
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
}

/** שגיאה עם הודעה בעברית שמותר להציג למשתמש. */
export class UserFacingError extends Error {}
