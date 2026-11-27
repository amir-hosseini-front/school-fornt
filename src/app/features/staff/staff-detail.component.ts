import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { StudentAvatarComponent } from '../students/student-avatar.component';
import { LeavesTableComponent } from './leaves-table.component';
import { StaffFormComponent } from './staff-form.component';
import { EMPLOYMENT_LABELS, STATUS_LABELS, Staff, TYPE_LABELS, staffStatusClass } from './staff.models';
import { StaffService } from './staff.service';
import { AccountTabComponent } from './tabs/account-tab.component';
import { AssignmentsTabComponent } from './tabs/assignments-tab.component';
import { ChildListTabComponent } from './tabs/child-list-tab.component';
import { StaffHistoryTabComponent } from './tabs/staff-history-tab.component';
import { ContractsTabComponent } from './tabs/contracts-tab.component';
import { EvaluationsTabComponent } from './tabs/evaluations-tab.component';
import { QUALIFICATIONS_TAB, RESPONSIBILITIES_TAB, TRAININGS_TAB } from './tabs/staff-tabs.config';

type TabId = 'profile' | 'qualifications' | 'assignments' | 'responsibilities' | 'trainings' | 'leaves' | 'contracts' | 'evaluations' | 'account' | 'history';

@Component({
  selector: 'app-staff-detail',
  standalone: true,
  imports: [
    RouterLink, IconComponent, StudentAvatarComponent, StaffFormComponent, ChildListTabComponent,
    AssignmentsTabComponent, AccountTabComponent, StaffHistoryTabComponent, LeavesTableComponent,
    ContractsTabComponent, EvaluationsTabComponent,
  ],
  template: `
    <div class="mx-auto max-w-4xl">
      <a routerLink="/staff" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← بازگشت به فهرست</a>

      @if (staff(); as s) {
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
              کد {{ s.personnel_code }} · {{ typeLabels[s.staff_type] }}{{ s.job_title ? ' — ' + s.job_title : '' }} · {{ employmentLabels[s.employment_type] }}
            </p>
          </div>
          <span [class]="badge(s.status)">{{ statusLabels[s.status] }}</span>
          @if (canManage) {
            <button type="button" class="btn btn-danger" (click)="remove()"><app-icon name="trash" [size]="18" /> حذف</button>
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
              <div class="card p-5"><app-staff-form [staff]="s" (saved)="onProfileSaved()" /></div>
            }
            @case ('qualifications') { <app-child-list-tab [staff]="s" [config]="qualifications" (changed)="load()" /> }
            @case ('assignments') { <app-assignments-tab [staff]="s" (changed)="load()" /> }
            @case ('responsibilities') { <app-child-list-tab [staff]="s" [config]="responsibilities" (changed)="load()" /> }
            @case ('trainings') { <app-child-list-tab [staff]="s" [config]="trainings" (changed)="load()" /> }
            @case ('leaves') { <app-leaves-table [staffId]="s.id" /> }
            @case ('contracts') { <app-contracts-tab [staff]="s" /> }
            @case ('evaluations') { <app-evaluations-tab [staff]="s" /> }
            @case ('account') { <app-account-tab [staff]="s" (changed)="load()" /> }
            @case ('history') { <app-staff-history-tab [staff]="s" /> }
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
export class StaffDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private svc = inject(StaffService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  typeLabels = TYPE_LABELS;
  employmentLabels = EMPLOYMENT_LABELS;
  statusLabels = STATUS_LABELS;
  badge = staffStatusClass;

  qualifications = QUALIFICATIONS_TAB;
  responsibilities = RESPONSIBILITIES_TAB;
  trainings = TRAININGS_TAB;

  staff = signal<Staff | null>(null);
  loadError = signal('');
  tab = signal<TabId>('profile');

  tabs = computed(() => {
    const list: { id: TabId; label: string }[] = [
      { id: 'profile', label: 'مشخصات' },
      { id: 'qualifications', label: 'مدارک تحصیلی' },
      { id: 'assignments', label: 'تدریس و موظفی' },
      { id: 'responsibilities', label: 'مسئولیت‌ها' },
      { id: 'trainings', label: 'آموزش‌ها' },
      { id: 'leaves', label: 'مرخصی و مأموریت' },
    ];
    if (this.auth.can('payroll.view|payroll.manage')) list.push({ id: 'contracts', label: 'قرارداد و حقوق' });
    if (this.auth.can('staff.evaluate')) list.push({ id: 'evaluations', label: 'ارزیابی عملکرد' });
    list.push({ id: 'account', label: 'حساب کاربری' }, { id: 'history', label: 'تاریخچه تغییرات' });
    return list;
  });

  get canManage(): boolean {
    return this.auth.can('staff.manage');
  }

  private get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.svc.get(this.id).subscribe({
      next: (s) => this.staff.set(s),
      error: (e: HttpErrorResponse) => this.loadError.set(e.status === 404 ? 'این کارمند پیدا نشد.' : 'دریافت اطلاعات انجام نشد.'),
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
    const s = this.staff();
    if (!s || !confirm(`پرونده «${s.full_name}» حذف شود؟ این کار قابل بازگشت نیست.`)) return;
    this.svc.remove(s.id).subscribe({
      next: () => {
        this.toast.success('پرونده حذف شد.');
        this.router.navigateByUrl('/staff');
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'حذف انجام نشد.'),
    });
  }
}
