import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { MODE_LABELS, MyExamItem, stateLabel } from './exams.models';
import { ExamsService } from './exams.service';

@Component({
  selector: 'app-my-exams',
  standalone: true,
  imports: [RouterLink, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-4xl">
      <h1 class="mb-4 text-xl font-bold">آزمون‌های من</h1>

      @if (loading()) {
        <p class="py-12 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (!items().length) {
        <p class="card px-4 py-12 text-center text-slate-500">فعلاً آزمونی برای شما تعریف نشده است.</p>
      } @else {
        @for (g of groups(); track g.title) {
          @if (g.items.length) {
            <h2 class="mb-2 mt-6 text-sm font-bold text-slate-600 dark:text-slate-400">{{ g.title }}</h2>
            <ul class="grid gap-3 sm:grid-cols-2">
              @for (e of g.items; track e.id) {
                <li>
                  <a [routerLink]="['/my-exams', e.id]" class="card block p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <span class="block font-bold">{{ e.title }}</span>
                    <span class="block text-sm text-slate-600 dark:text-slate-400">{{ e.subject }}@if (e.teacher) { — {{ e.teacher }} }</span>
                    <span class="mt-2 flex flex-wrap gap-2 text-xs">
                      <span class="badge">{{ modes[e.mode] }}</span>
                      <span class="badge">{{ state(e) }}</span>
                      @if (e.duration_minutes) { <span class="badge">{{ fa(e.duration_minutes) }} دقیقه</span> }
                      @if (e.questions_count) { <span class="badge">{{ fa(e.questions_count) }} سؤال</span> }
                    </span>
                    @if (e.starts_at) { <span class="mt-2 block text-xs text-slate-500">از {{ e.starts_at | jalaliTime }}@if (e.ends_at) { تا {{ e.ends_at | jalaliTime }} }</span> }
                    @if (e.best_score !== null) { <span class="mt-1 block text-sm">بهترین نمره: {{ fa(e.best_score) }} از {{ fa(e.total_points) }}</span> }
                    @else if (e.has_pending_result) { <span class="mt-1 block text-xs text-slate-500">نتیجه هنوز اعلام نشده است.</span> }
                  </a>
                </li>
              }
            </ul>
          }
        }
      }
    </div>
  `,
})
export class MyExamsComponent implements OnInit {
  private api = inject(ExamsService);
  private toast = inject(ToastService);

  fa = faDigits;
  modes = MODE_LABELS;
  items = signal<MyExamItem[]>([]);
  loading = signal(true);

  groups = computed(() => {
    const all = this.items();
    return [
      { title: 'در دسترس', items: all.filter((e) => e.running_attempt_id || (e.window === 'open' && e.can_start)) },
      { title: 'به‌زودی', items: all.filter((e) => !e.running_attempt_id && e.window === 'upcoming') },
      { title: 'پایان‌یافته یا بسته', items: all.filter((e) => !e.running_attempt_id && (e.window === 'closed' || (e.window === 'open' && !e.can_start))) },
    ];
  });

  ngOnInit(): void {
    this.api.myList().subscribe({
      next: (r) => {
        this.items.set(r.data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت فهرست آزمون‌ها انجام نشد.');
      },
    });
  }

  state(e: MyExamItem): string {
    return stateLabel(e.window, !!e.running_attempt_id);
  }
}
