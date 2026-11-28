import { NewRegistration, Registration, Shadchan } from './models';

/** כל הגישה לנתונים עוברת דרך הממשק הזה. יש מימוש אמיתי (Supabase) ומימוש הדגמה. */
export abstract class DataService {
  /** שולח כרטיס חדש. photo הוא JPEG מוקטן, או null אם לא צורפה תמונה. */
  abstract submit(registration: NewRegistration, photo: Blob | null): Promise<void>;

  abstract signIn(email: string, password: string): Promise<void>;
  abstract signOut(): Promise<void>;
  /** השדכן המחובר, או null אם אין התחברות או שהחשבון אינו מורשה. */
  abstract currentShadchan(): Promise<Shadchan | null>;

  abstract list(): Promise<Registration[]>;
  abstract get(id: string): Promise<Registration | null>;
  /** כתובת זמנית לצפייה בתמונה, או null אם אין. */
  abstract photoUrl(registration: Registration): Promise<string | null>;
  abstract remove(registration: Registration): Promise<void>;
}

/** שגיאה עם הודעה בעברית שמותר להציג למשתמש. */
export class UserFacingError extends Error {}
