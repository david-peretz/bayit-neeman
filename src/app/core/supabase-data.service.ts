import { Injectable } from '@angular/core';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import { DataService, UserFacingError } from './data.service';
import { NewRegistration, OwnCard, Registration, Shadchan, StaffCard } from './models';
import { Answer, Proposal, ProposalPatch, ProposalView, Side } from './proposals';

const PAGE = 1000;

@Injectable()
export class SupabaseDataService extends DataService {
  private readonly client: SupabaseClient = createClient(
    environment.supabaseUrl,
    environment.supabaseKey,
    { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } },
  );

  async submit(registration: NewRegistration, photo: Blob | null, editTokenHash: string): Promise<void> {
    if (photo) {
      const { error } = await this.client.storage
        .from('photos')
        .upload(`${registration.id}.jpg`, photo, { contentType: 'image/jpeg', upsert: false });
      if (error) throw new UserFacingError('העלאת התמונה נכשלה. נסו שוב, או שלחו את הטופס בלי תמונה.');
    }
    // בלי select: לאורח אין הרשאת קריאה, רק הוספה.
    const { error } = await this.client
      .from('registrations')
      .insert({ ...registration, edit_token_hash: editTokenHash });
    if (error) throw new UserFacingError('שליחת הטופס נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.');
  }

  async myCard(id: string, token: string): Promise<OwnCard | null> {
    const { data, error } = await this.client.rpc('my_card_get', { p_id: id, p_token: token });
    if (error) throw new UserFacingError('טעינת הכרטיס נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.');
    return (data as OwnCard | null) ?? null;
  }

  async myCardPhotoUrl(id: string, token: string): Promise<string | null> {
    const { data, error } = await this.client.functions.invoke('my-card-photo', { body: { id, token } });
    return error ? null : (data as { url?: string | null } | null)?.url ?? null;
  }

  async updateMyCard(token: string, card: NewRegistration, photo: Blob | null): Promise<void> {
    if (photo && card.photo_path) {
      const { error } = await this.client.storage
        .from('photos')
        .upload(card.photo_path, photo, { contentType: 'image/jpeg', upsert: false });
      if (error) throw new UserFacingError('העלאת התמונה נכשלה, והשינויים לא נשמרו. נסו שוב.');
    }
    const { data, error } = await this.client.rpc('my_card_update', { p_id: card.id, p_token: token, p_card: card });
    if (error) throw new UserFacingError('שמירת השינויים נכשלה. בדקו את הפרטים ואת החיבור ונסו שוב.');
    if (data !== true) throw new UserFacingError('הקישור האישי כבר אינו תקף. פנו לצוות השידוכים לקבלת קישור חדש.');
  }

  async deleteMyCard(id: string, token: string): Promise<void> {
    const { data, error } = await this.client.rpc('my_card_delete', { p_id: id, p_token: token });
    if (error) throw new UserFacingError('מחיקת הכרטיס נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.');
    if (data !== true) throw new UserFacingError('הקישור האישי כבר אינו תקף. ייתכן שהכרטיס כבר נמחק.');
  }

  async setEditToken(id: string, editTokenHash: string): Promise<void> {
    const { error, count } = await this.client
      .from('registrations')
      .update({ edit_token_hash: editTokenHash }, { count: 'exact' })
      .eq('id', id);
    if (error || count === 0) throw new UserFacingError('יצירת הקישור נכשלה. נסו שוב.');
  }

  async purgeDeletedPhotos(): Promise<void> {
    try {
      const { data } = await this.client.from('photo_purge_queue').select('path').limit(100);
      const paths = (data ?? []).map(row => (row as { path: string }).path);
      if (!paths.length) return;
      const { error } = await this.client.storage.from('photos').remove(paths);
      if (!error) await this.client.from('photo_purge_queue').delete().in('path', paths);
    } catch {
      // ניסיון נוסף בכניסה הבאה
    }
  }

  async signIn(email: string, password: string): Promise<void> {
    const { error } = await this.client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      const wrongDetails = error.status === 400 || /invalid/i.test(error.message);
      throw new UserFacingError(
        wrongDetails ? 'האימייל או הסיסמה שגויים.' : 'ההתחברות נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.',
      );
    }
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut();
  }

  async currentShadchan(): Promise<Shadchan | null> {
    const { data: session } = await this.client.auth.getSession();
    if (!session.session) return null;
    const { data, error } = await this.client.from('shadchanim').select('email, full_name').maybeSingle();
    if (error || !data) return null;
    return data as Shadchan;
  }

  async list(): Promise<Registration[]> {
    const all: Registration[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.client
        .from('registrations')
        .select('*')
        .order('created_at', { ascending: false })
        .order('id')
        .range(from, from + PAGE - 1);
      if (error) throw new UserFacingError('טעינת הרשימה נכשלה. רעננו את הדף ונסו שוב.');
      all.push(...(data as Registration[]));
      if (!data || data.length < PAGE) return all;
    }
  }

  async get(id: string): Promise<Registration | null> {
    const { data, error } = await this.client.from('registrations').select('*').eq('id', id).maybeSingle();
    if (error) throw new UserFacingError('טעינת הכרטיס נכשלה. רעננו את הדף ונסו שוב.');
    return (data as Registration) ?? null;
  }

  async photoUrl(registration: Registration): Promise<string | null> {
    if (!registration.photo_path) return null;
    const { data, error } = await this.client.storage
      .from('photos')
      .createSignedUrl(registration.photo_path, 600);
    return error ? null : data.signedUrl;
  }

  async remove(registration: Registration): Promise<void> {
    if (registration.photo_path) {
      const { error } = await this.client.storage.from('photos').remove([registration.photo_path]);
      if (error) throw new UserFacingError('מחיקת התמונה נכשלה, ולכן הכרטיס לא נמחק. נסו שוב.');
    }
    const { error, count } = await this.client
      .from('registrations')
      .delete({ count: 'exact' })
      .eq('id', registration.id);
    if (error || count === 0) throw new UserFacingError('מחיקת הכרטיס נכשלה. נסו שוב.');
  }

  async saveStaffCard(card: StaffCard, photo: Blob | null, existing: Registration | null): Promise<void> {
    const photos = this.client.storage.from('photos');
    if (existing?.photo_path && (photo || !card.photo_path)) {
      const { error } = await photos.remove([existing.photo_path]);
      if (error) throw new UserFacingError('הסרת התמונה הקודמת נכשלה, והכרטיס לא נשמר. נסו שוב.');
    }
    if (photo && card.photo_path) {
      const { error } = await photos.upload(card.photo_path, photo, { contentType: 'image/jpeg', upsert: false });
      if (error) throw new UserFacingError('העלאת התמונה נכשלה, והכרטיס לא נשמר. נסו שוב, או שמרו בלי תמונה.');
    }

    if (existing) {
      const { id, ...changes } = card;
      const { error, count } = await this.client
        .from('registrations')
        .update(changes, { count: 'exact' })
        .eq('id', id);
      if (error || count === 0) throw new UserFacingError('שמירת הכרטיס נכשלה. בדקו את החיבור ונסו שוב.');
      return;
    }

    const { data: session } = await this.client.auth.getSession();
    const email = session.session?.user.email?.toLowerCase();
    if (!email) throw new UserFacingError('ההתחברות פגה. היכנסו מחדש ונסו שוב.');
    const { error } = await this.client.from('registrations').insert({ ...card, created_by: email });
    if (error) throw new UserFacingError('שמירת הכרטיס נכשלה. בדקו את החיבור ונסו שוב.');
  }

  async listProposals(): Promise<Proposal[]> {
    const { data, error } = await this.client
      .from('proposals')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(2000);
    if (error) throw new UserFacingError('טעינת ההצעות נכשלה. רעננו את הדף ונסו שוב.');
    return data as Proposal[];
  }

  async getProposal(id: string): Promise<Proposal | null> {
    const { data, error } = await this.client.from('proposals').select('*').eq('id', id).maybeSingle();
    if (error) throw new UserFacingError('טעינת ההצעה נכשלה. רעננו את הדף ונסו שוב.');
    return (data as Proposal) ?? null;
  }

  async createProposal(manId: string, womanId: string): Promise<string> {
    const { data: session } = await this.client.auth.getSession();
    const email = session.session?.user.email?.toLowerCase();
    if (!email) throw new UserFacingError('ההתחברות פגה. היכנסו מחדש ונסו שוב.');
    const id = crypto.randomUUID();
    const { error } = await this.client
      .from('proposals')
      .insert({ id, man_id: manId, woman_id: womanId, created_by: email });
    if (error) {
      throw new UserFacingError(
        error.code === '23505'
          ? 'הזוג הזה כבר הוצע בעבר. ההצעה הקיימת מופיעה בכרטיס.'
          : 'יצירת ההצעה נכשלה. ודאו ששני הכרטיסים שלמים ונסו שוב.',
      );
    }
    return id;
  }

  async updateProposal(id: string, patch: ProposalPatch): Promise<void> {
    const now = new Date().toISOString();
    const changes: Record<string, unknown> = { ...patch, updated_at: now };
    if ('man_answer' in patch) changes['man_answered_at'] = patch.man_answer ? now : null;
    if ('woman_answer' in patch) changes['woman_answered_at'] = patch.woman_answer ? now : null;
    const { error, count } = await this.client
      .from('proposals')
      .update(changes, { count: 'exact' })
      .eq('id', id);
    if (error || count === 0) throw new UserFacingError('שמירת השינוי נכשלה. נסו שוב.');
  }

  async setProposalToken(id: string, side: Side, tokenHash: string): Promise<void> {
    const { error, count } = await this.client
      .from('proposals')
      .update({ [`${side}_token_hash`]: tokenHash }, { count: 'exact' })
      .eq('id', id);
    if (error || count === 0) throw new UserFacingError('יצירת הקישור נכשלה. נסו שוב.');
  }

  async deleteProposal(id: string): Promise<void> {
    const { error, count } = await this.client.from('proposals').delete({ count: 'exact' }).eq('id', id);
    if (error || count === 0) throw new UserFacingError('מחיקת ההצעה נכשלה. נסו שוב.');
  }

  async viewProposal(id: string, token: string): Promise<ProposalView | null> {
    const { data, error } = await this.client.rpc('proposal_view', { p_id: id, p_token: token });
    if (error) throw new UserFacingError('טעינת ההצעה נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.');
    return (data as ProposalView | null) ?? null;
  }

  async proposalPhotoUrl(id: string, token: string): Promise<string | null> {
    const { data, error } = await this.client.functions.invoke('proposal-photo', { body: { id, token } });
    return error ? null : (data as { url?: string | null } | null)?.url ?? null;
  }

  async answerProposal(id: string, token: string, answer: Answer): Promise<ProposalView | null> {
    const { data, error } = await this.client.rpc('proposal_answer', { p_id: id, p_token: token, p_answer: answer });
    if (error) throw new UserFacingError('שמירת התשובה נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.');
    return (data as ProposalView | null) ?? null;
  }
}
