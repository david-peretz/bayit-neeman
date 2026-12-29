import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { buildCardLink, hashToken, newToken } from '../core/card-link';
import { DataService, UserFacingError } from '../core/data.service';
import { EDA_LABELS, FILLED_BY_LABELS, RELIGIOUS_LEVEL_LABELS, maritalLabel } from '../core/labels';
import { ageOn, formatDate, formatPhone } from '../core/logic';
import { Registration } from '../core/models';
import { PROPOSAL_STATE_LABELS, Proposal, proposalState } from '../core/proposals';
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
  /** ההצעות שהכרטיס הזה משתתף בהן, עם שם הצד השני. */
  protected readonly history = signal<{ proposal: Proposal; other: string; state: ReturnType<typeof proposalState> }[]>([]);
  protected readonly stateLabels = PROPOSAL_STATE_LABELS;
  protected readonly personalLink = signal<string | null>(null);
  protected readonly linkBusy = signal(false);
  protected readonly linkError = signal<string | null>(null);
  protected readonly linkCopied = signal(false);

  async ngOnInit(): Promise<void> {
    try {
      const card = await this.data.get(this.id());
      this.card.set(card);
      if (card) {
        this.photo.set(await this.data.photoUrl(card));
        void this.loadHistory(card);
      }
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

  private async loadHistory(card: Registration): Promise<void> {
    try {
      const [proposals, cards] = await Promise.all([this.data.listProposals(), this.data.list()]);
      const names = new Map(cards.map(c => [c.id, `${c.first_name} ${c.last_name}`]));
      this.history.set(
        proposals
          .filter(p => p.man_id === card.id || p.woman_id === card.id)
          .map(p => ({
            proposal: p,
            other: names.get(p.man_id === card.id ? p.woman_id : p.man_id) ?? 'כרטיס שנמחק',
            state: proposalState(p),
          })),
      );
    } catch {
      // ההיסטוריה אינה חיונית להצגת הכרטיס
    }
  }

  /** יוצר קישור אישי חדש לנרשם. קישור קודם מפסיק לעבוד, כי במסד נשמר רק גיבוב אחד. */
  protected async createPersonalLink(card: Registration): Promise<void> {
    if (this.linkBusy()) return;
    this.linkBusy.set(true);
    this.linkError.set(null);
    try {
      const token = newToken();
      await this.data.setEditToken(card.id, await hashToken(token));
      this.personalLink.set(buildCardLink(location.origin, card.id, token));
    } catch (err) {
      this.linkError.set(err instanceof UserFacingError ? err.message : 'יצירת הקישור נכשלה. נסו שוב.');
    } finally {
      this.linkBusy.set(false);
    }
  }

  protected async copyLink(box: HTMLInputElement): Promise<void> {
    try {
      await navigator.clipboard.writeText(box.value);
    } catch {
      box.select();
      document.execCommand('copy');
    }
    this.linkCopied.set(true);
    setTimeout(() => this.linkCopied.set(false), 2500);
  }

  protected async signOut(): Promise<void> {
    await this.data.signOut();
    await this.router.navigate(['/admin/login']);
  }
}
