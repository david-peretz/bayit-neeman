import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    @if (demo) {
      <p class="demo-bar" role="note">מצב הדגמה: הנתונים בדויים ונשמרים בזיכרון בלבד</p>
    }
    <router-outlet />
  `,
  styles: `
    .demo-bar {
      margin: 0; padding: .3rem 1rem; text-align: center;
      background: var(--gold); color: var(--ink-deep); font-size: .9rem; font-weight: 600;
    }
  `,
})
export class App {
  protected readonly demo = environment.demo;
}
