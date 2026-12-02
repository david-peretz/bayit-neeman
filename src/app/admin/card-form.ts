import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { DataService, UserFacingError } from '../core/data.service';
import { resizeToJpeg } from '../core/image';
import { EDA_LABELS, EDOT, MARITAL_STATUSES, RELIGIOUS_LEVELS, RELIGIOUS_LEVEL_LABELS, maritalLabel } from '../core/labels';
import { birthDateFromParts, isAdult, isValidPhone } from '../core/logic';
import { Eda, FilledBy, Gender, MaritalStatus, Registration, ReligiousLevel } from '../core/models';
import { StaffCardFormValue, buildStaffCard } from '../core/staff-card';
import { Field } from '../shared/field';
import { Logo } from '../shared/logo';

function length(min: number, max: number): ValidatorFn {
  return (c: AbstractControl): ValidationErrors | null => {
    const n = String(c.value ?? '').trim().length;
    if (n === 0) return null;
    if (n < min) return { tooShort: min };
    if (n > max) return { tooLong: max };
    return null;
  };
}
const required: ValidatorFn = c => (String(c.value ?? '').trim().length ? null : { required: true });
const phone: ValidatorFn = c => (!String(c.value ?? '').trim() || isValidPhone(c.value) ? null : { phone: true });
const wholeNumber = (min: number, max: number): ValidatorFn => c => {
  if (c.value === null || c.value === '') return null;
  const n = Number(c.value);
  return Number.isInteger(n) && n >= min && n <= max ? null : { range: [min, max] };
};

/** תאריך לידה הוא רשות כאן, אבל אם התחילו לבחור צריך תאריך אמיתי של בגיר. */
const birthDate: ValidatorFn = group => {
  const { birth_day: d, birth_month: m, birth_year: y } = group.value;
  if (!d && !m && !y) return null;
  if (!d || !m || !y) return { birthIncomplete: true };
  const date = birthDateFromParts(Number(y), Number(m), Number(d));
  if (!date) return { birthInvalid: true };
  return isAdult(date) ? null : { underage: true };
};
const ageRange: ValidatorFn = group => {
  const { pref_age_min: lo, pref_age_max: hi } = group.value;
  return lo != null && hi != null && lo !== '' && hi !== '' && Number(lo) > Number(hi) ? { ageRange: true } : null;
};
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

