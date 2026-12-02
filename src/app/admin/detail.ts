import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DataService, UserFacingError } from '../core/data.service';
import { EDA_LABELS, FILLED_BY_LABELS, RELIGIOUS_LEVEL_LABELS, maritalLabel } from '../core/labels';
import { ageOn, formatDate, formatPhone } from '../core/logic';
import { Registration } from '../core/models';
import { missingForComplete } from '../core/staff-card';
import { Logo } from '../shared/logo';

@Component({
  selector: 'app-detail',
  imports: [RouterLink, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './detail.html',
  styleUrl: './detail.scss',
})
export class Detail implements OnInit {
  private readonly data = inject(DataService);
  private readonly router = inject(Router);

  /** מזהה הכרטיס, מגיע מהנתיב. */
  readonly id = input.required<string>();

  protected readonly levelLabels = RELIGIOUS_LEVEL_LABELS;
  protected readonly edaLabels = EDA_LABELS;
  protected readonly filledByLabels = FILLED_BY_LABELS;
  protected readonly maritalLabel = maritalLabel;
  protected readonly formatDate = formatDate;
  protected readonly formatPhone = formatPhone;
  protected readonly age = (r: Registration) => (r.birth_date ? ageOn(r.birth_date) : null);
  protected readonly missing = (r: Registration) => missingForComplete(r);

  protected readonly loading = signal(true);
  protected readonly failure = signal<string | null>(null);
  protected readonly card = signal<Registration | null>(null);
  protected readonly photo = signal<string | null>(null);
  protected readonly confirmingDelete = signal(false);
  protected readonly deleting = signal(false);

  async ngOnInit(): Promise<void> {
    try {
      const card = await this.data.get(this.id());
      this.card.set(card);
      if (card) this.photo.set(await this.data.photoUrl(card));
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'טעינת הכרטיס נכשלה.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async remove(card: Registration): Promise<void> {
    if (this.deleting()) return;
    this.deleting.set(true);
    this.failure.set(null);
    try {
      await this.data.remove(card);
      await this.router.navigate(['/admin']);
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'מחיקת הכרטיס נכשלה.');
      this.deleting.set(false);
    }
  }

  protected async signOut(): Promise<void> {
    await this.data.signOut();
    await this.router.navigate(['/admin/login']);
  }
}
