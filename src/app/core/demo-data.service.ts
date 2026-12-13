import { Injectable } from '@angular/core';
import { DataService, UserFacingError } from './data.service';
import { hashToken } from './card-link';
import { NewRegistration, OwnCard, Registration, Shadchan, StaffCard } from './models';

const wait = (ms = 250) => new Promise(resolve => setTimeout(resolve, ms));

function sample(n: number, over: Partial<Registration>): Registration {
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    created_at: new Date(Date.UTC(2026, 10, 28 - n, 9, 30)).toISOString(),
    filled_by: 'self', filler_name: null, filler_phone: null, candidate_knows: false,
    first_name: '', last_name: '', gender: 'male', birth_date: '2000-01-01', city: '',
    marital_status: 'single', children_count: 0, religious_level: 'torani', eda: null,
    height_cm: null, occupation: '', education: null,
    about: 'אדם שמח וחם, אוהב ללמוד ולארח. קובע עיתים לתורה, עובד בתחום שאני אוהב ומחובר מאוד למשפחה.',
    looking_for: 'מישהו/י עם יראת שמיים, לב טוב ושמחת חיים, שרוצה לבנות בית של תורה וחסד.',
    pref_age_min: null, pref_age_max: null, phone: '0500000000', email: null, photo_path: null,
    ref1_name: 'הרב ישראל לדוגמה', ref1_phone: '0520000001', ref1_relation: 'ר"מ בישיבה',
    ref2_name: 'משפחת דוגמה', ref2_phone: '0520000002', ref2_relation: 'שכנים',
    consent: true, consent_version: 'demo', is_complete: true, created_by: null, staff_note: null, ...over,
  };
}

/** נתוני הדגמה בדויים. כל שינוי נשמר בזיכרון בלבד ונעלם ברענון. */
@Injectable()
export class DemoDataService extends DataService {
  private signedIn = false;
  private readonly photos = new Map<string, string>();
  /** מזהה כרטיס -> גיבוב הסוד של הקישור האישי */
  private readonly tokens = new Map<string, string>();
  private rows: Registration[] = [
    sample(1, { first_name: 'אלחנן', last_name: 'דוגמה', gender: 'male', birth_date: '2000-03-14',
      city: 'רעננה', religious_level: 'torani', eda: 'mixed', height_cm: 178,
      occupation: 'מהנדס תוכנה', education: 'ישיבת הסדר, תואר במדעי המחשב', pref_age_min: 22, pref_age_max: 26 }),
    sample(2, { first_name: 'תהילה', last_name: 'לדוגמה', gender: 'female', birth_date: '2002-07-02',
      city: 'פתח תקווה', religious_level: 'torani', eda: 'sephardi', height_cm: 163,
      occupation: 'מורה לחינוך מיוחד', education: 'מדרשה, תואר בחינוך', filled_by: 'parent',
      filler_name: 'רבקה לדוגמה', filler_phone: '0530000003', candidate_knows: true }),
    sample(3, { first_name: 'נתנאל', last_name: 'בדיוני', gender: 'male', birth_date: '1996-11-20',
      city: 'ירושלים', religious_level: 'hardal', occupation: 'אברך, לומד לדיינות', education: 'ישיבה גבוהה' }),
    sample(4, { first_name: 'אפרת', last_name: 'בדיונית', gender: 'female', birth_date: '1999-01-09',
      city: 'גבעת שמואל', religious_level: 'dati_leumi', eda: 'ashkenazi', occupation: 'אחות בבית חולים',
      education: 'שירות לאומי, תואר בסיעוד' }),
    sample(5, { first_name: 'מאיר', last_name: 'פלוני', gender: 'male', birth_date: '1987-05-30',
      city: 'בני ברק', religious_level: 'haredi', marital_status: 'divorced', children_count: 2,
      occupation: 'רואה חשבון' }),
    sample(6, { first_name: 'חנה', last_name: 'פלונית', gender: 'female', birth_date: '1991-09-12',
      city: 'מודיעין', religious_level: 'dati_leumi', marital_status: 'widowed', children_count: 1,
      occupation: 'עובדת סוציאלית' }),
    sample(7, { first_name: 'יהונתן', last_name: 'אלמוני', gender: 'male', birth_date: '2003-12-01',
      city: 'כפר סבא', religious_level: 'masorti', occupation: 'סטודנט להנדסת חשמל' }),
    sample(9, { first_name: 'ישראל', last_name: 'חלקי', is_complete: false, created_by: 'demo@example.org',
      gender: 'male', birth_date: null, city: 'ראש העין', marital_status: null, religious_level: null,
      occupation: null, about: null, looking_for: null, consent: null, consent_version: null,
      filled_by: 'parent', filler_name: null, filler_phone: null, ref1_name: null, ref1_phone: null,
      ref1_relation: null, ref2_name: null, ref2_phone: null, ref2_relation: null,
      staff_note: 'הפרטים הגיעו בפתק מהאמא. מחכים להשלמה.' }),
    sample(8, { first_name: 'שירה', last_name: 'אלמונית', gender: 'female', birth_date: '2001-04-25',
      city: 'רעננה', religious_level: 'torani', eda: 'yemenite', occupation: 'מעצבת גרפית',
      education: 'מדרשה, לימודי עיצוב' }),
  ];

