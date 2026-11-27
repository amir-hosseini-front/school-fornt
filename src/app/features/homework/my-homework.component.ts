import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { HwState, MyItem, STATE_LABELS, stateClass } from './homework.models';
import { HomeworkService } from './homework.service';

type Filter = 'pending' | 'overdue' | 'done' | 'all';

/** تقویم و فهرست تکالیف دانش‌آموز (به‌تفکیک روز سررسید) */
@Component({
  selector: 'app-my-homework',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-3xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 class="text-xl font-bold">تکالیف من</h1>
          @if (summary(); as s) { <p class="mt-1 text-sm text-slate-500">{{ fa(s.pending) }} تکلیف در انتظار انجام یا اصلاح</p> }
        </div>
      </div>

      <div class="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800" role="tablist">
        <div class="flex min-w-max gap-1">
          @for (t of tabs; track t.id) {
            <button type="button" role="tab" [attr.aria-selected]="filter() === t.id"
              class="-mb-px border-b-2 px-4 py-2.5 text-sm font-medium"
              [class]="filter() === t.id ? 'border-brand-600 text-brand-800 dark:border-brand-400 dark:text-brand-300' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'"
              (click)="filter.set(t.id)">{{ t.label }} <span class="text-xs">({{ fa(count(t.id)) }})</span></button>
          }
        </div>
      </div>

      @for (g of groups(); track g.key) {
        <section class="mb-5" [attr.aria-label]="g.label">
          <h2 class="mb-2 text-sm font-bold text-slate-600 dark:text-slate-400">{{ g.label }}</h2>
          <ul class="space-y-2">
            @for (h of g.items; track h.id) {
              <li>
                <a [routerLink]="['/my/homework', h.id]" class="card block p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <div class="min-w-0">
                      <p class="font-bold">{{ h.title }} @if (h.kind === 'quiz') { <span class="badge ms-1">چندگزینه‌ای</span> }</p>
                      <p class="mt-1 text-xs text-slate-500">{{ h.subject }} · {{ h.teacher }} · مهلت: {{ h.due_at | jalaliTime }}</p>
                    </div>
                    <span class="flex flex-col items-end gap-1">
                      <span [class]="badge(h.state)">{{ labels[h.state] }}</span>
                      @if (h.score !== null) { <span class="text-xs font-bold">نمره {{ fa(h.score) }}@if (h.max_score) { از {{ fa(h.max_score) }} }</span> }
                      @if (h.is_late) { <span class="text-xs text-amber-700 dark:text-amber-400">با تأخیر</span> }
                    </span>
                  </div>
                </a>
              </li>
            }
          </ul>
        </section>
      } @empty {
        <p class="card p-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { تکلیفی در این بخش نیست. }</p>
      }
    </div>
  `,
})
export class MyHomeworkComponent implements OnInit {
  private api = inject(HomeworkService);
  private toast = inject(ToastService);

  fa = faDigits;
  labels = STATE_LABELS;
  badge = stateClass;
  tabs: { id: Filter; label: string }[] = [
    { id: 'pending', label: 'در انتظار' },
    { id: 'overdue', label: 'عقب‌افتاده' },
    { id: 'done', label: 'تحویل‌شده' },
    { id: 'all', label: 'همه' },
  ];

  items = signal<MyItem[]>([]);
  summary = signal<{ pending: number; total: number } | null>(null);
  loading = signal(true);
  filter = signal<Filter>('pending');

  private dayFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  visible = computed(() => this.items().filter((h) => this.match(h.state, this.filter())));

  groups = computed(() => {
    const map = new Map<string, { key: string; label: string; items: MyItem[] }>();
    for (const h of this.visible()) {
      const d = new Date(h.due_at);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!map.has(key)) map.set(key, { key, label: this.dayFmt.format(d), items: [] });
      map.get(key)!.items.push(h);
    }
    return [...map.values()];
  });

  ngOnInit(): void {
    this.api.myList().subscribe({
      next: (r) => {
        this.items.set(r.data);
        this.summary.set(r.summary);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت تکالیف انجام نشد.');
      },
    });
  }

  count(f: Filter): number {
    return this.items().filter((h) => this.match(h.state, f)).length;
  }

  private match(state: HwState, f: Filter): boolean {
    switch (f) {
      case 'pending':
        return state === 'not_done' || state === 'needs_revision';
      case 'overdue':
        return state === 'overdue';
      case 'done':
        return state === 'submitted' || state === 'reviewed';
      default:
        return true;
    }
  }
}
