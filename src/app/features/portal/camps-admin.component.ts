import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { CampRow, CAMP_STATUS_LABELS, ConsentRow, statusBadge } from './portal.models';
import { PortalService } from './portal.service';

/** مدیریت اردوها، انتشار برای والدین و پیگیری رضایت‌نامه‌ها */
@Component({
  selector: 'app-camps-admin',
  standalone: true,
  imports: [FormsModule, JalaliTimePipe, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">مدیریت اردوها</h1>
          <p class="mt-1 text-sm text-slate-500">ثبت اردو، انتشار برای والدین و پیگیری رضایت‌نامه‌ها</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="openForm()">اردوی جدید</button>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[52rem] text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">عنوان</th>
                <th class="px-4 py-3 text-start font-medium">زمان</th>
                <th class="px-4 py-3 text-start font-medium">هزینه</th>
                <th class="px-4 py-3 text-start font-medium">رضایت‌نامه</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (c of rows(); track c.id) {
                <tr>
                  <td class="px-4 py-3" data-label="عنوان">
                    <p class="font-medium">{{ c.title }}</p>
                    <p class="text-xs text-slate-500">{{ c.location || '—' }}</p>
                  </td>
                  <td class="px-4 py-3 text-slate-500" data-label="زمان">{{ c.starts_at | jalaliTime }}</td>
                  <td class="px-4 py-3" data-label="هزینه">{{ c.cost > 0 ? faMoney(c.cost) + ' ریال' : 'رایگان' }}</td>
                  <td class="px-4 py-3" data-label="رضایت‌نامه">
                    <span class="badge badge-ok">{{ fa(c.consents.approved) }} موافق</span>
                    <span class="badge badge-danger ms-1">{{ fa(c.consents.rejected) }} مخالف</span>
                  </td>
                  <td class="px-4 py-3" data-label="وضعیت"><span [class]="badge(c.status)">{{ statusLabels[c.status] }}</span></td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex flex-wrap justify-end gap-1">
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="openConsents(c)">شرکت‌کنندگان</button>
                      @if (c.status === 'draft') {
                        <button type="button" class="btn btn-secondary px-2 py-1" (click)="publish(c)">انتشار</button>
                      }
                      @if (c.status === 'published') {
                        <button type="button" class="btn btn-ghost px-2 py-1" (click)="close(c)">بستن</button>
                      }
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="openForm(c)">ویرایش</button>
                      <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(c)">حذف</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { اردویی ثبت نشده است. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card my-8 w-full max-w-2xl p-5">
          <h2 class="mb-4 font-bold">{{ editingId() ? 'ویرایش اردو' : 'اردوی جدید' }}</h2>

          <label class="label">عنوان</label>
          <input class="input" [(ngModel)]="form.title" name="title" />

          <label class="label mt-3">توضیحات</label>
          <textarea class="input" rows="3" [(ngModel)]="form.description" name="description"></textarea>

          <div class="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">محل</label>
              <input class="input" [(ngModel)]="form.location" name="location" />
            </div>
            <div>
              <label class="label">هزینه (ریال)</label>
              <input class="input" type="number" min="0" [(ngModel)]="form.cost" name="cost" />
            </div>
          </div>

          <div class="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">تاریخ شروع</label>
              <app-jalali-date-input [(ngModel)]="form.start_date" name="start_date" />
            </div>
            <div>
              <label class="label">ساعت شروع</label>
              <input class="input" type="time" [(ngModel)]="form.start_time" name="start_time" />
            </div>
          </div>

          <div class="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label class="label">ظرفیت</label>
              <input class="input" type="number" min="1" [(ngModel)]="form.capacity" name="capacity" />
            </div>
            <div>
              <label class="label">مهلت رضایت‌نامه</label>
              <app-jalali-date-input [(ngModel)]="form.consent_deadline" name="deadline" />
            </div>
            <div>
              <label class="label">کلاس (اختیاری)</label>
              <select class="input" [(ngModel)]="form.classroom_id" name="classroom">
                <option [ngValue]="null">همه مدرسه</option>
                @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
              </select>
            </div>
          </div>

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">ذخیره</button>
          </div>
        </div>
      </div>
    }

    @if (consentCamp(); as c) {
      <div class="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card my-8 w-full max-w-2xl p-5">
          <div class="mb-3 flex items-start justify-between gap-2">
            <div>
              <h2 class="font-bold">شرکت‌کنندگان «{{ c.title }}»</h2>
              <p class="text-xs text-slate-500">{{ c.consents.approved }} موافق · {{ c.consents.rejected }} مخالف</p>
            </div>
            <button type="button" class="btn btn-ghost" (click)="consentCamp.set(null)">بستن</button>
          </div>
          <table class="rtable w-full text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-3 py-2 text-start font-medium">دانش‌آموز</th>
                <th class="px-3 py-2 text-start font-medium">وضعیت</th>
                <th class="px-3 py-2 text-start font-medium">امضاکننده</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of consents(); track r.student.id) {
                <tr>
                  <td class="px-3 py-2" data-label="دانش‌آموز">{{ r.student.full_name }}</td>
                  <td class="px-3 py-2" data-label="وضعیت">
                    <span [class]="badge(r.decision)">{{ r.decision === 'approved' ? 'موافق' : r.decision === 'rejected' ? 'مخالف' : 'ثبت نشده' }}</span>
                  </td>
                  <td class="px-3 py-2 text-slate-500" data-label="امضاکننده">{{ r.signed_name || '—' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="3" class="px-3 py-6 text-center text-slate-500">شرکت‌کننده‌ای تعیین نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `,
})
export class CampsAdminComponent {
  private api = inject(PortalService);
  private toast = inject(ToastService);

  fa = faDigits;
  money = faMoney;
  badge = statusBadge;
  statusLabels = CAMP_STATUS_LABELS;

  rows = signal<CampRow[]>([]);
  loading = signal(true);
  saving = signal(false);
  formOpen = signal(false);
  editingId = signal<number | null>(null);

  classrooms = signal<{ id: number; name: string }[]>([]);
  consentCamp = signal<CampRow | null>(null);
  consents = signal<ConsentRow[]>([]);

  form: Record<string, any> = this.blank();

  constructor() {
    this.load();
    this.api.classrooms().subscribe({ next: (r) => this.classrooms.set(r.data), error: () => {} });
  }

  private blank(): Record<string, any> {
    return { title: '', description: '', location: '', cost: 0, capacity: null, start_date: null, start_time: '08:00', consent_deadline: null, classroom_id: null };
  }

  openForm(c?: CampRow): void {
    if (c) {
      this.editingId.set(c.id);
      const d = c.starts_at ? new Date(c.starts_at) : null;
      this.form = {
        title: c.title,
        description: c.description ?? '',
        location: c.location ?? '',
        cost: c.cost,
        capacity: c.capacity,
        start_date: d ? d.toISOString().slice(0, 10) : null,
        start_time: d ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '08:00',
        consent_deadline: c.consent_deadline,
        classroom_id: c.classroom_id,
      };
    } else {
      this.editingId.set(null);
      this.form = this.blank();
    }
    this.formOpen.set(true);
  }

  save(): void {
    if (!this.form['title']?.trim()) {
      this.toast.error('عنوان اردو را بنویسید.');
      return;
    }
    if (!this.form['start_date']) {
      this.toast.error('تاریخ شروع را انتخاب کنید.');
      return;
    }

    const body: Record<string, unknown> = {
      title: this.form['title'].trim(),
      description: this.form['description'] || null,
      location: this.form['location'] || null,
      cost: this.form['cost'] || 0,
      capacity: this.form['capacity'] || null,
      consent_deadline: this.form['consent_deadline'] || null,
      classroom_id: this.form['classroom_id'] || null,
      starts_at: `${this.form['start_date']} ${this.form['start_time'] || '08:00'}:00`,
    };

    this.saving.set(true);
    const id = this.editingId();
    const req = id ? this.api.updateCamp(id, body) : this.api.createCamp(body);
    req.subscribe({
      next: () => {
        this.toast.success(id ? 'اردو ویرایش شد.' : 'اردو ثبت شد.');
        this.saving.set(false);
        this.formOpen.set(false);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ذخیره اردو انجام نشد.');
      },
    });
  }

  publish(c: CampRow): void {
    if (!confirm(`اردوی «${c.title}» برای والدین منتشر شود؟`)) return;
    this.api.publishCamp(c.id).subscribe({
      next: () => {
        this.toast.success('منتشر شد و اعلان برای والدین ارسال شد.');
        this.load();
      },
      error: (e) => this.toast.error(e?.error?.message ?? 'انتشار انجام نشد.'),
    });
  }

  close(c: CampRow): void {
    if (!confirm('این اردو بسته شود؟')) return;
    this.api.closeCamp(c.id).subscribe({ next: () => { this.toast.success('بسته شد.'); this.load(); }, error: () => this.toast.error('بستن انجام نشد.') });
  }

  remove(c: CampRow): void {
    if (!confirm('این اردو و رضایت‌نامه‌هایش حذف شود؟')) return;
    this.api.deleteCamp(c.id).subscribe({ next: () => { this.toast.success('حذف شد.'); this.load(); }, error: () => this.toast.error('حذف انجام نشد.') });
  }

  openConsents(c: CampRow): void {
    this.consentCamp.set(c);
    this.consents.set([]);
    this.api.campConsents(c.id).subscribe({ next: (r) => this.consents.set(r.students), error: () => this.toast.error('دریافت شرکت‌کنندگان انجام نشد.') });
  }

  private load(): void {
    this.loading.set(true);
    this.api.camps().subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت اردوها انجام نشد.');
      },
    });
  }
}
