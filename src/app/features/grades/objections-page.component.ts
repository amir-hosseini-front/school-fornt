import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { GradesService } from './grades.service';

const STATUS: Record<string, string> = { pending: 'در حال بررسی', accepted: 'پذیرفته شد', rejected: 'رد شد' };

@Component({
  selector: 'app-objections-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-4xl">
      <h1 class="mb-1 text-xl font-bold">اعتراض به نمره</h1>
      <p class="mb-4 text-sm text-slate-500">اعتراض را از صفحه آزمون (دکمه «ثبت اعتراض» کنار نام دانش‌آموز) ثبت کنید. مدیر یا معاون بررسی می‌کند؛ در صورت پذیرش، نمره با دلیل اصلاح و در تاریخچه ثبت می‌شود.</p>

      <select class="input mb-4 w-auto" aria-label="وضعیت" [ngModel]="status()" (ngModelChange)="status.set($event); load()">
        <option value="">همه</option><option value="pending">در حال بررسی</option><option value="accepted">پذیرفته‌شده</option><option value="rejected">ردشده</option>
      </select>

      <ul class="space-y-3">
        @for (o of rows(); track o.id) {
          <li class="card p-4">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="font-bold">{{ o.student }} — {{ o.subject }} <span class="font-normal text-slate-500">({{ o.exam }})</span></p>
                <p class="text-xs text-slate-500">نمره فعلی: {{ o.current_score === null ? '—' : fa(o.current_score) }} از {{ fa(o.max_score) }}</p>
              </div>
              <span class="badge">{{ statuses[o.status] }}</span>
            </div>
            <p class="mt-2 text-sm">{{ o.reason }}</p>
            @if (o.response) { <p class="mt-2 rounded-lg bg-slate-50 p-2 text-sm dark:bg-slate-800/50">پاسخ: {{ o.response }}@if (o.new_score !== null) { — نمره جدید: <strong>{{ fa(o.new_score) }}</strong> }</p> }
            <div class="mt-2 flex gap-2">
              <a [routerLink]="['/grades/exams', o.exam_id]" class="btn btn-ghost px-2 py-1 text-xs">مشاهده آزمون</a>
              @if (o.status === 'pending' && canDecide) { <button type="button" class="btn btn-primary px-3 py-1 text-xs" (click)="open(o)">بررسی و تصمیم</button> }
            </div>
          </li>
        } @empty {
          <li class="card p-8 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { اعتراضی ثبت نشده است. }</li>
        }
      </ul>
    </div>

    @if (current(); as o) {
      <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4" (click)="current.set(null)">
        <div class="card w-full max-w-md rounded-b-none p-5 shadow-xl sm:rounded-b-xl" role="dialog" aria-modal="true" aria-label="بررسی اعتراض" style="padding-bottom:max(1.25rem,env(safe-area-inset-bottom))" (click)="$event.stopPropagation()">
          <h2 class="mb-3 text-lg font-bold">بررسی اعتراض — {{ o.student }}</h2>
          <div class="space-y-3">
            <select class="input" aria-label="تصمیم" [ngModel]="decision()" (ngModelChange)="decision.set($event)" name="dec"><option value="accepted">پذیرفتن اعتراض</option><option value="rejected">رد اعتراض</option></select>
            @if (decision() === 'accepted') {
              <div><label class="label" for="ob-new">نمره جدید (اختیاری؛ برای اصلاح نمره)</label><input id="ob-new" type="number" step="0.25" min="0" [max]="o.max_score" class="input" [ngModel]="newScore()" (ngModelChange)="newScore.set($event)" name="newscore" /></div>
            }
            <textarea rows="3" class="input" placeholder="پاسخ به معترض (الزامی)" aria-label="پاسخ" [ngModel]="response()" (ngModelChange)="response.set($event)" name="resp"></textarea>
            @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
          </div>
          <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="current.set(null)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!response().trim()" (click)="decide()">ثبت تصمیم</button></div>
        </div>
      </div>
    }
  `,
})
export class ObjectionsPageComponent implements OnInit {
  private api = inject(GradesService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  statuses = STATUS;
  rows = signal<any[]>([]);
  loading = signal(false);
  status = signal('pending');
  current = signal<any | null>(null);
  decision = signal<'accepted' | 'rejected'>('accepted');
  newScore = signal<number | null>(null);
  response = signal('');
  error = signal('');

  get canDecide(): boolean {
    return this.auth.can('grades.approve');
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.current.set(null);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.objections(this.status()).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت فهرست انجام نشد.');
      },
    });
  }

  open(o: any): void {
    this.current.set(o);
    this.decision.set('accepted');
    this.newScore.set(null);
    this.response.set('');
    this.error.set('');
  }

  decide(): void {
    const o = this.current();
    if (!o) return;
    this.error.set('');
    this.api
      .decideObjection(o.id, { decision: this.decision(), response: this.response().trim(), new_score: this.decision() === 'accepted' ? this.newScore() : null })
      .subscribe({
        next: () => {
          this.toast.success('تصمیم ثبت شد.');
          this.current.set(null);
          this.load();
        },
        error: (e: HttpErrorResponse) => this.error.set((e.error?.errors && (Object.values(e.error.errors)[0] as string[])[0]) || e.error?.message || 'ثبت انجام نشد.'),
      });
  }
}
