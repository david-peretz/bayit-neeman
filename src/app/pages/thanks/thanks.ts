import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from '../../shared/logo';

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
      <h1>הטופס התקבל</h1>
      <p>
        הכרטיס נשמר במאגר וגלוי לצוות השידוכים בלבד. כשתהיה הצעה מתאימה,
        שדכן מהצוות יתקשר אליכם.
      </p>
      <p class="muted">
        רוצים לתקן פרט או להסיר את הכרטיס? פנו לצוות השידוכים של הקהילה.
      </p>
      <a routerLink="/" class="btn btn-ghost">חזרה לדף הבית</a>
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
    .btn { margin-top: .75rem; }
  `,
})
export class Thanks {}
