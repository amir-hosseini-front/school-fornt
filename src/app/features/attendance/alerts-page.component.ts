import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { ALERT_REASON_LABELS } from './attendance.models';
import { AttendanceService } from './attendance.service';

@Component({
  selector: 'app-attendance-alerts',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliPipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <h1 class="mb-1 text-xl font-bold">هشدار غیبت و تأخیر</h1>
      <p class="mb-4 text-sm text-slate-500">دانش‌آموزانی که غیبت متوالی یا پرتکرار دارند. آستانه‌ها را تغییر دهید.</p>

      <div class="card mb-4 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div><label class="label" for="al-c">غیبت متوالی (روز)</label><input id="al-c" type="number" min="1" class="input" [ngModel]="consecutive()" (ngModelChange)="consecutive.set($event)" /></div>
        <div><label class="label" for="al-u">غیبت غیرموجه (بار)</label><input id="al-u" type="number" min="1" class="input" [ngModel]="unexcused()" (ngModelChange)="unexcused.set($event)" /></div>
        <div><label class="label" for="al-l">تأخیر (بار)</label><input id="al-l" type="number" min="1" class="input" [ngModel]="late()" (ngModelChange)="late.set($event)" /></div>
        <div><label class="label" for="al-d">در چند روز اخیر</label><input id="al-d" type="number" min="1" class="input" [ngModel]="days()" (ngModelChange)="days.set($event)" /></div>
        <div>
          <label class="label" for="al-k">کلاس</label>
          <select id="al-k" class="input" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event)">
            <option [ngValue]="null">همه</option>
            @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
          </select>
        </div>
        <div class="sm:col-span-2 lg:col-span-5"><button type="button" class="btn btn-primary" [disabled]="loading()" (click)="load()">نمایش</button></div>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[40rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
                <th class="px-4 py-3 text-start font-medium">غیبت متوالی</th>
                <th class="px-4 py-3 text-start font-medium">غیرموجه</th>
                <th class="px-4 py-3 text-start font-medium">تأخیر</th>
                <th class="px-4 py-3 text-start font-medium">آخرین ثبت</th>
                <th class="px-4 py-3 text-start font-medium">دلیل هشدار</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of rows(); track r.student_id) {
                <tr>
                  <td class="px-4 py-3" data-label="دانش‌آموز">
                    @if (canOpen()) { <a [routerLink]="['/students', r.student_id]" class="font-medium hover:text-brand-700 dark:hover:text-brand-400">{{ r.name }}</a> } @else { <span class="font-medium">{{ r.name }}</span> }
                    <span class="block text-xs text-slate-500">{{ r.classroom }}</span>
                  </td>
                  <td class="px-4 py-3" data-label="غیبت متوالی">{{ fa(r.consecutive) }}</td>
                  <td class="px-4 py-3" data-label="غیرموجه">{{ fa(r.unexcused) }}</td>
                  <td class="px-4 py-3" data-label="تأخیر">{{ fa(r.late) }}</td>
                  <td class="px-4 py-3" data-label="آخرین ثبت">{{ r.last_date | jalali }}</td>
                  <td class="px-4 py-3" data-label="دلیل هشدار">
                    <span class="flex flex-wrap gap-1">@for (x of r.reasons; track x) { <span class="badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300">{{ reasonLabels[x] }}</span> }</span>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { با این آستانه‌ها دانش‌آموز پرخطری وجود ندارد. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class AlertsPageComponent implements OnInit {
  private api = inject(AttendanceService);
  private lookups = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  reasonLabels = ALERT_REASON_LABELS;

  consecutive = signal(3);
  unexcused = signal(5);
  late = signal(5);
  days = signal(30);
  classroomId = signal<number | null>(null);
  classrooms = signal<any[]>([]);
  rows = signal<any[]>([]);
  loading = signal(false);

  canOpen(): boolean {
    return this.auth.can('students.view|students.manage');
  }

  ngOnInit(): void {
    this.lookups.all('structure/classrooms').subscribe({ next: (r) => this.classrooms.set(r.data), error: () => {} });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api
      .alerts({ consecutive: this.consecutive(), unexcused: this.unexcused(), late: this.late(), days: this.days(), classroom_id: this.classroomId() })
      .subscribe({
        next: (r) => {
          this.rows.set(r.data);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.toast.error('دریافت هشدارها انجام نشد.');
        },
      });
  }
}
