import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { PRIORITY, TICKET_CATEGORY, TICKET_STATUS, extractError } from './comms.models';
import { CommsService } from './comms.service';

/** تیکت‌ها: فهرست + ثبت درخواست جدید */
@Component({
  selector: 'app-tickets',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">{{ manager() ? 'تیکت‌ها و درخواست‌ها' : 'درخواست‌های من' }}</h1>
        @if (!formOpen()) { <button type="button" class="btn btn-primary" (click)="formOpen.set(true)">درخواست جدید</button> }
      </div>

      @if (formOpen()) {
        <form class="card mb-5 grid gap-3 p-5 sm:grid-cols-3" (ngSubmit)="create()">
          <div class="sm:col-span-3">
            <label class="label" for="tk-sub">موضوع</label>
            <input id="tk-sub" type="text" class="input" [ngModel]="subject()" (ngModelChange)="subject.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div>
            <label class="label" for="tk-cat">دسته</label>
            <select id="tk-cat" class="input" [ngModel]="category()" (ngModelChange)="category.set($event)" [ngModelOptions]="{ standalone: true }">
              @for (c of catKeys; track c) { <option [value]="c">{{ cats[c] }}</option> }
            </select>
          </div>
          <div>
            <label class="label" for="tk-pr">اولویت</label>
            <select id="tk-pr" class="input" [ngModel]="priority()" (ngModelChange)="priority.set($event)" [ngModelOptions]="{ standalone: true }">
              @for (p of prKeys; track p) { <option [value]="p">{{ prs[p] }}</option> }
            </select>
          </div>
          <div class="sm:col-span-3">
            <label class="label" for="tk-body">توضیحات</label>
            <textarea id="tk-body" rows="4" class="input" [ngModel]="body()" (ngModelChange)="body.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
          </div>
          @if (error()) { <p class="field-error sm:col-span-3" role="alert">{{ error() }}</p> }
          <div class="flex gap-2 sm:col-span-3">
            <button type="submit" class="btn btn-primary" [disabled]="busy()">ثبت درخواست</button>
            <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button>
          </div>
        </form>
      }

      <div class="mb-3 flex flex-wrap gap-2">
        <select class="input w-auto" aria-label="وضعیت" [ngModel]="status()" (ngModelChange)="status.set($event); load()">
          <option value="">همه وضعیت‌ها</option>
          @for (s of stKeys; track s) { <option [value]="s">{{ sts[s] }}</option> }
        </select>
        @if (manager()) {
          <select class="input w-auto" aria-label="دسته" [ngModel]="category2()" (ngModelChange)="category2.set($event); load()">
            <option value="">همه دسته‌ها</option>
            @for (c of catKeys; track c) { <option [value]="c">{{ cats[c] }}</option> }
          </select>
          <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="mine()" (ngModelChange)="mine.set($event); load()" /> ارجاع‌شده به من</label>
        }
      </div>

      <ul class="space-y-2">
        @for (t of rows(); track t.id) {
          <li>
            <a [routerLink]="['/comms/tickets', t.id]" class="card block p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <span class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-bold">{{ t.subject }}</span>
                <span class="flex gap-1 text-xs"><span class="badge">{{ cats[t.category] }}</span><span class="badge">{{ sts[t.status] }}</span>@if (t.priority === 'high') { <span class="badge bg-red-100 text-red-800">اولویت زیاد</span> }</span>
              </span>
              <span class="block text-xs text-slate-500">@if (manager()) { {{ t.creator_name }} · } آخرین فعالیت: {{ t.last_activity_at | jalaliTime }}@if (t.assignee_name) { · ارجاع به {{ t.assignee_name }} }</span>
            </a>
          </li>
        } @empty {
          <li class="card px-4 py-10 text-center text-slate-500">درخواستی ثبت نشده است.</li>
        }
      </ul>
    </div>
  `,
})
export class TicketsComponent implements OnInit {
  private api = inject(CommsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  cats = TICKET_CATEGORY;
  sts = TICKET_STATUS;
  prs = PRIORITY;
  catKeys = Object.keys(TICKET_CATEGORY);
  stKeys = Object.keys(TICKET_STATUS);
  prKeys = Object.keys(PRIORITY);
  manager = computed(() => this.auth.can('comms.manage'));

  rows = signal<any[]>([]);
  status = signal('');
  category2 = signal('');
  mine = signal(false);
  formOpen = signal(false);
  subject = signal('');
  category = signal('other');
  priority = signal('normal');
  body = signal('');
  busy = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.tickets({ status: this.status(), category: this.category2(), mine: this.mine() }).subscribe({
      next: (r) => this.rows.set(r.data),
      error: () => this.toast.error('دریافت تیکت‌ها انجام نشد.'),
    });
  }

  create(): void {
    this.error.set('');
    if (!this.subject().trim() || !this.body().trim()) {
      this.error.set('موضوع و توضیحات را وارد کنید.');
      return;
    }
    this.busy.set(true);
    this.api.createTicket({ subject: this.subject().trim(), category: this.category(), priority: this.priority(), body: this.body().trim() }).subscribe({
      next: () => {
        this.busy.set(false);
        this.formOpen.set(false);
        this.subject.set('');
        this.body.set('');
        this.toast.success('درخواست ثبت شد.');
        this.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(extractError(e, 'ثبت انجام نشد.'));
      },
    });
  }
}

/** یک تیکت: گفتگو، یادداشت داخلی، ارجاع و تغییر وضعیت */
@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/comms/tickets" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← تیکت‌ها</a>
      @if (d(); as r) {
        <h1 class="mb-1 mt-2 text-xl font-bold">{{ r.ticket.subject }}</h1>
        <p class="mb-3 text-sm text-slate-500">{{ cats[r.ticket.category] }} · {{ sts[r.ticket.status] }} · ثبت‌کننده: {{ r.ticket.creator_name }}</p>

        @if (manager()) {
          <div class="card mb-4 flex flex-wrap items-center gap-3 p-3 text-sm">
            <label class="flex items-center gap-2">وضعیت
              <select class="input w-auto py-1" [ngModel]="r.ticket.status" (ngModelChange)="update({ status: $event })" [ngModelOptions]="{ standalone: true }" aria-label="وضعیت تیکت">
                @for (s of stKeys; track s) { <option [value]="s">{{ sts[s] }}</option> }
              </select></label>
            <label class="flex items-center gap-2">ارجاع به
              <select class="input w-auto py-1" [ngModel]="r.ticket.assigned_to" (ngModelChange)="update({ assigned_to: $event })" [ngModelOptions]="{ standalone: true }" aria-label="ارجاع تیکت">
                <option [ngValue]="null">—</option>
                @for (a of r.assignable; track a.user_id) { <option [ngValue]="a.user_id">{{ a.name }}</option> }
              </select></label>
          </div>
        } @else if (r.ticket.status !== 'closed') {
          <button type="button" class="btn btn-secondary mb-3" (click)="update({ status: 'closed' })">بستن تیکت</button>
        }

        <ul class="mb-4 space-y-2">
          @for (m of r.messages; track m.id) {
            <li class="max-w-[88%] rounded-xl px-3 py-2 text-sm" [class]="m.is_internal ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200' : m.mine ? 'ms-auto bg-brand-50 dark:bg-brand-900/30' : 'me-auto bg-slate-100 dark:bg-slate-800'">
              <span class="block text-xs text-slate-500">{{ m.user_name }}@if (m.is_internal) { · یادداشت داخلی } · {{ m.created_at | jalaliTime }}</span>
              <span class="whitespace-pre-line">{{ m.body }}</span>
            </li>
          }
        </ul>

        @if (r.ticket.status !== 'closed' || manager()) {
          <form class="card p-3" (ngSubmit)="send()">
            <label class="label" for="tk-reply">پاسخ</label>
            <textarea id="tk-reply" rows="3" class="input" [ngModel]="body()" (ngModelChange)="body.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
            <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
              @if (manager()) { <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="internal()" (ngModelChange)="internal.set($event)" [ngModelOptions]="{ standalone: true }" /> یادداشت داخلی (برای ثبت‌کننده نمایش داده نمی‌شود)</label> } @else { <span></span> }
              <button type="submit" class="btn btn-primary" [disabled]="!body().trim()">ارسال</button>
            </div>
          </form>
        }
      } @else {
        <p class="mt-6 text-center text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class TicketDetailComponent implements OnInit {
  private api = inject(CommsService);
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  cats = TICKET_CATEGORY;
  sts = TICKET_STATUS;
  stKeys = Object.keys(TICKET_STATUS);
  manager = computed(() => this.auth.can('comms.manage'));
  id = Number(this.route.snapshot.paramMap.get('id'));
  d = signal<any>(null);
  body = signal('');
  internal = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.ticket(this.id).subscribe({ next: (r) => this.d.set(r), error: (e) => this.error.set(extractError(e, 'این تیکت پیدا نشد.')) });
  }

  send(): void {
    this.api.replyTicket(this.id, { body: this.body().trim(), is_internal: this.internal() }).subscribe({
      next: () => {
        this.body.set('');
        this.internal.set(false);
        this.load();
      },
      error: (e) => this.toast.error(extractError(e, 'ارسال انجام نشد.')),
    });
  }

  update(patch: Record<string, unknown>): void {
    this.api.updateTicket(this.id, patch).subscribe({ next: () => this.load(), error: (e) => this.toast.error(extractError(e, 'تغییر انجام نشد.')) });
  }
}
