import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits, faMoney } from '../../shared/jalali';
import { JalaliPipe, JalaliTimePipe } from '../../shared/jalali.pipe';
import { ChildPickerComponent } from './child-picker.component';
import { CampRow } from './portal.models';
import { PortalService } from './portal.service';
import { PortalStore } from './portal.store';

/** اردوها و امضای الکترونیکی رضایت‌نامه توسط والدین */
@Component({
  selector: 'app-parent-camps',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliTimePipe, ChildPickerComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">اردوها و رضایت‌نامه</h1>
          <p class="mt-1 text-sm text-slate-500">مشاهده اردوهای مدرسه و ثبت رضایت یا مخالفت الکترونیکی</p>
        </div>
        <app-child-picker />
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else {
        <ul class="space-y-3">
          @for (c of rows(); track c.id) {
            <li class="card p-4">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="font-bold">{{ c.title }}</p>
                  <p class="mt-1 text-xs text-slate-500">
                    {{ c.starts_at | jalaliTime }}
                    @if (c.location) { · {{ c.location }} }
                    @if (c.cost > 0) { · هزینه {{ faMoney(c.cost) }} ریال }
                  </p>
                  @if (c.description) { <p class="mt-2 text-sm text-slate-600 dark:text-slate-400">{{ c.description }}</p> }
                </div>
                <div class="flex flex-col items-end gap-1">
                  <span class="badge" [class.badge-ok]="c.status === 'published'">{{ c.status === 'published' ? 'باز برای ثبت رضایت' : 'بسته' }}</span>
                  @if (c.consent_deadline) { <span class="text-xs text-slate-500">مهلت: {{ c.consent_deadline | jalali }}</span> }
                </div>
              </div>

              <div class="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                @for (m of c.my; track m.student_id) {
                  <span class="badge" [class.badge-ok]="m.decision === 'approved'" [class.badge-danger]="m.decision === 'rejected'">
                    {{ m.student || 'فرزند' }}: {{ m.decision === 'approved' ? 'موافقم' : 'مخالفم' }}
                  </span>
                } @empty {
                  <span class="text-xs text-slate-500">هنوز رضایت‌نامه‌ای ثبت نکرده‌اید.</span>
                }
                @if (c.status === 'published') {
                  <button type="button" class="btn btn-primary ms-auto" (click)="open(c)">ثبت / تغییر رضایت‌نامه</button>
                }
              </div>
            </li>
          } @empty {
            <li class="card p-10 text-center text-slate-500">اردویی برای نمایش نیست.</li>
          }
        </ul>
      }
    </div>

    @if (active(); as c) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="رضایت‌نامه اردو">
        <div class="card w-full max-w-lg p-5">
          <h2 class="mb-1 font-bold">رضایت‌نامه اردوی «{{ c.title }}»</h2>
          <p class="mb-4 text-xs text-slate-500">با ثبت این فرم، رضایت یا مخالفت شما به‌صورت الکترونیکی ثبت می‌شود (نام، زمان و نشانی شبکه ذخیره می‌گردد).</p>

          <label class="label">دانش‌آموز</label>
          <select class="input" [(ngModel)]="form.student_id" name="student">
            @for (s of store.students(); track s.id) {
              <option [ngValue]="s.id">{{ s.full_name }} — {{ s.classroom || '' }}</option>
            }
          </select>

          <label class="label mt-3">نام و نام خانوادگی امضاکننده</label>
          <input class="input" [(ngModel)]="form.signed_name" name="signed" placeholder="مثلاً: علی محمدی" />

          <label class="label mt-3">نظر شما</label>
          <div class="flex gap-2">
            <label class="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm" [class.border-brand-600]="form.decision === 'approved'">
              <input type="radio" name="decision" value="approved" [(ngModel)]="form.decision" /> موافقم
            </label>
            <label class="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm" [class.border-red-600]="form.decision === 'rejected'">
              <input type="radio" name="decision" value="rejected" [(ngModel)]="form.decision" /> مخالفم
            </label>
          </div>

          <label class="label mt-3">توضیح (اختیاری)</label>
          <textarea class="input" rows="2" [(ngModel)]="form.note" name="note"></textarea>

          <label class="mt-3 flex items-start gap-2 text-sm">
            <input type="checkbox" class="mt-1" [(ngModel)]="form.agree" name="agree" />
            <span>اطلاعات این فرم را بررسی کردم و با ثبت الکترونیکی آن موافقم.</span>
          </label>

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="active.set(null)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="submit()">ثبت رضایت‌نامه</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ParentCampsComponent {
  store = inject(PortalStore);
  private api = inject(PortalService);
  private toast = inject(ToastService);

  fa = faDigits;
  money = faMoney;

  rows = signal<CampRow[]>([]);
  loading = signal(true);
  saving = signal(false);
  active = signal<CampRow | null>(null);

  form: { student_id: number | null; signed_name: string; decision: 'approved' | 'rejected'; note: string; agree: boolean } = {
    student_id: null,
    signed_name: '',
    decision: 'approved',
    note: '',
    agree: false,
  };

  constructor() {
    this.store.load();
    this.load();
  }

  open(c: CampRow): void {
    const first = this.store.students()[0];
    this.form = { student_id: first?.id ?? null, signed_name: '', decision: 'approved', note: '', agree: false };
    this.active.set(c);
  }

  submit(): void {
    const c = this.active();
    if (!c) return;
    if (!this.form.student_id) {
      this.toast.error('دانش‌آموز را انتخاب کنید.');
      return;
    }
    if (!this.form.agree) {
      this.toast.error('برای ثبت، پذیرش فرم را تأیید کنید.');
      return;
    }
    if (this.form.signed_name.trim().length < 3) {
      this.toast.error('نام و نام خانوادگی امضاکننده را کامل بنویسید.');
      return;
    }

    this.saving.set(true);
    this.api.consent(c.id, {
      student_id: this.form.student_id,
      decision: this.form.decision,
      signed_name: this.form.signed_name.trim(),
      note: this.form.note.trim() || undefined,
      agree: true,
    }).subscribe({
      next: () => {
        this.toast.success('رضایت‌نامه ثبت شد.');
        this.saving.set(false);
        this.active.set(null);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ثبت رضایت‌نامه انجام نشد.');
      },
    });
  }

  private load(): void {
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
