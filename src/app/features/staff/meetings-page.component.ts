import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { FieldDef } from '../../shared/crud.types';
import { DynamicFormComponent } from '../../shared/dynamic-form.component';
import { IconComponent } from '../../shared/icon.component';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { MEETING_STATUS_LABELS, MEETING_STATUS_OPTIONS, Meeting } from './staff.models';
import { StaffService } from './staff.service';

const FIELDS: FieldDef[] = [
  { key: 'title', label: 'عنوان جلسه', type: 'text', required: true, full: true },
  { key: 'date', label: 'تاریخ', type: 'date', required: true },
  { key: 'start_time', label: 'ساعت شروع', type: 'text', hint: 'مثلاً 14:30' },
  { key: 'location', label: 'مکان', type: 'text' },
  { key: 'status', label: 'وضعیت', type: 'select', required: true, default: 'planned', options: MEETING_STATUS_OPTIONS },
  { key: 'agenda', label: 'دستور جلسه', type: 'textarea' },
  { key: 'minutes', label: 'صورت‌جلسه', type: 'textarea' },
];

interface StaffRow {
  id: number;
  full_name: string;
  personnel_code: string;
  status: string;
}

@Component({
  selector: 'app-meetings-page',
  standalone: true,
  imports: [FormsModule, DynamicFormComponent, IconComponent, JalaliPipe],
  template: `
    <div class="mx-auto max-w-5xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">جلسات معلمان</h1>
        @if (canManage) {
          <button type="button" class="btn btn-primary" (click)="openNew()"><app-icon name="plus" [size]="18" /> جلسه جدید</button>
        }
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[34rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">عنوان</th>
                <th class="px-4 py-3 text-start font-medium">تاریخ</th>
                <th class="px-4 py-3 text-start font-medium">مکان</th>
                <th class="px-4 py-3 text-start font-medium">دعوت‌شدگان</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (m of rows(); track m.id) {
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td data-label="عنوان" class="px-4 py-3 font-medium">{{ m.title }}</td>
                  <td data-label="تاریخ" class="px-4 py-3">{{ m.date | jalali }}{{ m.start_time ? ' — ' + m.start_time : '' }}</td>
                  <td data-label="مکان" class="px-4 py-3">{{ m.location || '—' }}</td>
                  <td data-label="دعوت‌شدگان" class="px-4 py-3">{{ fa(m.attendees_count ?? 0) }}</td>
                  <td data-label="وضعیت" class="px-4 py-3"><span class="badge">{{ statusLabels[m.status] }}</span></td>
                  <td data-label="" class="px-4 py-2 text-end">
                    <button type="button" class="btn btn-ghost px-2 py-1" (click)="open(m)">{{ canManage ? 'مدیریت' : 'مشاهده' }}</button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-4 py-12 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { هنوز جلسه‌ای ثبت نشده است. }</td></tr>
              }
            </tbody>
          </table>
        </div>
        @if (lastPage() > 1) {
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span class="text-slate-500">صفحه {{ fa(page()) }} از {{ fa(lastPage()) }}</span>
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="go(page() - 1)">قبلی</button>
              <button type="button" class="btn btn-secondary" [disabled]="page() >= lastPage()" (click)="go(page() + 1)">بعدی</button>
            </div>
          </div>
        }
      </div>
    </div>

    @if (modalOpen()) {
      <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4" (click)="close()">
        <div class="card max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-b-none p-5 shadow-xl sm:rounded-b-xl" role="dialog" aria-modal="true" style="padding-bottom:max(1.25rem,env(safe-area-inset-bottom))" [attr.aria-label]="editing() ? 'ویرایش جلسه' : 'جلسه جدید'" (click)="$event.stopPropagation()">
          <div class="mb-4 flex items-center justify-between">
            <h2 class="text-lg font-bold">{{ editing() ? 'جلسه: ' + editing()!.title : 'جلسه جدید' }}</h2>
            <button type="button" class="btn-icon btn-ghost" (click)="close()" aria-label="بستن"><app-icon name="x" [size]="18" /></button>
          </div>

          @if (canManage) {
            <app-dynamic-form
              [fields]="fields" [value]="editing()" [errors]="errors()" [generalError]="generalError()" [saving]="saving()"
              submitLabel="ذخیره جلسه" (submitted)="save($event)"
            />
          } @else if (editing(); as m) {
            <dl class="space-y-2 text-sm">
              <div><dt class="text-xs text-slate-500">دستور جلسه</dt><dd class="whitespace-pre-line">{{ m.agenda || '—' }}</dd></div>
              <div><dt class="text-xs text-slate-500">صورت‌جلسه</dt><dd class="whitespace-pre-line">{{ m.minutes || '—' }}</dd></div>
            </dl>
          }

          @if (editing()) {
            <section class="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800" aria-labelledby="att-title">
              <h3 id="att-title" class="mb-1 font-bold">دعوت‌شدگان و حضور</h3>
              <p class="mb-3 text-xs text-slate-500">کارمندان دعوت‌شده را علامت بزنید، سپس حاضران را مشخص کنید.</p>

              <ul class="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                @for (s of staffRows(); track s.id) {
                  <li class="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <label class="flex items-center gap-2">
                      <input type="checkbox" class="size-4 accent-brand-600" [disabled]="!canManage" [checked]="invited().has(s.id)" (change)="toggleInvite(s.id)" />
                      {{ s.full_name }} <span class="text-xs text-slate-500">({{ s.personnel_code }})</span>
                    </label>
                    <label class="flex items-center gap-2 text-xs">
                      <input type="checkbox" class="size-4 accent-brand-600" [disabled]="!canManage || !invited().has(s.id)" [checked]="attended().has(s.id)" (change)="toggleAttended(s.id)" />
                      حاضر
                    </label>
                  </li>
                }
              </ul>

              @if (canManage) {
                <div class="mt-3 flex justify-end">
                  <button type="button" class="btn btn-primary" [disabled]="savingAtt()" (click)="saveAttendees()">{{ savingAtt() ? 'در حال ذخیره…' : 'ذخیره فهرست' }}</button>
                </div>
              }
            </section>

            @if (canManage) {
              <div class="mt-4 flex justify-start">
                <button type="button" class="btn btn-danger" (click)="remove()">حذف جلسه</button>
              </div>
            }
          }
        </div>
      </div>
    }
  `,
})
export class MeetingsPageComponent implements OnInit {
  private svc = inject(StaffService);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  fields = FIELDS;
  statusLabels = MEETING_STATUS_LABELS;

