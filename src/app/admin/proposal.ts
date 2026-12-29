import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { hashToken, newToken } from '../core/card-link';
import { DataService, UserFacingError } from '../core/data.service';
import { RELIGIOUS_LEVEL_LABELS } from '../core/labels';
import { ageOn, formatDate, formatPhone } from '../core/logic';
import { Registration } from '../core/models';
import {
  Answer, PROPOSAL_STATE_LABELS, Proposal, ProposalPatch, Side, answerLabel, buildProposalLink,
  proposalState, whatsappLink,
} from '../core/proposals';
import { LinkBox } from '../shared/link-box';
import { Logo } from '../shared/logo';

interface SideView {
  side: Side;
  title: string;
  card: Registration | null;
  answer: Answer | null;
  answeredAt: string | null;
  hasLink: boolean;
}

/** דף הצעה לשדכן: שני הצדדים, התשובות, קישורי החשיפה, הסטטוס והערות. */
@Component({
  selector: 'app-proposal',
  imports: [RouterLink, Logo, LinkBox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './proposal.html',
  styleUrl: './proposal.scss',
})
export class ProposalPage implements OnInit {
  private readonly data = inject(DataService);
  private readonly router = inject(Router);

  /** מזהה ההצעה, מגיע מהנתיב. */
  readonly pid = input.required<string>();

  protected readonly stateLabels = PROPOSAL_STATE_LABELS;
  protected readonly levelLabels = RELIGIOUS_LEVEL_LABELS;
  protected readonly answerLabel = answerLabel;
  protected readonly formatDate = formatDate;
  protected readonly formatPhone = formatPhone;
  protected readonly age = (c: Registration) => (c.birth_date ? ageOn(c.birth_date) : null);

  protected readonly loading = signal(true);
  protected readonly failure = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly proposal = signal<Proposal | null>(null);
  private readonly man = signal<Registration | null>(null);
  private readonly woman = signal<Registration | null>(null);
  /** קישורי חשיפה שנוצרו עכשיו. הם מוצגים רק עד שיוצאים מהדף. */
  protected readonly links = signal<Partial<Record<Side, string>>>({});
  protected readonly noteSaved = signal(false);
  protected readonly confirmingDelete = signal(false);

  protected readonly state = computed(() => {
    const p = this.proposal();
    return p ? proposalState(p) : 'waiting';
  });

  protected readonly sides = computed<SideView[]>(() => {
    const p = this.proposal();
    if (!p) return [];
    return [
      { side: 'man', title: 'הגבר', card: this.man(), answer: p.man_answer, answeredAt: p.man_answered_at, hasLink: !!p.man_token_hash },
      { side: 'woman', title: 'האישה', card: this.woman(), answer: p.woman_answer, answeredAt: p.woman_answered_at, hasLink: !!p.woman_token_hash },
    ];
  });

  async ngOnInit(): Promise<void> {
    try {
      const proposal = await this.data.getProposal(this.pid());
      if (proposal) {
        const [man, woman] = await Promise.all([this.data.get(proposal.man_id), this.data.get(proposal.woman_id)]);
        this.man.set(man);
        this.woman.set(woman);
      }
      this.proposal.set(proposal);
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'טעינת ההצעה נכשלה.');
    } finally {
      this.loading.set(false);
    }
  }

  /** ההודעה שנשלחת לצד יחד עם קישור החשיפה. */
  protected whatsapp(view: SideView, link: string): string | null {
    if (!view.card) return null;
    const text =
      `שלום ${view.card.first_name}, יש לנו הצעת שידוך עבורך מצוות השידוכים של השיעור.\n` +
      `בקישור הזה אפשר לקרוא על הצד השני ולסמן אם יש עניין. הקישור אישי, נא לא להעביר אותו הלאה:\n${link}`;
    return whatsappLink(view.card.phone, text);
  }

  protected setAnswer(side: Side, answer: Answer | null): Promise<void> {
    return this.apply(side === 'man' ? { man_answer: answer } : { woman_answer: answer });
  }

  protected setStatus(status: Proposal['status']): Promise<void> {
    return this.apply({ status });
  }

  protected async saveNote(value: string): Promise<void> {
    await this.apply({ note: value.trim() || null });
    if (!this.failure()) {
      this.noteSaved.set(true);
      setTimeout(() => this.noteSaved.set(false), 2500);
    }
  }

  protected async createLink(side: Side): Promise<void> {
    const p = this.proposal();
    if (!p || this.busy()) return;
    this.busy.set(true);
    this.failure.set(null);
    try {
      const token = newToken();
      const hash = await hashToken(token);
      await this.data.setProposalToken(p.id, side, hash);
      this.proposal.set({ ...p, [`${side}_token_hash`]: hash });
      this.links.update(l => ({ ...l, [side]: buildProposalLink(location.origin, p.id, token) }));
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'יצירת הקישור נכשלה. נסו שוב.');
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(): Promise<void> {
    const p = this.proposal();
    if (!p || this.busy()) return;
    this.busy.set(true);
    this.failure.set(null);
    try {
      await this.data.deleteProposal(p.id);
      await this.router.navigate(['/admin/proposals']);
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'מחיקת ההצעה נכשלה.');
      this.busy.set(false);
    }
  }

  protected async signOut(): Promise<void> {
    await this.data.signOut();
    await this.router.navigate(['/admin/login']);
  }

  private async apply(patch: ProposalPatch): Promise<void> {
    const p = this.proposal();
    if (!p || this.busy()) return;
    this.busy.set(true);
    this.failure.set(null);
    try {
      await this.data.updateProposal(p.id, patch);
      // קוראים מחדש: ייתכן שצד ענה דרך הקישור שלו בינתיים
      this.proposal.set((await this.data.getProposal(p.id)) ?? null);
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'שמירת השינוי נכשלה. נסו שוב.');
    } finally {
      this.busy.set(false);
    }
  }
}
