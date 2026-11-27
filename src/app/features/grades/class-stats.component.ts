import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { BarChartComponent } from '../../shared/charts.component';
import { faDigits } from '../../shared/jalali';
import { GradesService } from './grades.service';

@Component({
  selector: 'app-class-stats',
  standalone: true,
  imports: [FormsModule, RouterLink, BarChartComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <h1 class="mb-4 text-xl font-bold">تحلیل نمرات کلاس</h1>

      <div class="card mb-4 grid gap-4 p-4 sm:grid-cols-4">
        <div>
          <label class="label" for="cs-class">کلاس</label>
          <select id="cs-class" class="input" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event)">
            <option [ngValue]="null">انتخاب کنید</option>
            @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
          </select>
        </div>
        <div>
          <label class="label" for="cs-term">ترم</label>
          <select id="cs-term" class="input" [ngModel]="termId()" (ngModelChange)="termId.set($event)">
            <option [ngValue]="null">انتخاب کنید</option>
            @for (t of terms(); track t.id) { <option [ngValue]="t.id">{{ t.academic_year?.title }} — {{ t.title }}</option> }
          </select>
        </div>
        <div>
          <label class="label" for="cs-subject">درس</label>
          <select id="cs-subject" class="input" [ngModel]="subjectId()" (ngModelChange)="subjectId.set($event)">
            <option [ngValue]="null">معدل کل دروس</option>
            @for (s of subjects(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
          </select>
        </div>
        <div class="flex items-end"><button type="button" class="btn btn-primary w-full" [disabled]="!classroomId() || !termId() || loading()" (click)="load()">نمایش</button></div>
      </div>

      @if (error()) { <p class="field-error mb-3" role="alert">{{ error() }}</p> }

      @if (stats(); as s) {
        <div class="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div class="card p-3"><p class="text-xs text-slate-500">میانگین کلاس</p><p class="text-xl font-bold">{{ s.average === null ? '—' : fa(s.average) }}</p></div>
          <div class="card p-3"><p class="text-xs text-slate-500">بیشترین / کمترین</p><p class="text-xl font-bold">{{ s.highest === null ? '—' : fa(s.highest) + ' / ' + fa(s.lowest) }}</p></div>
          <div class="card p-3"><p class="text-xs text-slate-500">درصد قبولی</p><p class="text-xl font-bold">{{ s.pass_rate === null ? '—' : fa(s.pass_rate) + '٪' }}</p></div>
          <div class="card p-3"><p class="text-xs text-slate-500">دانش‌آموز دارای نمره</p><p class="text-xl font-bold">{{ fa(s.count) }}</p></div>
        </div>

        <section class="card mb-4 p-4" aria-labelledby="dist-h">
          <h2 id="dist-h" class="mb-2 font-bold">توزیع نمرات</h2>
          <app-bar-chart [values]="s.distribution" [labels]="bucketLabels(s.scheme.max)" />
        </section>

        <div class="card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="rtable w-full min-w-[28rem] text-sm">
              <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <tr><th class="px-4 py-3 text-start font-medium">رتبه</th><th class="px-4 py-3 text-start font-medium">دانش‌آموز</th><th class="px-4 py-3 text-start font-medium">{{ subjectId() ? 'نمره درس' : 'معدل' }}</th></tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (r of s.students; track r.student_id) {
                  <tr>
                    <td class="px-4 py-3" data-label="رتبه">{{ r.rank ? fa(r.rank) : '—' }}</td>
                    <td class="px-4 py-3" data-label="دانش‌آموز">@if (canOpen()) { <a [routerLink]="['/students', r.student_id]" class="font-medium hover:text-brand-700 dark:hover:text-brand-400">{{ r.name }}</a> } @else { {{ r.name }} }</td>
                    <td class="px-4 py-3 font-bold" data-label="نمره">
                      @if (r.value === null) { — } @else { <span [class]="r.value < s.scheme.pass ? 'text-red-700 dark:text-red-400' : ''">{{ fa(r.value) }}</span> }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      @if (alerts(); as a) {
        <section class="mt-6" aria-labelledby="al-h">
          <h2 id="al-h" class="mb-1 text-lg font-bold">افت تحصیلی</h2>
          <p class="mb-3 text-sm text-slate-500">دانش‌آموزانی که معدلشان نسبت به ترم قبل حداقل {{ fa(dropPercent()) }}٪ از سقف نمره کاهش یافته یا زیر حد نصاب است.
            <label class="ms-2 inline-flex items-center gap-1">حداقل افت (٪) <input type="number" min="1" max="100" class="input w-20 py-1" [ngModel]="dropPercent()" (ngModelChange)="dropPercent.set($event)" name="drop" /></label>
            <button type="button" class="btn btn-secondary ms-1 px-2 py-1" (click)="loadAlerts()">به‌روزرسانی</button></p>
          <div class="card divide-y divide-slate-100 text-sm dark:divide-slate-800">
            @for (d of a.decline; track d.student_id) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-3">
                <span class="font-medium">{{ d.name }} <span class="text-xs font-normal text-slate-500">({{ d.code }})</span></span>
                <span class="flex flex-wrap items-center gap-2 text-xs">
                  @if (d.previous !== null) { <span>قبلی {{ fa(d.previous) }}</span> } <span>فعلی {{ fa(d.current) }}</span>
                  @if (d.drop_percent > 0) { <span class="badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300">افت {{ fa(d.drop_percent) }}٪</span> }
                  @if (d.below_pass) { <span class="badge bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">زیر حد نصاب</span> }
                </span>
              </div>
            } @empty {
              <p class="p-4 text-slate-500">افت تحصیلی گزارش نشده است.</p>
            }
          </div>

          <h2 class="mb-2 mt-5 text-lg font-bold">آزمون‌های جبرانی در انتظار</h2>
          <div class="card divide-y divide-slate-100 text-sm dark:divide-slate-800">
            @for (m of a.makeups; track $index) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-3"><span class="font-medium">{{ m.name }}</span><a [routerLink]="['/grades/exams', m.exam_id]" class="text-brand-700 hover:underline dark:text-brand-400">{{ m.title }}</a></div>
            } @empty {
              <p class="p-4 text-slate-500">آزمون جبرانی در انتظاری نیست.</p>
            }
          </div>
        </section>
      }
    </div>
  `,
})
export class ClassStatsComponent implements OnInit {
  private api = inject(GradesService);
  private lookups = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  classrooms = signal<any[]>([]);
  terms = signal<any[]>([]);
  subjects = signal<any[]>([]);
  classroomId = signal<number | null>(null);
  termId = signal<number | null>(null);
  subjectId = signal<number | null>(null);
  dropPercent = signal(10);
  stats = signal<any | null>(null);
  alerts = signal<{ decline: any[]; makeups: any[] } | null>(null);
  loading = signal(false);
  error = signal('');

  canOpen(): boolean {
    return this.auth.can('students.view|students.manage');
  }

  ngOnInit(): void {
    this.lookups.all('structure/classrooms').subscribe({ next: (r) => this.classrooms.set(r.data), error: () => {} });
    this.lookups.all('structure/terms').subscribe({ next: (r) => this.terms.set(r.data), error: () => {} });
    this.lookups.all('structure/subjects').subscribe({ next: (r) => this.subjects.set(r.data), error: () => {} });
  }

  bucketLabels(max: number): string[] {
    return Array.from({ length: 5 }, (_, i) => `${faDigits(Math.round((max * i) / 5 * 10) / 10)}–${faDigits(Math.round((max * (i + 1)) / 5 * 10) / 10)}`);
  }

  load(): void {
    this.error.set('');
    this.loading.set(true);
    this.api.classStats({ classroom_id: this.classroomId(), term_id: this.termId(), subject_id: this.subjectId() }).subscribe({
      next: (r) => {
        this.stats.set(r);
        this.loading.set(false);
        this.loadAlerts();
      },
      error: (e) => {
        this.loading.set(false);
        this.stats.set(null);
        this.error.set(e.error?.message ?? 'دریافت گزارش انجام نشد.');
      },
    });
  }

  loadAlerts(): void {
    const c = this.classroomId();
    if (!c) return;
    this.api.alerts(c, this.dropPercent()).subscribe({ next: (a) => this.alerts.set(a), error: () => this.toast.error('دریافت هشدارها انجام نشد.') });
  }
}
