import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { RegistrationFormValue, buildRegistration } from '../../core/build-registration';
import { buildCardLink, hashToken, newToken, parseCardLink, replacementPhotoPath } from '../../core/card-link';
import { DataService, UserFacingError } from '../../core/data.service';
import { resizeToJpeg } from '../../core/image';
import { EDA_LABELS, EDOT, MARITAL_STATUSES, RELIGIOUS_LEVELS, RELIGIOUS_LEVEL_LABELS, maritalLabel } from '../../core/labels';
import { birthDateFromParts, isAdult, isValidPhone } from '../../core/logic';
import { Eda, FilledBy, Gender, MaritalStatus, OwnCard, ReligiousLevel } from '../../core/models';
import { Field } from '../../shared/field';
import { Logo } from '../../shared/logo';

/** אורך אחרי הסרת רווחים בקצוות. ערך ריק עובר (חובה נבדקת בנפרד). */
function length(min: number, max: number): ValidatorFn {
  return (c: AbstractControl): ValidationErrors | null => {
    const n = String(c.value ?? '').trim().length;
    if (n === 0) return null;
    if (n < min) return { tooShort: min };
    if (n > max) return { tooLong: max };
    return null;
  };
}

const required: ValidatorFn = c =>
  String(c.value ?? '').trim().length ? null : { required: true };

const phone: ValidatorFn = c =>
  !String(c.value ?? '').trim() || isValidPhone(c.value) ? null : { phone: true };

const wholeNumber = (min: number, max: number): ValidatorFn => c => {
  if (c.value === null || c.value === '') return null;
  const n = Number(c.value);
  return Number.isInteger(n) && n >= min && n <= max ? null : { range: [min, max] };
};

const birthDate: ValidatorFn = group => {
  const { birth_day: d, birth_month: m, birth_year: y } = group.value;
  if (!d || !m || !y) return { birthIncomplete: true };
  const date = birthDateFromParts(Number(y), Number(m), Number(d));
  if (!date) return { birthInvalid: true };
  return isAdult(date) ? null : { underage: true };
};

const ageRange: ValidatorFn = group => {
  const { pref_age_min: lo, pref_age_max: hi } = group.value;
  return lo != null && hi != null && lo !== '' && hi !== '' && Number(lo) > Number(hi)
    ? { ageRange: true }
    : null;
};

/** ממליץ הוא רשות, אבל מי שהתחיל למלא אותו צריך להשלים שם, טלפון וקשר. */
const refereesComplete: ValidatorFn = group => {
  const errors: ValidationErrors = {};
  for (const n of [1, 2]) {
    const filled = ['name', 'phone', 'relation']
      .filter(part => String(group.value[`ref${n}_${part}`] ?? '').trim().length > 0).length;
    if (filled > 0 && filled < 3) errors[`ref${n}Partial`] = true;
  }
  return Object.keys(errors).length ? errors : null;
};

const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, Field, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
/**
 * טופס ההרשמה הציבורי. באותו רכיב גם "הכרטיס שלי" (נתיב /my-card): נרשם שמחזיק בקישור האישי
 * רואה את הטופס ממולא, יכול לעדכן אותו ויכול למחוק את הכרטיס.
 */
