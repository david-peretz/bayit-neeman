import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';

/** תיבה עם קישור לקריאה בלבד, כפתור העתקה, ואופציונלית כפתור שליחה בוואטסאפ. */
@Component({
  selector: 'app-link-box',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input #box type="text" readonly dir="ltr" [value]="link()" [attr.aria-label]="label()" (focus)="box.select()">
    <div class="actions">
      <button type="button" class="btn btn-primary btn-small" (click)="copy(box)">
        {{ copied() ? 'הועתק' : 'העתקת הקישור' }}
      </button>
      @if (whatsapp(); as href) {
        <a class="btn btn-ghost btn-small" [href]="href" target="_blank" rel="noopener noreferrer">{{ whatsappLabel() }}</a>
      }
    </div>
  `,
  styles: `
    :host { display: grid; gap: .6rem; justify-self: stretch; }
    input { font-size: .9rem; text-align: left; }
    .actions { display: flex; flex-wrap: wrap; gap: .6rem; }
  `,
})
export class LinkBox {
  readonly link = input.required<string>();
  readonly label = input('קישור');
  readonly whatsapp = input<string | null>(null);
  readonly whatsappLabel = input('שליחה בוואטסאפ');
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