  rows = signal<Meeting[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);

  modalOpen = signal(false);
  editing = signal<Meeting | null>(null);
  saving = signal(false);
  savingAtt = signal(false);
  errors = signal<Record<string, string[]>>({});
  generalError = signal('');

  allStaff = signal<StaffRow[]>([]);
  invited = signal<Set<number>>(new Set());
  attended = signal<Set<number>>(new Set());
  staffRows = computed(() => this.allStaff().filter((s) => s.status !== 'left'));

  get canManage(): boolean {
    return this.auth.can('staff.manage');
  }

  ngOnInit(): void {
    this.load();
    this.api.all('staff').subscribe({ next: (r) => this.allStaff.set(r.data as StaffRow[]), error: () => {} });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  load(): void {
    this.loading.set(true);
    this.svc.meetings({ page: this.page() }).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.lastPage.set(r.last_page);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت فهرست انجام نشد.');
      },
    });
  }

  go(p: number): void {
    this.page.set(p);
    this.load();
  }

  openNew(): void {
    this.editing.set(null);
    this.resetErrors();
    this.invited.set(new Set());
    this.attended.set(new Set());
    this.modalOpen.set(true);
  }

  open(m: Meeting): void {
    this.resetErrors();
    this.svc.meeting(m.id).subscribe({
      next: (full) => {
        this.setMeeting(full);
        this.modalOpen.set(true);
      },
      error: () => this.toast.error('دریافت جلسه انجام نشد.'),
    });
  }

  close(): void {
    this.modalOpen.set(false);
  }

  private setMeeting(m: Meeting): void {
    this.editing.set(m);
    this.invited.set(new Set((m.attendees ?? []).map((a) => a.id)));
    this.attended.set(new Set((m.attendees ?? []).filter((a) => !!a.pivot.attended).map((a) => a.id)));
  }

  private resetErrors(): void {
    this.errors.set({});
    this.generalError.set('');
  }

  save(value: Record<string, any>): void {
    this.resetErrors();
    this.saving.set(true);
    const current = this.editing();
    const req = current ? this.svc.updateMeeting(current.id, value) : this.svc.createMeeting(value);

    req.subscribe({
      next: (m) => {
        this.saving.set(false);
        this.toast.success('جلسه ذخیره شد.');
        this.load();
        if (current) {
          this.editing.set({ ...current, ...m, attendees: current.attendees });
        } else {
          // بعد از ایجاد، همان پنجره برای تعیین دعوت‌شدگان باز می‌ماند
          this.svc.meeting(m.id).subscribe((full) => this.setMeeting(full));
        }
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.generalError.set(e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  toggleInvite(id: number): void {
    const inv = new Set(this.invited());
    const att = new Set(this.attended());
    if (inv.has(id)) {
      inv.delete(id);
      att.delete(id);
    } else {
      inv.add(id);
    }
    this.invited.set(inv);
    this.attended.set(att);
  }

  toggleAttended(id: number): void {
    const att = new Set(this.attended());
    att.has(id) ? att.delete(id) : att.add(id);
    this.attended.set(att);
  }

  saveAttendees(): void {
    const m = this.editing();
    if (!m) return;
    this.savingAtt.set(true);
    const attendees = [...this.invited()].map((id) => ({ staff_id: id, attended: this.attended().has(id) }));

    this.svc.syncAttendees(m.id, attendees).subscribe({
      next: (full) => {
        this.savingAtt.set(false);
        this.setMeeting(full);
        this.toast.success('فهرست دعوت‌شدگان ذخیره شد.');
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.savingAtt.set(false);
        this.toast.error(e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  remove(): void {
    const m = this.editing();
    if (!m || !confirm(`جلسه «${m.title}» حذف شود؟`)) return;
    this.svc.deleteMeeting(m.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        this.close();
        this.load();
      },
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }
}
