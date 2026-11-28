import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { DataService, UserFacingError } from '../core/data.service';
import { Field } from '../shared/field';
import { Logo } from '../shared/logo';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Field, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="wrap top"><app-logo class="on-light" /></header>
    <main class="wrap body">
      <h1>כניסת שדכנים</h1>
      <p class="muted">המסך הזה מיועד לצוות השידוכים של הקהילה בלבד.</p>

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <app-field label="אימייל" for="email" [error]="submitted() && form.controls.email.invalid ? 'הזינו כתובת אימייל תקינה' : null">
          <input id="email" type="email" dir="ltr" inputmode="email" autocomplete="username" formControlName="email">
        </app-field>
        <app-field label="סיסמה" for="password" [error]="submitted() && form.controls.password.invalid ? 'הזינו סיסמה' : null">
          <input id="password" type="password" dir="ltr" autocomplete="current-password" formControlName="password">
        </app-field>

        @if (failure(); as message) { <p class="notice notice-error" role="alert">{{ message }}</p> }

        <button type="submit" class="btn btn-primary" [disabled]="busy()">
          {{ busy() ? 'מתחבר…' : 'כניסה' }}
        </button>
      </form>
    </main>
  `,
  styles: `
    .top { padding-block: 1.25rem; color: var(--ink); }
    .body { max-width: 26rem; padding-block: clamp(1.5rem, 6vw, 4rem); display: grid; gap: .75rem; }
    h1 { font-size: clamp(2rem, 6vw, 2.6rem); }
    .muted { color: var(--muted); }
    form { display: grid; gap: 1.25rem; margin-top: 1.25rem; }
    .btn { justify-self: start; min-width: 9rem; }
  `,
})
export class Login implements OnInit {
  private readonly data = inject(DataService);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });
  protected readonly submitted = signal(false);
  protected readonly busy = signal(false);
  protected readonly failure = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    if (await this.data.currentShadchan()) await this.router.navigate(['/admin']);
  }

  protected async submit(): Promise<void> {
    if (this.busy()) return;
    this.submitted.set(true);
    this.failure.set(null);
    if (this.form.invalid) return;

    this.busy.set(true);
    try {
      const { email, password } = this.form.getRawValue();
      await this.data.signIn(email, password);
      if (await this.data.currentShadchan()) {
        await this.router.navigate(['/admin']);
      } else {
        await this.data.signOut();
        this.failure.set('החשבון הזה אינו מורשה לצפות במאגר. פנו למנהל המאגר.');
      }
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'ההתחברות נכשלה. נסו שוב.');
    } finally {
      this.busy.set(false);
    }
  }
}
