import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** עוטף שדה טופס: תווית, רמז, תוכן מוקרן והודעת שגיאה. */
@Component({
  selector: 'app-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'field', '[class.invalid]': '!!error()' },
  template: `
    <label [attr.for]="for()">
      {{ label() }}
      @if (optional()) { <span class="optional">(לא חובה)</span> }
    </label>
    @if (hint()) { <span class="hint">{{ hint() }}</span> }
    <ng-content />
    @if (error()) { <span class="error" role="alert">{{ error() }}</span> }
  `,
})
export class Field {
  readonly label = input.required<string>();
  readonly for = input.required<string>();
  readonly hint = input<string>('');
  readonly error = input<string | null>(null);
  readonly optional = input(false);
}