export class Register implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly data = inject(DataService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  protected readonly levels = RELIGIOUS_LEVELS;
  protected readonly levelLabels = RELIGIOUS_LEVEL_LABELS;
  protected readonly edot = EDOT;
  protected readonly edaLabels = EDA_LABELS;
  protected readonly statuses = MARITAL_STATUSES;
  protected readonly maritalLabel = maritalLabel;
  protected readonly days = Array.from({ length: 31 }, (_, i) => i + 1);
  protected readonly months = MONTHS.map((name, i) => ({ value: i + 1, name }));
  protected readonly years = (() => {
    const latest = new Date().getFullYear() - 18;
    return Array.from({ length: 73 }, (_, i) => latest - i);
  })();

  /** true במסך "הכרטיס שלי": עריכת כרטיס קיים דרך הקישור האישי. */
  protected readonly editing = this.route.snapshot.data['mode'] === 'edit';
  protected readonly loading = signal(this.editing);
  protected readonly linkInvalid = signal(false);
  protected readonly loadFailed = signal<string | null>(null);
  /** נתיב התמונה ששמורה כבר במאגר ועדיין לא הוסרה או הוחלפה. */
  protected readonly keptPhotoPath = signal<string | null>(null);
  /** קישור זמני להצגת התמונה השמורה לבעל הקישור האישי. */
  protected readonly keptPhotoUrl = signal<string | null>(null);
  protected readonly confirmingDelete = signal(false);
  protected readonly deleting = signal(false);
  private own: { card: OwnCard; token: string } | null = null;

  protected readonly submitted = signal(false);
  protected readonly sending = signal(false);
  protected readonly failure = signal<string | null>(null);
  protected readonly photoPreview = signal<string | null>(null);
  protected readonly photoError = signal<string | null>(null);
  protected readonly photoBusy = signal(false);
  private photo: Blob | null = null;

  protected readonly form = this.fb.group(
    {
      filled_by: this.fb.control<FilledBy>('self'),
      filler_name: ['', [length(2, 80)]],
      filler_phone: ['', [phone]],
      candidate_knows: [false],

      first_name: ['', [required, length(2, 40)]],
      last_name: ['', [required, length(2, 40)]],
      gender: this.fb.control<Gender | ''>('', [required]),
      birth_day: [''],
      birth_month: [''],
      birth_year: [''],
      city: ['', [required, length(2, 60)]],
      marital_status: this.fb.control<MaritalStatus>('single'),
      children_count: this.fb.control<number | null>(0, [wholeNumber(0, 20)]),
      religious_level: this.fb.control<ReligiousLevel | ''>('', [required]),
      eda: this.fb.control<Eda | ''>(''),
      height_cm: this.fb.control<number | null>(null, [wholeNumber(120, 220)]),

      occupation: ['', [required, length(2, 120)]],
      education: ['', [length(0, 160)]],
      about: ['', [required, length(20, 1500)]],
      looking_for: ['', [required, length(20, 1500)]],
      pref_age_min: this.fb.control<number | null>(null, [wholeNumber(18, 99)]),
      pref_age_max: this.fb.control<number | null>(null, [wholeNumber(18, 99)]),

      phone: ['', [required, phone]],
      email: ['', [Validators.email, Validators.maxLength(254)]],

      ref1_name: ['', [length(2, 80)]],
      ref1_phone: ['', [phone]],
      ref1_relation: ['', [length(2, 80)]],
      ref2_name: ['', [length(2, 80)]],
      ref2_phone: ['', [phone]],
      ref2_relation: ['', [length(2, 80)]],

      consent: [false, [Validators.requiredTrue]],
      website: [''], // מלכודת לבוטים: שדה מוסתר שאדם לא ממלא
    },
    { validators: [birthDate, ageRange, refereesComplete] },
  );

  // אותות, כדי שהתבנית תתעדכן גם בלי Zone
  private readonly filledBy = toSignal(this.form.controls.filled_by.valueChanges, { initialValue: 'self' as FilledBy });
  private readonly status = toSignal(this.form.controls.marital_status.valueChanges, { initialValue: 'single' as MaritalStatus });
  private readonly genderValue = toSignal(this.form.controls.gender.valueChanges, { initialValue: '' as Gender | '' });

  constructor() {
    const c = this.form.controls;
    c.filled_by.valueChanges.subscribe(by => {
      const other = by !== 'self';
      c.filler_name.setValidators(other ? [required, length(2, 80)] : [length(2, 80)]);
      c.filler_phone.setValidators(other ? [required, phone] : [phone]);
      c.candidate_knows.setValidators(other ? [Validators.requiredTrue] : []);
      for (const control of [c.filler_name, c.filler_phone, c.candidate_knows]) {
        control.updateValueAndValidity();
      }
    });
  }

  ngOnInit(): void {
    if (!this.editing) return;
    // הסוד נמצא אחרי ה-#. מאזינים לשינויים, כי הדבקת קישור אחר באותו דף אינה טוענת את הרכיב מחדש.
    this.route.fragment
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(fragment => void this.loadOwnCard(fragment));
  }

  private async loadOwnCard(fragment: string | null): Promise<void> {
    this.loading.set(true);
    this.linkInvalid.set(false);
    this.loadFailed.set(null);
    this.failure.set(null);
    this.submitted.set(false);
    this.confirmingDelete.set(false);
    this.own = null;
    this.keptPhotoUrl.set(null);
    this.removePhoto();
    const link = parseCardLink(fragment);
    if (!link) {
      this.linkInvalid.set(true);
      this.loading.set(false);
      return;
    }
    try {
      const card = await this.data.myCard(link.id, link.token);
      if (!card) {
        this.linkInvalid.set(true);
        return;
      }
      this.own = { card, token: link.token };
      this.keptPhotoPath.set(card.photo_path);
      if (card.photo_path) {
        // לא מעכב את טעינת הטופס; אם נכשל, מוצגת ההודעה "יש תמונה שמורה במאגר".
        void this.data.myCardPhotoUrl(link.id, link.token).then(
          url => { if (this.own?.card.id === card.id) this.keptPhotoUrl.set(url); },
          () => {},
        );
      }
      const [y, m, d] = card.birth_date ? card.birth_date.split('-').map(Number) : [0, 0, 0];
      this.form.patchValue({
        filled_by: card.filled_by, filler_name: card.filler_name ?? '', filler_phone: card.filler_phone ?? '',
        candidate_knows: card.candidate_knows,
        first_name: card.first_name, last_name: card.last_name, gender: card.gender ?? '',
        birth_day: d ? String(d) : '', birth_month: m ? String(m) : '', birth_year: y ? String(y) : '',
        city: card.city ?? '', marital_status: card.marital_status ?? 'single', children_count: card.children_count,
        religious_level: card.religious_level ?? '', eda: card.eda ?? '', height_cm: card.height_cm,
        occupation: card.occupation ?? '', education: card.education ?? '',
        about: card.about ?? '', looking_for: card.looking_for ?? '',
        pref_age_min: card.pref_age_min, pref_age_max: card.pref_age_max,
        phone: card.phone, email: card.email ?? '',
        ref1_name: card.ref1_name ?? '', ref1_phone: card.ref1_phone ?? '', ref1_relation: card.ref1_relation ?? '',
        ref2_name: card.ref2_name ?? '', ref2_phone: card.ref2_phone ?? '', ref2_relation: card.ref2_relation ?? '',
        consent: card.consent === true,
      });
    } catch (err) {
      this.loadFailed.set(err instanceof UserFacingError ? err.message : 'טעינת הכרטיס נכשלה. רעננו את הדף ונסו שוב.');
    } finally {
      this.loading.set(false);
    }
  }

  ngOnDestroy(): void {
    this.revokePreview();
  }

  protected get byOther(): boolean {
    return this.filledBy() !== 'self';
  }

  protected get notSingle(): boolean {
    return this.status() !== 'single';
  }

  protected get gender(): Gender | '' {
    return this.genderValue();
  }

  /** הודעת שגיאה לשדה, רק אחרי שנגעו בו או ניסו לשלוח. */
  protected error(name: keyof typeof this.form.controls): string | null {
    const control = this.form.controls[name];
    const e = control.errors;
    if (!e || !(control.touched || this.submitted())) return null;
    if (e['required']) return name === 'consent' || name === 'candidate_knows' ? 'צריך לסמן כדי להמשיך' : 'שדה חובה';
    if (e['tooShort']) return `צריך לפחות ${e['tooShort']} תווים`;
    if (e['tooLong']) return `אפשר עד ${e['tooLong']} תווים`;
    if (e['phone']) return 'מספר הטלפון לא תקין. לדוגמה: 050-1234567';
    if (e['email']) return 'כתובת האימייל לא תקינה';
    if (e['maxlength']) return 'הכתובת ארוכה מדי';
    if (e['range']) return `מספר שלם בין ${e['range'][0]} ל-${e['range'][1]}`;
    return 'הערך לא תקין';
  }

  protected birthError(): string | null {
    const c = this.form.controls;
    const touched = c.birth_day.touched && c.birth_month.touched && c.birth_year.touched;
    if (!(touched || this.submitted())) return null;
    const e = this.form.errors;
    if (e?.['birthIncomplete']) return 'בחרו יום, חודש ושנה';
    if (e?.['birthInvalid']) return 'התאריך הזה לא קיים בלוח השנה';
    if (e?.['underage']) return 'ההרשמה למאגר מגיל 18 ומעלה';
    return null;
  }

  protected ageRangeError(): string | null {
    return this.form.errors?.['ageRange'] ? 'הגיל המינימלי גדול מהמקסימלי' : null;
  }

  protected refereeError(n: number): string | null {
    if (!this.form.errors?.[`ref${n}Partial`]) return null;
    const c = this.form.controls;
    const parts = n === 1
      ? [c.ref1_name, c.ref1_phone, c.ref1_relation]
      : [c.ref2_name, c.ref2_phone, c.ref2_relation];
    return this.submitted() || parts.every(p => p.touched)
      ? 'כדי לצרף ממליץ צריך שם, טלפון וקשר. אפשר גם להשאיר את שלושתם ריקים.'
      : null;
  }

  protected async onPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.photoError.set(null);
    if (!file.type.startsWith('image/')) {
      this.photoError.set('אפשר לצרף קובץ תמונה בלבד.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      this.photoError.set('התמונה גדולה מדי. בחרו תמונה של עד 25MB.');
      return;
    }
    this.photoBusy.set(true);
    try {
      const jpeg = await resizeToJpeg(file);
      this.revokePreview();
      this.photo = jpeg;
      this.photoPreview.set(URL.createObjectURL(jpeg));
    } catch {
      this.photoError.set('לא הצלחנו לקרוא את התמונה. נסו תמונה אחרת, בפורמט JPG או PNG.');
    } finally {
      this.photoBusy.set(false);
    }
  }

  protected removePhoto(): void {
    this.revokePreview();
    this.photo = null;
    this.photoError.set(null);
  }

  /** מסיר את התמונה ששמורה במאגר. ההסרה מתבצעת רק בשמירת השינויים. */
  protected dropKeptPhoto(): void {
    this.keptPhotoPath.set(null);
  }

  protected async submit(): Promise<void> {
    if (this.sending()) return;
    this.submitted.set(true);
    this.failure.set(null);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.failure.set('חסרים פרטים או שיש שדות לא תקינים. השדות מסומנים באדום.');
      queueMicrotask(() => this.focusFirstInvalid());
      return;
    }

    const { website, consent, ...value } = this.form.getRawValue();
    if (website) {
      // בוט מילא את השדה המוסתר: לא שומרים, ולא מגלים לו.
      await this.router.navigate(['/thanks']);
      return;
    }

    this.sending.set(true);
    try {
      if (this.own) {
        await this.saveOwnCard(value as RegistrationFormValue, this.own);
        return;
      }
      const id = crypto.randomUUID();
      const token = newToken();
      const registration = buildRegistration(
        value as RegistrationFormValue,
        id,
        this.photo ? `${id}.jpg` : null,
        environment.consentVersion,
      );
      await this.data.submit(registration, this.photo, await hashToken(token));
      await this.router.navigate(['/thanks'], {
        state: { kind: 'created', link: buildCardLink(location.origin, id, token) },
      });
    } catch (err) {
      this.failure.set(
        err instanceof UserFacingError ? err.message : 'שליחת הטופס נכשלה. נסו שוב בעוד רגע.',
      );
    } finally {
      this.sending.set(false);
    }
  }

  private async saveOwnCard(value: RegistrationFormValue, own: { card: OwnCard; token: string }): Promise<void> {
    const id = own.card.id;
    // תמונה חדשה מקבלת תמיד שם חדש; אחרת נשארת התמונה השמורה (או אין תמונה אם הוסרה)
    const photoPath = this.photo ? replacementPhotoPath(id) : this.keptPhotoPath();
    const registration = buildRegistration(value, id, photoPath, environment.consentVersion);
    await this.data.updateMyCard(own.token, registration, this.photo);
    await this.router.navigate(['/thanks'], { state: { kind: 'updated' } });
  }

  protected async deleteOwnCard(): Promise<void> {
    if (!this.own || this.deleting()) return;
    this.deleting.set(true);
    this.failure.set(null);
    try {
      await this.data.deleteMyCard(this.own.card.id, this.own.token);
      await this.router.navigate(['/thanks'], { state: { kind: 'deleted' } });
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'מחיקת הכרטיס נכשלה. נסו שוב.');
      this.deleting.set(false);
    }
  }

  private focusFirstInvalid(): void {
    const el = this.host.nativeElement.querySelector<HTMLElement>(
      '.invalid input, .invalid select, .invalid textarea, .group-invalid select, .group-invalid input',
    );
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.focus({ preventScroll: true });
  }

  private revokePreview(): void {
    const url = this.photoPreview();
    if (url) URL.revokeObjectURL(url);
    this.photoPreview.set(null);
  }
}
