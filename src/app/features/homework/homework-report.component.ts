import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { faDigits } from '../../shared/jalali';
import { HomeworkService } from './homework.service';

@Component({
  selector: 'app-homework-report',
  standalone: true,
  imports: [FormsModule, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <h1 class="mb-1 text-xl font-bold">گزارش انجام تکالیف</h1>
      <p class="mb-4 text-sm text-slate-500">فقط تکالیفی که مهلتشان گذشته حساب می‌شوند. برای گزارش یک ترم، بازه همان ترم را بدهید.</p>

      <div class="card mb-4 grid gap-4 p-4 sm:grid-cols-3">
        <div>
          <label class="label" for="hr-class">کلاس</label>
          <select id="hr-class" class="input" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event)">
            <option [ngValue]="null">انتخاب کنید</option>
            @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
          </select>
        </div>
        <div><span class="label">از تاریخ</span><app-jalali-date-input name="from" [ngModel]="from()" (ngModelChange)="from.set($event)" /></div>
        <div><span class="label">تا تاریخ</span><app-jalali-date-input name="to" [ngModel]="to()" (ngModelChange)="to.set($event)" /></div>
        <div><label class="label" for="hr-min">«عقب‌افتاده» اگر درصد انجام کمتر از</label><input id="hr-min" type="number" min="1" max="100" class="input" [ngModel]="minPercent()" (ngModelChange)="minPercent.set($event)" name="min" /></div>
        <div><label class="label" for="hr-miss">یا تحویل‌نشده‌ها حداقل</label><input id="hr-miss" type="number" min="1" class="input" [ngModel]="maxMissing()" (ngModelChange)="maxMissing.set($event)" name="miss" /></div>
        <div class="flex items-end"><button type="button" class="btn btn-primary w-full" [disabled]="!classroomId() || loading()" (click)="load()">نمایش گزارش</button></div>
      </div>

      @if (error()) { <p class="field-error mb-3" role="alert">{{ error() }}</p> }

      @if (rows().length || loaded()) {
        <p class="mb-2 text-sm text-slate-500">{{ fa(count()) }} تکلیف در این بازه بررسی شد.</p>
        <div class="card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="rtable w-full min-w-[40rem] text-sm">
              <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th><th class="px-4 py-3 text-start font-medium">محول‌شده</th><th class="px-4 py-3 text-start font-medium">تحویل‌شده</th>
                  <th class="px-4 py-3 text-start font-medium">تحویل‌نشده</th><th class="px-4 py-3 text-start font-medium">با تأخیر</th><th class="px-4 py-3 text-start font-medium">میانگین نمره</th><th class="px-4 py-3 text-start font-medium">درصد انجام</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (r of rows(); track r.student_id) {
                  <tr [class.bg-red-50]="r.behind" [class.dark:bg-red-950/20]="r.behind">
                    <td class="px-4 py-3 font-medium" data-label="دانش‌آموز">{{ r.name }} @if (r.behind) { <span class="badge ms-1 bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300">عقب‌افتاده</span> }</td>
                    <td class="px-4 py-3" data-label="محول‌شده">{{ fa(r.assigned) }}</td>
                    <td class="px-4 py-3" data-label="تحویل‌شده">{{ fa(r.submitted) }}</td>
                    <td class="px-4 py-3" data-label="تحویل‌نشده">{{ fa(r.missing) }}</td>
                    <td class="px-4 py-3" data-label="با تأخیر">{{ fa(r.late) }}</td>
                    <td class="px-4 py-3" data-label="میانگین نمره">{{ r.average_score_percent === null ? '—' : fa(r.average_score_percent) + '٪' }}</td>
                    <td class="px-4 py-3 font-bold" data-label="درصد انجام">{{ r.percent === null ? '—' : fa(r.percent) + '٪' }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="7" class="px-4 py-10 text-center text-slate-500">داده‌ای در این بازه نیست.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
})
export class HomeworkReportComponent implements OnInit {
  private api = inject(HomeworkService);
  private lookups = inject(ApiService);
  private toast = inject(ToastService);

  fa = faDigits;
  classrooms = signal<any[]>([]);
  classroomId = signal<number | null>(null);
  from = signal<string | null>(null);
  to = signal<string | null>(null);
  minPercent = signal(60);
  maxMissing = signal(3);
  rows = signal<any[]>([]);
  count = signal(0);
  loaded = signal(false);
  loading = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.lookups.all('structure/classrooms').subscribe({ next: (r) => this.classrooms.set(r.data), error: () => {} });
  }

  load(): void {
    this.error.set('');
    this.loading.set(true);
    this.api
      .completion({ classroom_id: this.classroomId(), from: this.from(), to: this.to(), min_percent: this.minPercent(), max_missing: this.maxMissing() })
      .subscribe({
        next: (r) => {
          this.rows.set(r.data);
          this.count.set(r.homework_count);
          this.loaded.set(true);
          this.loading.set(false);
        },
        error: (e) => {
          this.loading.set(false);
          this.error.set(e.error?.message ?? 'دریافت گزارش انجام نشد.');
          this.toast.error('دریافت گزارش انجام نشد.');
        },
      });
  }
}
