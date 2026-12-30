import { Injectable } from '@angular/core';
import { DataService, UserFacingError } from './data.service';
import { hashToken } from './card-link';
import { ageOn } from './logic';
import { NewRegistration, OwnCard, Registration, Shadchan, StaffCard } from './models';
import { Answer, ExposedCard, Proposal, ProposalPatch, ProposalView, Side } from './proposals';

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
  private proposals: Proposal[] = [];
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

  async myCardPhotoUrl(id: string, token: string): Promise<string | null> {
    const card = await this.myCard(id, token);
    return card?.photo_path ? this.photos.get(card.photo_path) ?? null : null;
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
    this.proposals = this.proposals.filter(p => p.man_id !== registration.id && p.woman_id !== registration.id);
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

  async listProposals(): Promise<Proposal[]> {
    await wait();
    return [...this.proposals].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  async getProposal(id: string): Promise<Proposal | null> {
    await wait();
    return this.proposals.find(p => p.id === id) ?? null;
  }

  async createProposal(manId: string, womanId: string): Promise<string> {
    await wait(300);
    if (this.proposals.some(p => p.man_id === manId && p.woman_id === womanId)) {
      throw new UserFacingError('הזוג הזה כבר הוצע בעבר. ההצעה הקיימת מופיעה בכרטיס.');
    }
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    this.proposals.push({
      id, created_at: now, updated_at: now, created_by: 'demo@example.org', man_id: manId, woman_id: womanId,
      status: 'open', man_answer: null, man_answered_at: null, woman_answer: null, woman_answered_at: null,
      man_token_hash: null, woman_token_hash: null, note: null,
    });
    return id;
  }

  async updateProposal(id: string, patch: ProposalPatch): Promise<void> {
    await wait();
    const now = new Date().toISOString();
    this.proposals = this.proposals.map(p => {
      if (p.id !== id) return p;
      const next = { ...p, ...patch, updated_at: now };
      if ('man_answer' in patch) next.man_answered_at = patch.man_answer ? now : null;
      if ('woman_answer' in patch) next.woman_answered_at = patch.woman_answer ? now : null;
      return next;
    });
  }

  async setProposalToken(id: string, side: Side, tokenHash: string): Promise<void> {
    await wait();
    this.proposals = this.proposals.map(p => (p.id === id ? { ...p, [`${side}_token_hash`]: tokenHash } : p));
  }

  async deleteProposal(id: string): Promise<void> {
    await wait();
    this.proposals = this.proposals.filter(p => p.id !== id);
  }

  private async sideOf(p: Proposal, token: string): Promise<Side | null> {
    const hash = await hashToken(token);
    return p.man_token_hash === hash ? 'man' : p.woman_token_hash === hash ? 'woman' : null;
  }

  async viewProposal(id: string, token: string): Promise<ProposalView | null> {
    await wait();
    const p = this.proposals.find(x => x.id === id);
    const side = p ? await this.sideOf(p, token) : null;
    if (!p || !side) return null;
    const mine = side === 'man' ? p.man_answer : p.woman_answer;
    const theirs = side === 'man' ? p.woman_answer : p.man_answer;
    const o = this.rows.find(r => r.id === (side === 'man' ? p.woman_id : p.man_id));
    if (!o) return null;
    const state = p.status === 'closed' || mine === 'no' || theirs === 'no'
      ? 'inactive' : mine === 'yes' && theirs === 'yes' ? 'mutual' : 'open';
    const other: ExposedCard = {
      first_name: o.first_name, gender: o.gender!, age: o.birth_date ? ageOn(o.birth_date) : null, city: o.city,
      marital_status: o.marital_status, children_count: o.children_count, religious_level: o.religious_level,
      eda: o.eda, height_cm: o.height_cm, occupation: o.occupation, education: o.education,
      about: o.about, looking_for: o.looking_for,
    };
    return {
      side, state, my_answer: mine,
      other: state === 'inactive' ? null : other,
      contact: state === 'mutual' ? { last_name: o.last_name, phone: o.phone } : null,
    };
  }

  async proposalPhotoUrl(id: string, token: string): Promise<string | null> {
    const view = await this.viewProposal(id, token);
    const p = this.proposals.find(x => x.id === id);
    if (!p || view?.state !== 'mutual') return null;
    const o = this.rows.find(r => r.id === (view.side === 'man' ? p.woman_id : p.man_id));
    return o?.photo_path ? this.photos.get(o.photo_path) ?? null : null;
  }

  async answerProposal(id: string, token: string, answer: Answer): Promise<ProposalView | null> {
    await wait(300);
    const p = this.proposals.find(x => x.id === id);
    const side = p ? await this.sideOf(p, token) : null;
    if (!p || !side) return null;
    const mine = side === 'man' ? p.man_answer : p.woman_answer;
    const theirs = side === 'man' ? p.woman_answer : p.man_answer;
    if (p.status === 'open' && mine === null && theirs !== 'no') {
      await this.updateProposal(id, side === 'man' ? { man_answer: answer } : { woman_answer: answer });
    }
    return this.viewProposal(id, token);
  }
}
