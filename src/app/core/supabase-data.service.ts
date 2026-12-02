import { Injectable } from '@angular/core';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import { DataService, UserFacingError } from './data.service';
import { NewRegistration, Registration, Shadchan, StaffCard } from './models';

const PAGE = 1000;

@Injectable()
export class SupabaseDataService extends DataService {
  private readonly client: SupabaseClient = createClient(
    environment.supabaseUrl,
    environment.supabaseKey,
    { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } },
  );

  async submit(registration: NewRegistration, photo: Blob | null): Promise<void> {
    if (photo) {
      const { error } = await this.client.storage
        .from('photos')
        .upload(`${registration.id}.jpg`, photo, { contentType: 'image/jpeg', upsert: false });
      if (error) throw new UserFacingError('העלאת התמונה נכשלה. נסו שוב, או שלחו את הטופס בלי תמונה.');
    }
    // בלי select: לאורח אין הרשאת קריאה, רק הוספה.
    const { error } = await this.client.from('registrations').insert(registration);
    if (error) throw new UserFacingError('שליחת הטופס נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.');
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
}
