import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { CardTabComponent } from './tabs/card-tab.component';
import { EnrollmentsTabComponent } from './tabs/enrollments-tab.component';
import { GuardiansTabComponent } from './tabs/guardians-tab.component';
import { HistoryTabComponent } from './tabs/history-tab.component';
import { MedicalTabComponent } from './tabs/medical-tab.component';
import { StudentAttendanceTabComponent } from './tabs/attendance-tab.component';
import { StudentGradesTabComponent } from './tabs/grades-tab.component';
import { StudentAccountTabComponent } from './tabs/account-tab.component';
import { SubjectsTabComponent } from './tabs/subjects-tab.component';
import { StudentAvatarComponent } from './student-avatar.component';
import { StudentFormComponent } from './student-form.component';
import { STATUS_LABELS, Student, statusBadgeClass } from './student.models';
import { StudentService } from './student.service';

type TabId = 'profile' | 'guardians' | 'enrollments' | 'subjects' | 'attendance' | 'grades' | 'account' | 'medical' | 'history' | 'card';

@Component({
  selector: 'app-student-detail',
  standalone: true,
  imports: [
    RouterLink, IconComponent, StudentAvatarComponent, StudentFormComponent,
    GuardiansTabComponent, EnrollmentsTabComponent, SubjectsTabComponent,
    MedicalTabComponent, HistoryTabComponent, CardTabComponent, StudentAttendanceTabComponent, StudentGradesTabComponent, StudentAccountTabComponent,
  ],
  template: `
    <div class="mx-auto max-w-4xl">
      <a routerLink="/students" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← بازگشت به فهرست</a>

      @if (student(); as s) {
        <header class="mt-3 flex flex-wrap items-center gap-4">
          <div class="relative">
            <app-student-avatar [photo]="s.photo_url" [name]="s.full_name" [size]="72" />
            @if (canManage) {
              <label class="btn-icon absolute -bottom-1 -end-1 cursor-pointer border border-slate-300 bg-white shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900" title="تغییر عکس">
                <app-icon name="upload" [size]="16" />
                <span class="sr-only">تغییر عکس</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" (change)="onPhoto($any($event.target).files?.[0] ?? null)" />
              </label>
            }
          </div>
          <div class="min-w-0 flex-1">
            <h1 class="truncate text-xl font-bold">{{ s.full_name }}</h1>
            <p class="mt-1 text-sm text-slate-500">
              کد {{ s.student_code }}
              @if (s.grade) { · {{ s.grade.name }} }
              @if (s.classroom) { · کلاس {{ s.classroom.name }} }
            </p>
          </div>
          <span [class]="badge(s.status)">{{ statusLabels[s.status] }}</span>
          @if (canManage) {
            <button type="button" class="btn btn-danger" (click)="remove()">
              <app-icon name="trash" [size]="18" /> حذف
            </button>
          }
        </header>

        <div class="mt-5 overflow-x-auto border-b border-slate-200 dark:border-slate-800" role="tablist" aria-label="بخش‌های پرونده">
          <div class="flex min-w-max gap-1">
            @for (t of tabs(); track t.id) {
              <button
                type="button" role="tab" [attr.aria-selected]="tab() === t.id"
                class="-mb-px border-b-2 px-4 py-2.5 text-sm font-medium"
                [class]="tab() === t.id
                  ? 'border-brand-600 text-brand-800 dark:border-brand-400 dark:text-brand-300'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'"
                (click)="tab.set(t.id)"
              >{{ t.label }}</button>
            }
          </div>
        </div>

        <section class="mt-5" role="tabpanel">
          @switch (tab()) {
            @case ('profile') {
              @if (canManage) {
                <div class="card p-5"><app-student-form [student]="s" (saved)="onProfileSaved()" /></div>
              } @else {
                <dl class="card grid gap-x-6 gap-y-3 p-5 text-sm sm:grid-cols-2">
                  @for (row of readonlyRows(); track row[0]) {
                    <div><dt class="text-xs text-slate-500">{{ row[0] }}</dt><dd>{{ row[1] || '—' }}</dd></div>
                  }
                </dl>
              }
            }
            @case ('guardians') { <app-guardians-tab [student]="s" (changed)="load()" /> }
            @case ('enrollments') { <app-enrollments-tab [student]="s" (changed)="load()" /> }
            @case ('subjects') { <app-subjects-tab [student]="s" (changed)="load()" /> }
            @case ('account') { <app-student-account-tab [student]="s" /> }
            @case ('grades') { <app-student-grades-tab [student]="s" /> }
            @case ('attendance') { <app-student-attendance-tab [student]="s" /> }
            @case ('medical') { <app-medical-tab [student]="s" /> }
            @case ('history') { <app-history-tab [student]="s" /> }
            @case ('card') { <app-card-tab [student]="s" /> }
          }
        </section>
      } @else if (loadError()) {
        <p class="card mt-4 p-6 text-center text-slate-500">{{ loadError() }}</p>
      } @else {
        <p class="mt-6 text-center text-slate-500">در حال بارگذاری…</p>
      }
    </div>
  `,
})
export class StudentDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private svc = inject(StudentService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  statusLabels = STATUS_LABELS;
  badge = statusBadgeClass;

  student = signal<Student | null>(null);
  loadError = signal('');
  tab = signal<TabId>('profile');

  get canManage(): boolean {
    return this.auth.can('students.manage');
  }

  tabs = computed(() => {
    const list: { id: TabId; label: string }[] = [
      { id: 'profile', label: 'مشخصات' },
      { id: 'guardians', label: 'اولیا' },
      { id: 'enrollments', label: 'سوابق تحصیلی' },
      { id: 'subjects', label: 'درس‌های انتخابی' },
    ];
    if (this.auth.can('grades.view|grades.record|grades.approve|grades.manage')) list.push({ id: 'grades', label: 'نمرات' });
    if (this.auth.can('attendance.view|attendance.record|attendance.manage')) list.push({ id: 'attendance', label: 'حضور و غیاب' });
    if (this.auth.can('students.medical')) list.push({ id: 'medical', label: 'پزشکی' });
    if (this.auth.can('students.manage')) list.push({ id: 'account', label: 'حساب کاربری' });
    list.push({ id: 'history', label: 'تاریخچه تغییرات' }, { id: 'card', label: 'کارت دانش‌آموزی' });
    return list;
  });

  private get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.svc.get(this.id).subscribe({
      next: (s) => this.student.set(s),
      error: (e: HttpErrorResponse) => this.loadError.set(e.status === 404 ? 'این دانش‌آموز پیدا نشد.' : 'دریافت اطلاعات انجام نشد.'),
    });
  }

  onProfileSaved(): void {
    this.toast.success('تغییرات ذخیره شد.');
    this.load();
  }

  onPhoto(file: File | null): void {
    if (!file) return;
    this.svc.uploadPhoto(this.id, file).subscribe({
      next: () => {
        this.toast.success('عکس به‌روزرسانی شد.');
        this.load();
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.errors?.photo?.[0] ?? 'آپلود عکس انجام نشد.'),
    });
  }

  remove(): void {
    const s = this.student();
    if (!s || !confirm(`پرونده «${s.full_name}» حذف شود؟ این کار قابل بازگشت نیست.`)) return;
    this.svc.remove(s.id).subscribe({
      next: () => {
        this.toast.success('پرونده حذف شد.');
        this.router.navigateByUrl('/students');
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'حذف انجام نشد.'),
    });
  }

  readonlyRows(): [string, string | null][] {
    const s = this.student()!;
    return [
      ['نام پدر', s.father_name], ['کد ملی', s.national_id], ['شماره پرونده', s.file_number],
      ['موبایل', s.mobile], ['تلفن', s.phone], ['محل تولد', s.birth_place],
      ['رشته', s.field_of_study], ['نشانی', s.address],
    ];
  }
}
