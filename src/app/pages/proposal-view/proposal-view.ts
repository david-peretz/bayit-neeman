import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { parseCardLink } from '../../core/card-link';
import { DataService, UserFacingError } from '../../core/data.service';
import { EDA_LABELS, RELIGIOUS_LEVEL_LABELS, maritalLabel } from '../../core/labels';
import { formatPhone } from '../../core/logic';
import { Answer, ProposalView } from '../../core/proposals';
import { Logo } from '../../shared/logo';

/** דף החשיפה: צד בהצעה קורא על הצד השני ומסמן אם יש עניין. נפתח דרך קישור אישי, בלי התחברות. */
@Component({
  selector: 'app-proposal-view',
  imports: [Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './proposal-view.html',
  styleUrl: './proposal-view.scss',
})
export class ProposalViewPage implements OnInit {
  private readonly data = inject(DataService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly levelLabels = RELIGIOUS_LEVEL_LABELS;
  protected readonly edaLabels = EDA_LABELS;
  protected readonly maritalLabel = maritalLabel;
  protected readonly formatPhone = formatPhone;

  protected readonly loading = signal(true);
  protected readonly invalid = signal(false);
  protected readonly failure = signal<string | null>(null);
  protected readonly view = signal<ProposalView | null>(null);
  /** התשובה שממתינה לאישור לפני שליחה. אי אפשר לשנות תשובה אחרי ששולחים. */
  protected readonly pending = signal<Answer | null>(null);
  protected readonly sending = signal(false);
  /** קישור זמני לתמונה של הצד השני. נטען רק כששני הצדדים הסכימו. */
  protected readonly photoUrl = signal<string | null>(null);
  private link: { id: string; token: string } | null = null;

  ngOnInit(): void {
    this.route.fragment
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(fragment => void this.load(fragment));
  }

  private async load(fragment: string | null): Promise<void> {
    this.loading.set(true);
    this.invalid.set(false);
    this.failure.set(null);
    this.pending.set(null);
    this.view.set(null);
    this.photoUrl.set(null);
    this.link = parseCardLink(fragment);
    if (!this.link) {
      this.invalid.set(true);
      this.loading.set(false);
      return;
    }
    try {
      const view = await this.data.viewProposal(this.link.id, this.link.token);
      if (view) this.show(view);
      else this.invalid.set(true);
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'טעינת ההצעה נכשלה. רעננו את הדף ונסו שוב.');
    } finally {
      this.loading.set(false);
    }
  }

  private show(view: ProposalView): void {
    this.view.set(view);
    const link = this.link;
    if (view.state !== 'mutual' || !link) {
      this.photoUrl.set(null);
      return;
    }
    // לא מעכב את הצגת פרטי הקשר; אם אין תמונה או שהטעינה נכשלה, מוצגת הפניה לשדכן.
    void this.data.proposalPhotoUrl(link.id, link.token).then(
      url => { if (this.link === link) this.photoUrl.set(url); },
      () => {},
    );
  }

  protected async send(): Promise<void> {
    const answer = this.pending();
    if (!this.link || !answer || this.sending()) return;
    this.sending.set(true);
    this.failure.set(null);
    try {
      const view = await this.data.answerProposal(this.link.id, this.link.token, answer);
      if (view) {
        this.show(view);
        this.pending.set(null);
      } else {
        this.invalid.set(true);
      }
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'שמירת התשובה נכשלה. נסו שוב.');
    } finally {
      this.sending.set(false);
    }
  }
}
