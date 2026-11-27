import { Component, effect, inject, signal } from '@angular/core';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { ChildPickerComponent } from './child-picker.component';
import { GradesPayload, statusBadge } from './portal.models';
import { PortalService } from './portal.service';
import { PortalStore } from './portal.store';

/** نمرات، میانگین دروس و کارنامه‌های صادرشده */
@Component({
  selector: 'app-portal-grades',
  standalone: true,
  imports: [JalaliPipe, ChildPickerComponent],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">نمرات و کارنامه</h1>
          <p class="mt-1 text-sm text-slate-500">نمرات تأییدشده و میانگین هر درس</p>
        </div>
        <app-child-picker />
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (data(); as d) {
        <div class="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div class="card p-4">
            <p class="text-xs text-slate-500">معدل کل</p>
            <p class="mt-1 text-2xl font-bold">{{ d.gpa !== null ? fa(d.gpa) : '—' }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">تعداد نمرات</p>
            <p class="mt-1 text-2xl font-bold">{{ fa(d.exams.length) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">کارنامه‌ها</p>
            <p class="mt-1 text-2xl font-bold">{{ fa(d.report_cards.length) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-slate-500">کلاس</p>
            <p class="mt-1 text-lg font-bold">{{ d.student.classroom || '—' }}</p>
          </div>
        </div>

        <div class="mb-4 grid gap-4 lg:grid-cols-3">
          <div class="card p-4">
            <h2 class="mb-3 font-bold">میانگین دروس</h2>
            <ul class="space-y-2">
              @for (s of d.by_subject; track s.subject) {
                <li>
                  <div class="mb-1 flex items-center justify-between text-sm">
                    <span>{{ s.subject }}</span>
                    <span class="font-bold">{{ fa(s.average) }}</span>
                  </div>
                  <div class="h-2 overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                    <div class="h-full rounded bg-brand-600" [style.width.%]="(s.average / 20) * 100"></div>
                  </div>
                </li>
              } @empty {
                <li class="text-sm text-slate-500">نمره‌ای ثبت نشده است.</li>
              }
            </ul>
          </div>

          <div class="card p-4 lg:col-span-2">
            <h2 class="mb-3 font-bold">کارنامه‌های صادرشده</h2>
            <ul class="space-y-2">
              @for (c of d.report_cards; track c.id) {
                <li class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                  <div>
                    <p class="text-sm font-medium">{{ c.kind === 'midterm' ? 'کارنامه میان‌ترم' : 'کارنامه پایان‌ترم' }}</p>
                    <p class="text-xs text-slate-500">{{ c.issued_at | jalali }}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    @if (c.is_current) { <span class="badge badge-ok">نسخه فعلی</span> }
                    @if (c.average !== null) { <span class="text-sm font-bold">معدل {{ fa(c.average) }}</span> }
                  </div>
                </li>
              } @empty {
                <li class="text-sm text-slate-500">کارنامه‌ای صادر نشده است.</li>
              }
            </ul>
          </div>
        </div>

        <div class="card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="rtable w-full min-w-[42rem] text-sm">
              <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th class="px-4 py-3 text-start font-medium">درس</th>
                  <th class="px-4 py-3 text-start font-medium">عنوان ارزشیابی</th>
                  <th class="px-4 py-3 text-start font-medium">تاریخ</th>
                  <th class="px-4 py-3 text-start font-medium">نمره</th>
                  <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (e of d.exams; track e.score_id) {
                  <tr>
                    <td class="px-4 py-3" data-label="درس">{{ e.subject }}</td>
                    <td class="px-4 py-3" data-label="عنوان">
                      {{ e.title }}
                      @if (e.assessment_type) { <span class="badge ms-1">{{ e.assessment_type }}</span> }
                    </td>
                    <td class="px-4 py-3 text-slate-500" data-label="تاریخ">{{ e.date | jalali }}</td>
                    <td class="px-4 py-3 font-bold" data-label="نمره">
                      {{ e.score !== null ? fa(e.score) + ' از ' + fa(e.max_score) : '—' }}
                      @if (e.normalized !== null && e.max_score !== 20) { <span class="text-xs font-normal text-slate-500">({{ fa(e.normalized) }})</span> }
                    </td>
                    <td class="px-4 py-3" data-label="وضعیت">
                      <span [class]="badge(e.status)">{{ e.status === 'scored' ? 'ثبت شده' : e.status === 'absent_excused' ? 'غیبت موجه' : e.status === 'absent_unexcused' ? 'غیبت غیرموجه' : 'معاف' }}</span>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="5" class="px-4 py-10 text-center text-slate-500">نمره‌ای برای نمایش نیست.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      } @else {
        <p class="card p-10 text-center text-slate-500">دانش‌آموزی انتخاب نشده است.</p>
      }
    </div>
  `,
})
export class PortalGradesComponent {
  store = inject(PortalStore);
  private api = inject(PortalService);
  private toast = inject(ToastService);

  fa = faDigits;
  badge = statusBadge;

  data = signal<GradesPayload | null>(null);
  loading = signal(true);

  constructor() {
    effect(() => {
      const id = this.store.current()?.id;
      if (id) this.load(id);
    });
    this.store.load();
  }

  private load(id: number): void {
    this.loading.set(true);
    this.api.grades(id).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت نمرات انجام نشد.');
      },
    });
  }
}