  async submit(registration: NewRegistration, photo: Blob | null, editTokenHash: string): Promise<void> {
    await wait(500);
    this.tokens.set(registration.id, editTokenHash);
    if (photo && registration.photo_path) {
      this.photos.set(registration.photo_path, URL.createObjectURL(photo));
    }
    this.rows = [
      { ...registration, created_at: new Date().toISOString(), is_complete: true, created_by: null, staff_note: null },
      ...this.rows,
    ];
  }

  private async owns(id: string, token: string): Promise<boolean> {
    return this.tokens.get(id) === (await hashToken(token));
  }

  async myCard(id: string, token: string): Promise<OwnCard | null> {
    await wait();
    const row = this.rows.find(r => r.id === id);
    if (!row || !(await this.owns(id, token))) return null;
    const { staff_note: _n, created_by: _c, ...own } = row;
    return own;
  }

  async updateMyCard(token: string, card: NewRegistration, photo: Blob | null): Promise<void> {
    await wait(400);
    if (!(await this.owns(card.id, token))) throw new UserFacingError('הקישור האישי כבר אינו תקף. פנו לצוות השידוכים לקבלת קישור חדש.');
    if (photo && card.photo_path) this.photos.set(card.photo_path, URL.createObjectURL(photo));
    this.rows = this.rows.map(r => (r.id === card.id ? { ...r, ...card, is_complete: true } : r));
  }

  async deleteMyCard(id: string, token: string): Promise<void> {
    await wait(400);
    if (!(await this.owns(id, token))) throw new UserFacingError('הקישור האישי כבר אינו תקף. ייתכן שהכרטיס כבר נמחק.');
    this.rows = this.rows.filter(r => r.id !== id);
    this.tokens.delete(id);
  }

  async setEditToken(id: string, editTokenHash: string): Promise<void> {
    await wait();
    this.tokens.set(id, editTokenHash);
  }

  async purgeDeletedPhotos(): Promise<void> {}

  async signIn(email: string, password: string): Promise<void> {
    await wait();
    if (!email.trim() || password.length < 4) throw new UserFacingError('האימייל או הסיסמה שגויים.');
    this.signedIn = true;
  }

  async signOut(): Promise<void> {
    this.signedIn = false;
  }

  async currentShadchan(): Promise<Shadchan | null> {
    return this.signedIn ? { email: 'demo@example.org', full_name: 'שדכן לדוגמה' } : null;
  }

  async list(): Promise<Registration[]> {
    await wait();
    return [...this.rows];
  }

  async get(id: string): Promise<Registration | null> {
    await wait();
    return this.rows.find(r => r.id === id) ?? null;
  }

  async photoUrl(registration: Registration): Promise<string | null> {
    return registration.photo_path ? this.photos.get(registration.photo_path) ?? null : null;
  }

  async remove(registration: Registration): Promise<void> {
    await wait();
    this.rows = this.rows.filter(r => r.id !== registration.id);
  }

  async saveStaffCard(card: StaffCard, photo: Blob | null, existing: Registration | null): Promise<void> {
    await wait(400);
    if (existing?.photo_path && (photo || !card.photo_path)) this.photos.delete(existing.photo_path);
    if (photo && card.photo_path) this.photos.set(card.photo_path, URL.createObjectURL(photo));
    if (existing) {
      this.rows = this.rows.map(r => (r.id === card.id ? { ...r, ...card } : r));
    } else {
      this.rows = [{ ...card, created_at: new Date().toISOString(), created_by: 'demo@example.org' }, ...this.rows];
    }
  }
}