/** טופס שדכן: הוספת כרטיס חדש או עריכת כרטיס קיים. רק שם וטלפון חובה. */
@Component({
  selector: 'app-card-form',
  imports: [ReactiveFormsModule, RouterLink, Field, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './card-form.html',
  styleUrl: './card-form.scss',
})
export class CardForm implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly data = inject(DataService);
  private readonly router = inject(Router);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  /** מזהה הכרטיס בעריכה, מגיע מהנתיב. ריק בהוספת כרטיס חדש. */
  readonly id = input<string>();
  protected readonly editing = computed(() => !!this.id());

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

  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly failure = signal<string | null>(null);
  protected readonly photoPreview = signal<string | null>(null);
  protected readonly photoError = signal<string | null>(null);
  protected readonly photoBusy = signal(false);
  private existing: Registration | null = null;
  private newPhoto: Blob | null = null;
  private previewIsObjectUrl = false;

  protected readonly form = this.fb.group(
    {
      first_name: ['', [required, length(2, 40)]],
      last_name: ['', [required, length(2, 40)]],
      phone: ['', [required, phone]],
      gender: this.fb.control<Gender | ''>(''),
      birth_day: [''],
      birth_month: [''],
      birth_year: [''],
      city: ['', [length(2, 60)]],
      marital_status: this.fb.control<MaritalStatus | ''>(''),
      children_count: this.fb.control<number | null>(0, [wholeNumber(0, 20)]),
      religious_level: this.fb.control<ReligiousLevel | ''>(''),
      eda: this.fb.control<Eda | ''>(''),
      height_cm: this.fb.control<number | null>(null, [wholeNumber(120, 220)]),
      occupation: ['', [length(2, 120)]],
      education: ['', [length(0, 160)]],
      about: ['', [length(20, 1500)]],
      looking_for: ['', [length(20, 1500)]],
      pref_age_min: this.fb.control<number | null>(null, [wholeNumber(18, 99)]),
      pref_age_max: this.fb.control<number | null>(null, [wholeNumber(18, 99)]),
      email: ['', [Validators.email, Validators.maxLength(254)]],
      filled_by: this.fb.control<FilledBy>('self'),
      filler_name: ['', [length(2, 80)]],
      filler_phone: ['', [phone]],
      ref1_name: ['', [length(2, 80)]],
      ref1_phone: ['', [phone]],
      ref1_relation: ['', [length(2, 80)]],
      ref2_name: ['', [length(2, 80)]],
      ref2_phone: ['', [phone]],
      ref2_relation: ['', [length(2, 80)]],
      staff_note: ['', [length(0, 1000)]],
      consent: [false],
    },
    { validators: [birthDate, ageRange, refereesComplete] },
  );

  private readonly filledBy = toSignal(this.form.controls.filled_by.valueChanges, { initialValue: 'self' as FilledBy });
  private readonly status = toSignal(this.form.controls.marital_status.valueChanges, { initialValue: '' as MaritalStatus | '' });
  private readonly genderValue = toSignal(this.form.controls.gender.valueChanges, { initialValue: '' as Gender | '' });
  protected readonly byOther = computed(() => this.filledBy() !== 'self');
  protected readonly hasFamily = computed(() => this.status() === 'divorced' || this.status() === 'widowed');
  protected readonly gender = computed(() => this.genderValue());

  async ngOnInit(): Promise<void> {
    const id = this.id();
    if (!id) {
      this.loading.set(false);
      return;
    }
    try {
      const card = await this.data.get(id);
      if (!card) {
        this.notFound.set(true);
        return;
      }
      this.existing = card;
      const [y, m, d] = card.birth_date ? card.birth_date.split('-').map(Number) : [0, 0, 0];
      this.form.patchValue({
        first_name: card.first_name, last_name: card.last_name, phone: card.phone,
        gender: card.gender ?? '',
        birth_day: d ? String(d) : '', birth_month: m ? String(m) : '', birth_year: y ? String(y) : '',
        city: card.city ?? '', marital_status: card.marital_status ?? '', children_count: card.children_count,
        religious_level: card.religious_level ?? '', eda: card.eda ?? '', height_cm: card.height_cm,
        occupation: card.occupation ?? '', education: card.education ?? '',
        about: card.about ?? '', looking_for: card.looking_for ?? '',
        pref_age_min: card.pref_age_min, pref_age_max: card.pref_age_max, email: card.email ?? '',
        filled_by: card.filled_by, filler_name: card.filler_name ?? '', filler_phone: card.filler_phone ?? '',
        ref1_name: card.ref1_name ?? '', ref1_phone: card.ref1_phone ?? '', ref1_relation: card.ref1_relation ?? '',
        ref2_name: card.ref2_name ?? '', ref2_phone: card.ref2_phone ?? '', ref2_relation: card.ref2_relation ?? '',
        staff_note: card.staff_note ?? '', consent: card.consent === true,
      });
      this.photoPreview.set(await this.data.photoUrl(card));
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'טעינת הכרטיס נכשלה.');
    } finally {
      this.loading.set(false);
    }
  }

  ngOnDestroy(): void {
    this.dropPreview();
  }

  protected error(name: keyof typeof this.form.controls): string | null {
    const control = this.form.controls[name];
    const e = control.errors;
    if (!e || !(control.touched || this.submitted())) return null;
    if (e['required']) return 'שדה חובה';
    if (e['tooShort']) return `צריך לפחות ${e['tooShort']} תווים`;
    if (e['tooLong']) return `אפשר עד ${e['tooLong']} תווים`;
    if (e['phone']) return 'מספר הטלפון לא תקין. לדוגמה: 050-1234567';
    if (e['email']) return 'כתובת האימייל לא תקינה';
    if (e['maxlength']) return 'הכתובת ארוכה מדי';
    if (e['range']) return `מספר שלם בין ${e['range'][0]} ל-${e['range'][1]}`;
    return 'הערך לא תקין';
  }

  protected birthError(): string | null {
    const e = this.form.errors;
    if (e?.['birthIncomplete']) return this.submitted() ? 'בחרו יום, חודש ושנה, או השאירו את שלושתם ריקים' : null;
    if (e?.['birthInvalid']) return 'התאריך הזה לא קיים בלוח השנה';
    if (e?.['underage']) return 'המאגר מיועד לגיל 18 ומעלה';
    return null;
  }

  protected ageRangeError(): string | null {
    return this.form.errors?.['ageRange'] ? 'הגיל המינימלי גדול מהמקסימלי' : null;
  }

  protected refereeError(n: number): string | null {
    return this.form.errors?.[`ref${n}Partial`] && this.submitted()
      ? 'כדי לצרף ממליץ צריך שם, טלפון וקשר. אפשר גם להשאיר את שלושתם ריקים.'
      : null;
  }

  protected async onPhoto(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    this.photoError.set(null);
    if (!file.type.startsWith('image/')) {
      this.photoError.set('אפשר לצרף קובץ תמונה בלבד.');
      return;
    }
    this.photoBusy.set(true);
    try {
      const jpeg = await resizeToJpeg(file);
      this.dropPreview();
      this.newPhoto = jpeg;
      this.previewIsObjectUrl = true;
      this.photoPreview.set(URL.createObjectURL(jpeg));
    } catch {
      this.photoError.set('לא הצלחנו לקרוא את התמונה. נסו תמונה אחרת, בפורמט JPG או PNG.');
    } finally {
      this.photoBusy.set(false);
    }
  }

  protected removePhoto(): void {
    this.dropPreview();
    this.newPhoto = null;
    this.photoError.set(null);
  }

  protected async save(): Promise<void> {
    if (this.saving()) return;
    this.submitted.set(true);
    this.failure.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.failure.set('יש שדות לא תקינים. הם מסומנים באדום.');
      queueMicrotask(() => this.focusFirstInvalid());
      return;
    }

    this.saving.set(true);
    try {
      const id = this.existing?.id ?? crypto.randomUUID();
      // יש תמונה אם נבחרה חדשה, או שהקיימת עדיין מוצגת
      const photoPath = this.photoPreview() ? `${id}.jpg` : null;
      const card = buildStaffCard(
        this.form.getRawValue() as StaffCardFormValue,
        id,
        photoPath,
        environment.consentVersion,
      );
      await this.data.saveStaffCard(card, this.newPhoto, this.existing);
      await this.router.navigate(['/admin', id]);
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'שמירת הכרטיס נכשלה. נסו שוב.');
    } finally {
      this.saving.set(false);
    }
  }

  protected async signOut(): Promise<void> {
    await this.data.signOut();
    await this.router.navigate(['/admin/login']);
  }

  private focusFirstInvalid(): void {
    const el = this.host.nativeElement.querySelector<HTMLElement>(
      '.invalid input, .invalid select, .invalid textarea, .group-invalid select, .group-invalid input',
    );
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.focus({ preventScroll: true });
  }

  private dropPreview(): void {
    const url = this.photoPreview();
    if (url && this.previewIsObjectUrl) URL.revokeObjectURL(url);
    this.previewIsObjectUrl = false;
    this.photoPreview.set(null);
  }
}
