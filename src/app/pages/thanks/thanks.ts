import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from '../../shared/logo';

type Kind = 'created' | 'updated' | 'deleted';

@Component({
  selector: 'app-thanks',
  imports: [RouterLink, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="wrap top"><app-logo class="on-light" /></header>
    <main class="wrap body">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="var(--ok)" />
        <path d="M19 33l9 9 17-19" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>

      @switch (kind) {
        @case ('updated') {
          <h1>השינויים נשמרו</h1>
          <p>הכרטיס המעודכן גלוי לצוות השידוכים. הקישור האישי שלכם ממשיך לעבוד.</p>
        }
        @case ('deleted') {
          <h1>הכרטיס נמחק</h1>
          <p>הכרטיס הוסר מהמאגר, וצוות השידוכים לא רואה אותו יותר. אם תרצו לחזור, אפשר להירשם מחדש.</p>
        }
        @default {
          <h1>הטופס התקבל</h1>
          <p>
            הכרטיס נשמר במאגר וגלוי לצוות השידוכים בלבד. כשתהיה הצעה מתאימה,
            שדכן מהצוות יתקשר אליכם.
          </p>
        }
      }

      @if (link) {
        <section class="link-box">
          <h2>הקישור האישי שלכם</h2>
          <p>
            דרך הקישור הזה אפשר לעדכן את הכרטיס או למחוק אותו. שמרו אותו עכשיו: הוא מוצג רק בדף הזה.
            מי שמחזיק בקישור יכול לשנות את הכרטיס, אז אל תעבירו אותו לאחרים.
          </p>
          <input #box type="text" readonly dir="ltr" [value]="link" aria-label="הקישור האישי" (focus)="box.select()">
          <div class="actions">
            <button type="button" class="btn btn-primary btn-small" (click)="copy(box)">
              {{ copied() ? 'הועתק' : 'העתקת הקישור' }}
            </button>
            <a class="btn btn-ghost btn-small" [href]="whatsapp" target="_blank" rel="noopener noreferrer">שמירה בוואטסאפ</a>
          </div>
        </section>
      } @else if (kind === 'created') {
        <p class="muted">רוצים לתקן פרט או להסיר את הכרטיס? פנו לצוות השידוכים של הקהילה.</p>
      }

      <a routerLink="/" class="btn btn-ghost home">חזרה לדף הבית</a>
    </main>
  `,
  styles: `
    .top { padding-block: 1.25rem; color: var(--ink); }
    .body {
      display: grid; gap: 1.1rem; justify-items: start;
      max-width: 38rem; padding-block: clamp(2rem, 8vw, 5rem);
    }
    svg { width: 4rem; height: 4rem; }
    h1 { font-size: clamp(2.2rem, 7vw, 3.2rem); }
    p { font-size: 1.15rem; }
    .muted { color: var(--muted); font-size: 1.02rem; }
    .home { margin-top: .75rem; }
    .link-box {
      justify-self: stretch;
      display: grid; gap: .8rem;
      margin-top: .5rem; padding: 1.25rem;
      background: #fff; border: 1.5px solid var(--gold); border-radius: var(--radius);
    }
    .link-box h2 { font-size: 1.35rem; }
    .link-box p { font-size: 1rem; color: var(--muted); }
    .link-box input { font-size: .9rem; text-align: left; }
    .actions { display: flex; flex-wrap: wrap; gap: .6rem; }
  `,
})
export class Thanks {
  // המצב מגיע מהניווט בסיום הטופס. ברענון הדף הוא נעלם, ולכן הקישור מוצג פעם אחת בלבד.
  private readonly state = (history.state ?? {}) as { kind?: Kind; link?: string };
  protected readonly kind: Kind = this.state.kind ?? 'created';
  protected readonly link = typeof this.state.link === 'string' ? this.state.link : null;
  protected readonly whatsapp = this.link
    ? 'https://wa.me/?text=' + encodeURIComponent(`הקישור האישי שלי לכרטיס במאגר השידוכים "בית נאמן" (לעדכון או מחיקה):\n${this.link}`)
    : '';
  protected readonly copied = signal(false);

  protected async copy(box: HTMLInputElement): Promise<void> {
    try {
      await navigator.clipboard.writeText(box.value);
    } catch {
      box.select();
      document.execCommand('copy');
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2500);
  }
}
