import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DataService, UserFacingError } from '../core/data.service';
import { formatDate } from '../core/logic';
import { Registration } from '../core/models';
import { PROPOSAL_STATE_LABELS, Proposal, isActive, proposalState } from '../core/proposals';
import { Logo } from '../shared/logo';

/** רשימת כל הצעות השידוך. */
@Component({
  selector: 'app-proposals',
  imports: [RouterLink, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="bar">
      <div class="wrap bar-inner">
        <app-logo />
        <div class="who"><button type="button" class="link-btn" (click)="signOut()">יציאה</button></div>
      </div>
    </header>

    <main class="wrap page">
      <a routerLink="/admin" class="back">חזרה לרשימת הנרשמים</a>
      <div class="head">
        <h1>הצעות</h1>
        <label class="scope">
          <span class="visually-hidden">אילו הצעות להציג</span>
          <select (change)="onlyActive.set($any($event.target).value === 'active')">
            <option value="active">הצעות פעילות</option>
            <option value="all">כל ההצעות</option>
          </select>
        </label>
      </div>

      @if (loading()) {
        <p class="state">טוען את ההצעות…</p>
      } @else if (failure(); as message) {
        <p class="notice notice-error state" role="alert">{{ message }}</p>
      } @else if (!rows().length) {
        <p class="state">
          {{ all().length ? 'אין הצעות פעילות כרגע.' : 'עדיין אין הצעות. פותחים כרטיס של נרשם ולוחצים "הצעה חדשה".' }}
        </p>
      } @else {
        <ul class="rows">
          @for (row of rows(); track row.proposal.id) {
            <li>
              <a [routerLink]="['/admin/proposals', row.proposal.id]" class="row">
                <span class="pair">{{ row.man }} <span class="amp">ו</span>{{ row.woman }}</span>
                <span class="badge" [attr.data-state]="row.state">{{ labels[row.state] }}</span>
                <span class="date">עודכנה {{ formatDate(row.proposal.updated_at) }}</span>
              </a>
            </li>
          }
        </ul>
      }
    </main>
  `,
  styleUrl: './proposals.scss',
})
export class Proposals implements OnInit {
  private readonly data = inject(DataService);
  private readonly router = inject(Router);

  protected readonly labels = PROPOSAL_STATE_LABELS;
  protected readonly formatDate = formatDate;
  protected readonly loading = signal(true);
  protected readonly failure = signal<string | null>(null);
  protected readonly onlyActive = signal(true);
  protected readonly all = signal<Proposal[]>([]);
  private readonly cards = signal(new Map<string, Registration>());

  protected readonly rows = computed(() => {
    const cards = this.cards();
    const name = (id: string) => {
      const c = cards.get(id);
      return c ? `${c.first_name} ${c.last_name}` : 'כרטיס שנמחק';
    };
    return this.all()
      .map(proposal => ({ proposal, state: proposalState(proposal), man: name(proposal.man_id), woman: name(proposal.woman_id) }))
      .filter(row => !this.onlyActive() || isActive(row.state));
  });

  async ngOnInit(): Promise<void> {
    try {
      const [proposals, cards] = await Promise.all([this.data.listProposals(), this.data.list()]);
      this.cards.set(new Map(cards.map(c => [c.id, c])));
      this.all.set(proposals);
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'טעינת ההצעות נכשלה.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async signOut(): Promise<void> {
    await this.data.signOut();
    await this.router.navigate(['/admin/login']);
  }
}
