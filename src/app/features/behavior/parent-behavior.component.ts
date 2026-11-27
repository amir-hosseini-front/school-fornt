import { Component, effect, inject, signal } from '@angular/core';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { ChildPickerComponent } from '../portal/child-picker.component';
import { PortalStore } from '../portal/portal.store';
import { MyBehavior, PLAN_STATUS_LABELS, behaviorBadge } from './behavior.models';
import { BehaviorService } from './behavior.service';

/** پنل والدین: وضعیت رفتاری و برنامه‌های اصلاح رفتار فرزند */
@Component({
  selector: 'app-parent-behavior',
  standalone: true,
  imports: [JalaliPipe, ChildPickerComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">وضعیت رفتاری</h1>
          <p class="mt-1 text-sm text-slate-500">تشویق‌ها، تذکرها و برنامه‌های پیگیری</p>
        </div>
        <app-child-picker />
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (data(); as d) {
        <div class="mb-4 grid grid-cols-3 gap-3">
          <div class="card p-4">
            <p class="text-xs text-slate-500">تشویق</p>
            <p class="mt-1 text-2xl font-bold text-brand-700 dark:text-brand-400">{{ fa(d.totals.praise) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">تذکر / تخلف</p>
            <p class="mt-1 text-2xl font-bold text-amber-600">{{ fa(d.totals.warnings) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">امتیاز رفتار</p>
            <p class="mt-1 text-2xl font-bold" [class.text-red-600]="d.totals.points < 0">{{ fa(d.totals.points) }}</p>
          </div>
        </div>

        <section class="card mb-4 p-4">
          <h2 class="mb-3 font-bold">رویدادهای اخیر</h2>
          <ul class="space-y-2">
            @for (r of d.records; track r.id) {
              <li class="flex items-start justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                <div class="min-w-0">
                  <p class="text-sm font-medium">{{ r.title }}</p>
                  @if (r.description) { <p class="mt-1 text-xs text-slate-500">{{ r.description }}</p> }
                  <p class="mt-1 text-xs text-slate-400">{{ r.occurred_on | jalali }}</p>
                </div>
                <div class="text-end">
                  <span [class]="badge(r.kind)">{{ kindLabel(r.kind) }}</span>
                  <p class="mt-1 text-sm font-bold" [class.text-red-600]="r.points < 0">{{ fa(r.points) }}</p>
                </div>
              </li>
            } @empty {
              <li class="text-sm text-slate-500">رویدادی برای نمایش نیست.</li>
            }
          </ul>
        </section>

        <section class="card p-4">
          <h2 class="mb-3 font-bold">برنامه‌های اصلاح رفتار</h2>
          @for (p of d.plans; track p.id) {
            <div class="mb-3 rounded-lg border border-slate-100 p-3 dark:border-slate-800">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="font-medium">{{ p.title }}</p>
                <span class="badge">{{ planLabels[p.status] }}</span>
              </div>
              <div class="mt-2 h-2 overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                <div class="h-full rounded bg-brand-600" [style.width.%]="p.progress"></div>
              </div>
              <ul class="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                @for (g of p.goals; track g.id) {
                  <li>{{ g.title }} — {{ fa(g.progress) }}٪</li>
                }
              </ul>
            </div>
          } @empty {
            <p class="text-sm text-slate-500">برنامه‌ای برای این دانش‌آموز ثبت نشده است.</p>
          }
        </section>
      }
    </div>
  `,
})
export class ParentBehaviorComponent {
  store = inject(PortalStore);
  private api = inject(BehaviorService);
  private toast = inject(ToastService);

  fa = faDigits;
  badge = behaviorBadge;
  planLabels = PLAN_STATUS_LABELS;

  data = signal<MyBehavior | null>(null);
  loading = signal(true);

  constructor() {
    effect(() => {
      const id = this.store.current()?.id;
      if (id) this.load(id);
    });
    this.store.load();
  }

  kindLabel(kind: string): string {
    return { praise: 'تشویق', warning: 'تذکر', violation: 'تخلف', note: 'یادداشت' }[kind] ?? kind;
  }

  private load(studentId: number): void {
    this.loading.set(true);
    this.api.my(studentId).subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.error('دریافت وضعیت رفتاری انجام نشد.'); },
    });
  }
}
