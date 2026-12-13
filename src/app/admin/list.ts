import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DataService, UserFacingError } from '../core/data.service';
import { MARITAL_STATUSES, RELIGIOUS_LEVELS, RELIGIOUS_LEVEL_LABELS, maritalLabel } from '../core/labels';
import { ageOn, filterRegistrations, formatDate, toCsv } from '../core/logic';
import { EMPTY_FILTERS, ListFilters, Registration } from '../core/models';
import { Logo } from '../shared/logo';

@Component({
  selector: 'app-list',
  imports: [RouterLink, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './list.html',
  styleUrl: './list.scss',
})
export class List implements OnInit {
  private readonly data = inject(DataService);
  private readonly router = inject(Router);

  protected readonly levels = RELIGIOUS_LEVELS;
  protected readonly levelLabels = RELIGIOUS_LEVEL_LABELS;
  protected readonly statuses = MARITAL_STATUSES;
  protected readonly maritalLabel = maritalLabel;
  protected readonly formatDate = formatDate;
  protected readonly age = (r: Registration) => (r.birth_date ? ageOn(r.birth_date) : null);

  protected readonly loading = signal(true);
  protected readonly failure = signal<string | null>(null);
  protected readonly shadchanName = signal('');
  protected readonly all = signal<Registration[]>([]);
  protected readonly filters = signal<ListFilters>(EMPTY_FILTERS);
  protected readonly shown = computed(() => filterRegistrations(this.all(), this.filters()));
  protected readonly filtering = computed(() => {
    const f = this.filters();
    return !!(f.text.trim() || f.gender || f.religious_level || f.marital_status || f.completeness || f.ageMin != null || f.ageMax != null);
  });
  protected readonly counts = computed(() => {
    const list = this.all();
    return {
      total: list.length,
      men: list.filter(r => r.gender === 'male').length,
      women: list.filter(r => r.gender === 'female').length,
      partial: list.filter(r => !r.is_complete).length,
    };
  });

  async ngOnInit(): Promise<void> {
    this.shadchanName.set((await this.data.currentShadchan())?.full_name ?? '');
    await this.load();
    void this.data.purgeDeletedPhotos();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.failure.set(null);
    try {
      this.all.set(await this.data.list());
    } catch (err) {
      this.failure.set(err instanceof UserFacingError ? err.message : 'טעינת הרשימה נכשלה.');
    } finally {
      this.loading.set(false);
    }
  }

  protected setText(key: 'text' | 'gender' | 'religious_level' | 'marital_status' | 'completeness', event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.filters.update(f => ({ ...f, [key]: value }));
  }

  protected setAge(key: 'ageMin' | 'ageMax', event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    const n = Number(raw);
    this.filters.update(f => ({ ...f, [key]: raw === '' || !Number.isFinite(n) ? null : n }));
  }

  protected clearFilters(form: HTMLFormElement): void {
    form.reset();
    this.filters.set(EMPTY_FILTERS);
  }

  protected exportCsv(): void {
    const blob = new Blob([toCsv(this.shown())], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `shidduchim-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  protected async signOut(): Promise<void> {
    await this.data.signOut();
    await this.router.navigate(['/admin/login']);
  }
}
