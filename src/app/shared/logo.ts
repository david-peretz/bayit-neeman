import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-logo',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/" class="logo" aria-label="בית נאמן, לדף הבית">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="M4 15 20 6l16 9v4H4z" fill="var(--cloth)" />
        <path d="M4 19h32v2.4H4z" fill="var(--techelet)" />
        <path d="M6.5 21.4h2.4V36H6.5zm24.6 0h2.4V36h-2.4z" fill="var(--gold)" />
        <circle cx="20" cy="29" r="5" fill="none" stroke="var(--gold)" stroke-width="2.4" />
      </svg>
      <span>בית נאמן</span>
    </a>
  `,
  styles: `
    .logo {
      display: inline-flex; align-items: center; gap: .6rem;
      color: inherit; text-decoration: none;
      font: 700 1.5rem/1 var(--display);
    }
    svg { width: 2.25rem; height: 2.25rem; }
    :host(.on-light) path:first-child { fill: var(--ink); }
  `,
})
export class Logo {}
