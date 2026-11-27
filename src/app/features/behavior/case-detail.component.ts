import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { JalaliPipe, JalaliTimePipe } from '../../shared/jalali.pipe';
import {
  CASE_STATUS_LABELS, CaseRow, GoalRow, PLAN_STATUS_LABELS, PlanRow, ReferralRow, SUPPORT_KIND_LABELS,
  SessionRow, SupportActionRow, behaviorBadge,
} from './behavior.models';
import { BehaviorService } from './behavior.service';

/** جزئیات پرونده مشاوره: جلسات، ارجاع، برنامه اصلاح رفتار و اقدامات حمایتی */
@Component({
  selector: 'app-case-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliPipe, JalaliTimePipe, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else if (data(); as d) {
        <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <a routerLink="/behavior/cases" class="text-sm text-brand-700 dark:text-brand-400">← بازگشت به پرونده‌ها</a>
            <h1 class="mt-1 text-xl font-bold">{{ d.case.title }}</h1>
            <p class="mt-1 text-sm text-slate-500">
              {{ d.case.student?.first_name }} {{ d.case.student?.last_name }} · شروع: {{ d.case.opened_on | jalali }}
            </p>
          </div>
          <div class="flex items-center gap-2">
            <span class="badge" [class.badge-ok]="d.case.status === 'closed'">{{ statusLabels[d.case.status] }}</span>
            @if (d.case.status !== 'closed') {
              <button type="button" class="btn btn-secondary px-3 py-1" (click)="closeCase()">بستن پرونده</button>
            } @else {
              <button type="button" class="btn btn-secondary px-3 py-1" (click)="reopenCase()">بازگشایی</button>
            }
          </div>
        </div>

        @if (d.case.reason) { <p class="card mb-4 p-4 text-sm text-slate-600 dark:text-slate-400">{{ d.case.reason }}</p> }

        <section class="card mb-4 p-4">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="font-bold">جلسات مشاوره</h2>
            <button type="button" class="btn btn-secondary px-3 py-1" (click)="toggleSession()">جلسه جدید</button>
          </div>

          @if (sessionForm()) {
            <div class="mb-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <div class="grid gap-2 sm:grid-cols-2">
                <div>
                  <label class="label">تاریخ جلسه</label>
                  <app-jalali-date-input [(ngModel)]="session.date" name="sDate" />
                </div>
                <div>
                  <label class="label">ساعت</label>
                  <input class="input" type="time" [(ngModel)]="session.time" name="sTime" />
                </div>
              </div>
              <label class="label mt-2">یادداشت محرمانه</label>
              <textarea class="input" rows="2" [(ngModel)]="session.notes" name="sNotes"></textarea>
              <label class="label mt-2">نتیجه</label>
              <input class="input" [(ngModel)]="session.result" name="sResult" />
              <div class="mt-3 flex justify-end gap-2">
                <button type="button" class="btn btn-ghost" (click)="sessionForm.set(false)">انصراف</button>
                <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="saveSession()">ثبت جلسه</button>
              </div>
            </div>
          }

          <ul class="space-y-2">
            @for (s of d.case.sessions; track s.id) {
              <li class="rounded-lg border border-slate-100 p-3 text-sm dark:border-slate-800">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="font-medium">{{ s.session_at | jalaliTime }}</span>
                  @if (s.duration_minutes) { <span class="badge">{{ fa(s.duration_minutes) }} دقیقه</span> }
                </div>
                @if (s.notes) { <p class="mt-1 text-slate-600 dark:text-slate-400">{{ s.notes }}</p> }
                @if (s.result) { <p class="mt-1 text-xs text-slate-500">نتیجه: {{ s.result }}</p> }
              </li>
            } @empty {
              <li class="text-sm text-slate-500">جلسه‌ای ثبت نشده است.</li>
            }
          </ul>
        </section>

        <section class="card mb-4 p-4">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="font-bold">ارجاع‌ها</h2>
            <button type="button" class="btn btn-secondary px-3 py-1" (click)="toggleReferral()">ارجاع جدید</button>
          </div>

          @if (referralForm()) {
            <div class="mb-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <label class="label">به</label>
              <select class="input" [(ngModel)]="referral.to_staff_id" name="rStaff">
                <option [ngValue]="null">انتخاب کنید</option>
                @for (s of staff(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }}</option> }
              </select>
              <label class="label mt-2">علت</label>
              <input class="input" [(ngModel)]="referral.reason" name="rReason" />
              <div class="mt-3 flex justify-end gap-2">
                <button type="button" class="btn btn-ghost" (click)="referralForm.set(false)">انصراف</button>
                <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="saveReferral()">ثبت ارجاع</button>
              </div>
            </div>
          }

          <ul class="space-y-2 text-sm">
            @for (r of d.case.referrals; track r.id) {
              <li class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                <span>{{ r.reason }}</span>
                <span class="flex items-center gap-1">
                  <span [class]="badge(r.status)">{{ r.status === 'pending' ? 'در انتظار' : r.status === 'accepted' ? 'پذیرفته' : r.status === 'done' ? 'انجام‌شده' : 'لغو' }}</span>
                  @if (r.status === 'pending') { <button type="button" class="btn btn-ghost px-2 py-1" (click)="setReferral(r, 'accepted')">پذیرش</button> }
                  @if (r.status === 'accepted') { <button type="button" class="btn btn-ghost px-2 py-1" (click)="setReferral(r, 'done')">انجام شد</button> }
                </span>
              </li>
            } @empty {
              <li class="text-slate-500">ارجاعی ثبت نشده است.</li>
            }
          </ul>
        </section>

        <section class="card mb-4 p-4">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="font-bold">برنامه اصلاح رفتار</h2>
            <button type="button" class="btn btn-secondary px-3 py-1" (click)="togglePlan()">برنامه جدید</button>
          </div>

          @if (planForm()) {
            <div class="mb-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <label class="label">عنوان برنامه</label>
              <input class="input" [(ngModel)]="plan.title" name="pTitle" />
              <label class="label mt-2">هدف اول</label>
              <input class="input" [(ngModel)]="plan.goal" name="pGoal" placeholder="مثلاً: انجام تکالیف تا شب قبل" />
              <label class="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="plan.visible" name="pVisible" /> والدین ببینند</label>
              <div class="mt-3 flex justify-end gap-2">
                <button type="button" class="btn btn-ghost" (click)="planForm.set(false)">انصراف</button>
                <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="savePlan()">ثبت برنامه</button>
              </div>
            </div>
          }

          @for (p of d.case.plans; track p.id) {
            <div class="mb-3 rounded-lg border border-slate-100 p-3 dark:border-slate-800">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="font-medium">{{ p.title }}</p>
                <span class="badge" [class.badge-ok]="p.status === 'completed'">{{ planLabels[p.status] }}</span>
              </div>
              <ul class="mt-2 space-y-1 text-sm">
                @for (g of p.goals; track g.id) {
                  <li class="flex flex-wrap items-center justify-between gap-2">
                    <span>{{ g.title }} <span class="text-xs text-slate-500">({{ fa(g.progress) }}٪)</span></span>
                    <span class="flex gap-1">
                      <button type="button" class="btn btn-ghost px-2 py-0.5" (click)="setGoal(g, g.progress + 20)">+۲۰٪</button>
                      <button type="button" class="btn btn-ghost px-2 py-0.5" (click)="setGoal(g, 100)">تکمیل</button>
                    </span>
                  </li>
                }
              </ul>
            </div>
          } @empty {
            <p class="text-sm text-slate-500">برنامه‌ای ثبت نشده است.</p>
          }
        </section>

        <section class="card p-4">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="font-bold">اقدامات حمایتی</h2>
            <button type="button" class="btn btn-secondary px-3 py-1" (click)="toggleAction()">اقدام جدید</button>
          </div>

          @if (actionForm()) {
            <div class="mb-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <div class="grid gap-2 sm:grid-cols-2">
                <div>
                  <label class="label">نوع</label>
                  <select class="input" [(ngModel)]="action.kind" name="aKind">
                    @for (k of actionKinds; track k) { <option [value]="k">{{ supportLabels[k] }}</option> }
                  </select>
                </div>
                <div>
                  <label class="label">تاریخ</label>
                  <app-jalali-date-input [(ngModel)]="action.performed_on" name="aDate" />
                </div>
              </div>
              <label class="label mt-2">عنوان</label>
              <input class="input" [(ngModel)]="action.title" name="aTitle" />
              <label class="label mt-2">توضیح</label>
              <textarea class="input" rows="2" [(ngModel)]="action.description" name="aDesc"></textarea>
              <div class="mt-3 flex justify-end gap-2">
                <button type="button" class="btn btn-ghost" (click)="actionForm.set(false)">انصراف</button>
                <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="saveAction()">ثبت</button>
              </div>
            </div>
          }

          <ul class="space-y-2 text-sm">
            @for (a of d.support_actions; track a.id) {
              <li class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                <span><span class="badge me-1">{{ supportLabels[a.kind] }}</span> {{ a.title }} <span class="text-xs text-slate-500">{{ a.performed_on | jalali }}</span></span>
              </li>
            } @empty {
              <li class="text-slate-500">اقدامی ثبت نشده است.</li>
            }
          </ul>
        </section>
      }
    </div>
  `,
})
export class CaseDetailComponent implements OnInit {
  private api = inject(BehaviorService);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  fa = faDigits;
  badge = behaviorBadge;
  statusLabels = CASE_STATUS_LABELS;
  planLabels = PLAN_STATUS_LABELS;
  supportLabels = SUPPORT_KIND_LABELS;
  actionKinds = ['educational', 'financial', 'psychological', 'other'];

  id = 0;
  data = signal<{ case: CaseRow & { sessions: SessionRow[]; referrals: ReferralRow[]; plans: PlanRow[] }; support_actions: SupportActionRow[] } | null>(null);
  staff = signal<{ id: number; full_name: string }[]>([]);
  loading = signal(true);
  saving = signal(false);

  sessionForm = signal(false);
  referralForm = signal(false);
  planForm = signal(false);
  actionForm = signal(false);

  session = { date: new Date().toISOString().slice(0, 10), time: '10:00', notes: '', result: '' };
  referral = { to_staff_id: null as number | null, reason: '' };
  plan = { title: '', goal: '', visible: true };
  action = { kind: 'educational', performed_on: new Date().toISOString().slice(0, 10), title: '', description: '' };

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.load();
    this.api.staff().subscribe({ next: (r) => this.staff.set(r.data), error: () => {} });
  }

  toggleSession(): void { this.sessionForm.set(!this.sessionForm()); }
  toggleReferral(): void { this.referralForm.set(!this.referralForm()); }
  togglePlan(): void { this.planForm.set(!this.planForm()); }
  toggleAction(): void { this.actionForm.set(!this.actionForm()); }

  saveSession(): void {
    if (!this.session.date) return this.toast.error('تاریخ جلسه را انتخاب کنید.');
    this.saving.set(true);
    this.api.addSession(this.id, {
      session_at: `${this.session.date} ${this.session.time || '10:00'}:00`,
      notes: this.session.notes || null,
      result: this.session.result || null,
    }).subscribe({
      next: () => {
        this.toast.success('جلسه ثبت شد.');
        this.saving.set(false);
        this.sessionForm.set(false);
        this.session = { date: new Date().toISOString().slice(0, 10), time: '10:00', notes: '', result: '' };
        this.load();
      },
      error: (e) => { this.saving.set(false); this.toast.error(e?.error?.message ?? 'ثبت انجام نشد.'); },
    });
  }

  saveReferral(): void {
    if (!this.referral.reason.trim()) return this.toast.error('علت ارجاع را بنویسید.');
    const caseData = this.data();
    if (!caseData) return;

    this.saving.set(true);
    this.api.addReferral({ student_id: caseData.case.student_id, case_id: this.id, ...this.referral }).subscribe({
      next: () => {
        this.toast.success('ارجاع ثبت شد.');
        this.saving.set(false);
        this.referralForm.set(false);
        this.referral = { to_staff_id: null, reason: '' };
        this.load();
      },
      error: (e) => { this.saving.set(false); this.toast.error(e?.error?.message ?? 'ثبت انجام نشد.'); },
    });
  }

  setReferral(r: ReferralRow, status: string): void {
    this.api.updateReferral(r.id, { status }).subscribe({ next: () => this.load(), error: () => this.toast.error('تغییر وضعیت انجام نشد.') });
  }

  savePlan(): void {
    if (!this.plan.title.trim()) return this.toast.error('عنوان برنامه را بنویسید.');
    const caseData = this.data();
    if (!caseData) return;

    this.saving.set(true);
    this.api.createPlan({
      student_id: caseData.case.student_id,
      case_id: this.id,
      title: this.plan.title,
      start_on: new Date().toISOString().slice(0, 10),
      visible_to_guardian: this.plan.visible,
      goals: this.plan.goal.trim() ? [{ title: this.plan.goal }] : [],
    }).subscribe({
      next: () => {
        this.toast.success('برنامه ثبت شد.');
        this.saving.set(false);
        this.planForm.set(false);
        this.plan = { title: '', goal: '', visible: true };
        this.load();
      },
      error: (e) => { this.saving.set(false); this.toast.error(e?.error?.message ?? 'ثبت انجام نشد.'); },
    });
  }

  setGoal(g: GoalRow, progress: number): void {
    this.api.updateGoal(g.id, { progress: Math.min(100, progress) }).subscribe({ next: () => this.load(), error: () => this.toast.error('به‌روزرسانی انجام نشد.') });
  }

  saveAction(): void {
    if (!this.action.title.trim()) return this.toast.error('عنوان اقدام را بنویسید.');
    const caseData = this.data();
    if (!caseData) return;

    this.saving.set(true);
    this.api.addSupportAction({ student_id: caseData.case.student_id, case_id: this.id, ...this.action }).subscribe({
      next: () => {
        this.toast.success('اقدام ثبت شد.');
        this.saving.set(false);
        this.actionForm.set(false);
        this.action = { kind: 'educational', performed_on: new Date().toISOString().slice(0, 10), title: '', description: '' };
        this.load();
      },
      error: (e) => { this.saving.set(false); this.toast.error(e?.error?.message ?? 'ثبت انجام نشد.'); },
    });
  }

  closeCase(): void {
    this.api.updateCase(this.id, { status: 'closed' }).subscribe({ next: () => { this.toast.success('پرونده بسته شد.'); this.load(); }, error: () => this.toast.error('بستن انجام نشد.') });
  }

  reopenCase(): void {
    this.api.updateCase(this.id, { status: 'open', closed_on: null }).subscribe({ next: () => { this.toast.success('پرونده باز شد.'); this.load(); }, error: () => this.toast.error('بازگشایی انجام نشد.') });
  }

  private load(): void {
    this.loading.set(true);
    this.api.case(this.id).subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.error('دریافت پرونده انجام نشد.'); },
    });
  }
}
