import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DataService, UserFacingError } from '../core/data.service';
import { RELIGIOUS_LEVEL_LABELS, maritalLabel } from '../core/labels';
import { ageOn } from '../core/logic';
import { Registration } from '../core/models';
import { PROPOSAL_STATE_LABELS, Proposal, agesFit, proposalState } from '../core/proposals';
import { Logo } from '../shared/logo';

interface Candidate {
  card: Registration;
  age: number | null;
  fits: boolean;
  existing: Proposal | null;
}

/** בחירת הצד השני להצעה: כרטיסים שלמים מהמין השני, עם אלה שמתאימים בגיל בראש הרשימה. */
@Component({
  selector: 'app-propose',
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
      <a [routerLink]="['/admin', id()]" class="back">חזרה לכרטיס</a>

      @if (loading()) {
        <p class="state">טוען…</p>
      } @else if (blocked(); as message) {
        <p class="notice notice-info state">{{ message }}</p>
      } @else if (card(); as c) {
        <div class="head">
          <h1>הצעה עבור {{ c.first_name }} {{ c.last_name }}</h1>
        </div>
        <p class="lead">
          מוצגים כרטיסים שלמים של {{ c.gender === 'male' ? 'נשים' : 'גברים' }}.
          בראש הרשימה מי שהגיל שלהם ושל {{ c.first_name }} מתאים לטווח ששני הצדדים ביקשו.
        </p>

        <label class="search">
          <span>חיפוש</span>
          <input type="search" placeholder="שם, עיר או עיסוק" (input)="text.set($any($event.target).value)">
        </label>

        @if (failure(); as message) { <p class="notice notice-error" role="alert">{{ message }}</p> }

        @if (!candidates().length) {
          <p class="state">אין כרטיסים מתאימים להצגה.</p>
        } @else {
          <ul class="rows">
            @for (cand of candidates(); track cand.card.id) {
              <li class="cand">
                <div class="info">
                  <a [routerLink]="['/admin', cand.card.id]" class="name">{{ cand.card.first_name }} {{ cand.card.last_name }}</a>
                  <span class="meta">
                    @if (cand.age !== null) { {{ cand.card.gender === 'female' ? 'בת' : 'בן' }} {{ cand.age }}, }
                    {{ cand.card.city }}, {{ cand.card.religious_level ? levelLabels[cand.card.religious_level] : '' }},
                    {{ cand.card.marital_status ? maritalLabel(cand.card.marital_status, cand.card.gender ?? '') : '' }}
                  </span>
                  <span class="meta">{{ cand.card.occupation }}</span>
                  @if (cand.fits) { <span class="badge" data-state="one_yes">הגילים מתאימים לשני הצדדים</span> }
                </div>
                @if (cand.existing; as p) {
                  <a [routerLink]="['/admin/proposals', p.id]" class="existing">כבר הוצע: {{ stateLabels[state(p)] }}</a>
                } @else {
                  <button type="button" class="btn btn-primary btn-small" [disabled]="!!creating()" (click)="propose(cand.card)">
                    {{ creating() === cand.card.id ? 'יוצר…' : 'יצירת הצעה' }}
                  </button>
                }
              </li>
            }
          </ul>
        }
      }
    </main>
  `,
  styleUrl: './propose.scss',
})
export class Propose implements OnInit {
  private readonly data = inject(DataService);
  private readonly router = inject(Router);

  /** מזהה הכרטיס שעבורו מחפשים הצעה, מגיע מהנתיב. */
  readonly id = input.required<string>();

  protected readonly levelLabels = RELIGIOUS_LEVEL_LABELS;
  protected readonly stateLabels = PROPOSAL_STATE_LABELS;
  protected readonly maritalLabel = maritalLabel;
  protected readonly state = proposalState;

  protected readonly loading = signal(true);
  protected readonly blocked = signal<string | null>(null);
  protected readonly failure = signal<string | null>(null);
  protected readonly creating = signal<string | null>(null);
  protected readonly text = signal('');
  protected readonly card = signal<Registration | null>(null);
  private readonly others = signal<Registration[]>([]);
  private readonly proposals = signal<Proposal[]>([]);

  protected readonly candidates = computed<Candidate[]>(() => {
    const card = this.card();
    if (!card) return [];
    const words = this.text().trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = this.others()
      .filter(o => {
        if (!words.length) return true;
        const hay = [o.first_name, o.last_name, o.city ?? '', o.occupation ?? ''].join(' ').toLowerCase();
        return words.every(w => hay.includes(w));
      })
      .map(o => ({
        card: o,
        age: o.birth_date ? ageOn(o.birth_date) : null,
        fits: agesFit(card, o),
        existing: this.proposals().find(p =>
          (p.man_id === card.id && p.woman_id === o.id) || (p.man_id === o.id && p.woman_id === card.id)) ?? null,
      }));
    // מתאימים בגיל קודם; בתוך כל קבוצה, מי שעוד לא הוצע קודם
    return list.sort((a, b) =>
      Number(b.fits) - Number(a.fits) || Number(!!a.existing) - Number(!!b.existing));
  });

  async ngOnInit(): Promise<void> {
    try {
      const [cards, proposals] = await Promise.all([this.data.list(), this.data.listProposals()]);
      const card = cards.find(c => c.id === this.id()) ?? null;
      if (!card) {
        this.blocked.set('הכרטיס לא נמצא. ייתכן שנמחק.');
      } else if (!card.is_complete || !card.gender) {
        this.blocked.set('אפשר להציע רק לכרטיס שלם. השלימו את הפרטים החסרים ואת אישור המועמד/ת, ואז חזרו לכאן.');
      } else {
        this.card.set(card);
        this.others.set(cards.filter(c => c.is_complete && c.gender && c.gender !== card.gender));
        this.proposals.set(proposals);
      }
    } catch (err) {
      this.blocked.set(err instanceof UserFacingError ? err.message : 'הטעינה נכשלה. רעננו את הדף ונסו שוב.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async propose(other: Registration): Promise<void> {
    const card = this.card();
    if (!card || this.creating()) return;
    this.creating.set(other.id);
    this.failure.set(null);
    try {
      const [man, woman] = card.gender === 'male' ? [card, other] : [other, card];
      const id = await this.data.createProposal(man.id, woman.id);
      await this.router.navigate(['/admin/proposals', id]);
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'יצירת ההצעה נכשלה. נסו שוב.');
      this.creating.set(null);
    }
  }

  protected async signOut(): Promise<void> {
    await this.data.signOut();
    await this.router.navigate(['/admin/login']);
  }
}
