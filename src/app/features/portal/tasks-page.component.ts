import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { ChildPickerComponent } from './child-picker.component';
import { TASK_STATE_LABELS, TasksPayload, statusBadge } from './portal.models';
import { PortalService } from './portal.service';
import { PortalStore } from './portal.store';

/** تکالیف و آزمون‌های آنلاین دانش‌آموز */
@Component({
  selector: 'app-portal-tasks',
  standalone: true,
  imports: [RouterLink, JalaliTimePipe, ChildPickerComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">تکالیف و آزمون‌ها</h1>
          <p class="mt-1 text-sm text-slate-500">تکالیف در جریان و آزمون‌های آنلاین پیش‌رو</p>
        </div>
        <app-child-picker />
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (data(); as d) {
        <section class="mb-5">
          <h2 class="mb-2 text-sm font-bold text-slate-600 dark:text-slate-400">آزمون‌های آنلاین</h2>
          <ul class="space-y-2">
            @for (e of d.exams; track e.id) {
              <li class="card flex flex-wrap items-center justify-between gap-2 p-4">
                <div class="min-w-0">
                  <p class="font-bold">{{ e.title }}</p>
                  <p class="mt-1 text-xs text-slate-500">{{ e.subject }} · {{ e.teacher }} · شروع: {{ e.starts_at | jalaliTime }}</p>
                </div>
                <div class="flex items-center gap-2">
                  @if (e.duration_minutes) { <span class="badge">{{ fa(e.duration_minutes) }} دقیقه</span> }
                  @if (isStudent()) { <a [routerLink]="['/my-exams']" class="btn btn-secondary">ورود به آزمون‌ها</a> }
                </div>
              </li>
            } @empty {
              <li class="card p-6 text-center text-sm text-slate-500">آزمون آنلاین پیش‌رویی نیست.</li>
            }
          </ul>
        </section>

        <section>
          <h2 class="mb-2 text-sm font-bold text-slate-600 dark:text-slate-400">تکالیف</h2>
          <ul class="space-y-2">
            @for (h of d.homework; track h.id) {
              <li class="card p-4">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div class="min-w-0">
                    <p class="font-bold">{{ h.title }}</p>
                    <p class="mt-1 text-xs text-slate-500">{{ h.subject }} · {{ h.teacher }} · مهلت: {{ h.due_at | jalaliTime }}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <span [class]="badge(h.state)">{{ labels[h.state] || h.state }}</span>
                    @if (h.score !== null) { <span class="text-sm font-bold">{{ fa(h.score) }}@if (h.max_score) { از {{ fa(h.max_score) }} }</span> }
                    @if (isStudent()) { <a [routerLink]="['/my/homework']" class="btn btn-ghost px-2 py-1">مشاهده</a> }
                  </div>
                </div>
              </li>
            } @empty {
              <li class="card p-6 text-center text-sm text-slate-500">تکلیفی ثبت نشده است.</li>
            }
          </ul>
        </section>
      }
    </div>
  `,
})
export class PortalTasksComponent {
  store = inject(PortalStore);
  private api = inject(PortalService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  fa = faDigits;
  badge = statusBadge;
  labels = TASK_STATE_LABELS;

  data = signal<TasksPayload | null>(null);
  loading = signal(true);

  constructor() {
    effect(() => {
      const id = this.store.current()?.id;
      if (id) this.load(id);
    });
    this.store.load();
  }

  isStudent(): boolean {
    return this.auth.can('homework.submit');
  }

  private load(id: number): void {
    this.loading.set(true);
    this.api.tasks(id).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت تکالیف انجام نشد.');
      },
    });
  }
}
