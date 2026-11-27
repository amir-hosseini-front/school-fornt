import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { extractError } from './comms.models';
import { CommsService } from './comms.service';

/** صفحه یک گفتگو */
@Component({
  selector: 'app-thread',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-2xl">
      <a routerLink="/comms/inbox" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← صندوق پیام</a>
      @if (d(); as t) {
        <h1 class="mb-3 mt-2 text-lg font-bold">{{ t.thread.subject }}</h1>
        <ul class="mb-4 space-y-2" aria-live="polite">
          @for (m of t.messages; track m.id) {
            <li class="max-w-[85%] rounded-xl px-3 py-2 text-sm" [class]="m.mine ? 'ms-auto bg-brand-50 dark:bg-brand-900/30' : 'me-auto bg-slate-100 dark:bg-slate-800'">
              <span class="block text-xs text-slate-500">{{ m.user_name }} · {{ m.created_at | jalaliTime }}</span>
              <span class="whitespace-pre-line">{{ m.body }}</span>
            </li>
          }
        </ul>
        <form class="card p-3" (ngSubmit)="send()">
          <label class="label" for="th-body">پاسخ</label>
          <textarea id="th-body" rows="3" class="input" [ngModel]="body()" (ngModelChange)="body.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
          @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
          <div class="mt-2 text-end"><button type="submit" class="btn btn-primary" [disabled]="sending() || !body().trim()">ارسال</button></div>
        </form>
      } @else {
        <p class="mt-6 text-center text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class ThreadComponent implements OnInit {
  private api = inject(CommsService);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  id = Number(this.route.snapshot.paramMap.get('id'));
  d = signal<any>(null);
  body = signal('');
  sending = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.thread(this.id).subscribe({ next: (r) => this.d.set(r), error: (e) => this.error.set(extractError(e, 'این گفتگو پیدا نشد.')) });
  }

  send(): void {
    this.sending.set(true);
    this.error.set('');
    this.api.reply(this.id, this.body().trim()).subscribe({
      next: () => {
        this.sending.set(false);
        this.body.set('');
        this.load();
      },
      error: (e) => {
        this.sending.set(false);
        this.toast.error(extractError(e, 'ارسال انجام نشد.'));
      },
    });
  }
}

/** شروع گفتگوی جدید: جستجوی مخاطب مجاز و ارسال اولین پیام */
@Component({
  selector: 'app-new-thread',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-2xl">
      <a routerLink="/comms/inbox" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← صندوق پیام</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">گفتگوی جدید</h1>

      <form class="card space-y-4 p-5" (ngSubmit)="send()">
        <div>
          <label class="label" for="nt-q">مخاطب</label>
          @if (chosen(); as c) {
            <p class="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
              <span>{{ c.name }} <span class="text-slate-500">— {{ c.label }}</span>@if (!c.has_account) { <span class="badge ms-2">بدون حساب (پیامک می‌شود)</span> }</span>
              <button type="button" class="btn btn-ghost px-2 py-1" (click)="chosen.set(null)">تغییر</button>
            </p>
          } @else {
            <div class="flex gap-2">
              <input id="nt-q" type="search" class="input" [placeholder]="isStaff() ? 'نام دانش‌آموز، ولی یا همکار (حداقل ۲ حرف)' : 'جستجو یا فهرست معلم‌ها'" [ngModel]="q()" (ngModelChange)="q.set($event)" [ngModelOptions]="{ standalone: true }" (keyup.enter)="search()" />
              <button type="button" class="btn btn-secondary" (click)="search()">جستجو</button>
            </div>
            <ul class="mt-2 max-h-56 space-y-1 overflow-y-auto">
              @for (c of results(); track $index) {
                <li><button type="button" class="w-full rounded-lg border border-slate-200 px-3 py-2 text-start text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800" (click)="chosen.set(c)">{{ c.name }} <span class="text-slate-500">— {{ c.label }}</span></button></li>
              }
            </ul>
          }
        </div>
        <div>
          <label class="label" for="nt-sub">موضوع</label>
          <input id="nt-sub" type="text" class="input" [ngModel]="subject()" (ngModelChange)="subject.set($event)" [ngModelOptions]="{ standalone: true }" />
        </div>
        <div>
          <label class="label" for="nt-body">پیام</label>
          <textarea id="nt-body" rows="5" class="input" [ngModel]="body()" (ngModelChange)="body.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
        </div>
        @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
        <button type="submit" class="btn btn-primary" [disabled]="sending()">ارسال</button>
      </form>
    </div>
  `,
})
export class NewThreadComponent implements OnInit {
  private api = inject(CommsService);
  private router = inject(Router);
  private toast = inject(ToastService);

  q = signal('');
  results = signal<any[]>([]);
  chosen = signal<any>(null);
  subject = signal('');
  body = signal('');
  sending = signal(false);
  error = signal('');
  isStaff = signal(true);

  ngOnInit(): void {
    // ولی و دانش‌آموز بدون جستجو فهرست معلم‌های خود را می‌بینند؛ برای کارمند جستجو لازم است
    this.api.contacts('').subscribe({
      next: (r) => {
        this.isStaff.set(false);
        this.results.set(r.data);
      },
      error: () => this.isStaff.set(true),
    });
  }

  search(): void {
    this.error.set('');
    this.api.contacts(this.q().trim()).subscribe({ next: (r) => this.results.set(r.data), error: (e) => this.error.set(extractError(e, 'جستجو انجام نشد.')) });
  }

  send(): void {
    const c = this.chosen();
    this.error.set('');
    if (!c || !this.subject().trim() || !this.body().trim()) {
      this.error.set('مخاطب، موضوع و متن پیام را وارد کنید.');
      return;
    }
    this.sending.set(true);
    this.api.createThread({ recipient_type: c.type, recipient_id: c.id, student_id: c.student_id, subject: this.subject().trim(), body: this.body().trim() }).subscribe({
      next: (r) => {
        if (r.warning) this.toast.error(r.warning);
        else this.toast.success('پیام ارسال شد.');
        this.router.navigate(['/comms/threads', r.thread.id]);
      },
      error: (e) => {
        this.sending.set(false);
        this.error.set(extractError(e, 'ارسال انجام نشد.'));
      },
    });
  }
}
