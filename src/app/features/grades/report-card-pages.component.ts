import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { StudentService } from '../students/student.service';
import { KIND_LABELS, ReportCardData } from './grades.models';
import { GradesService } from './grades.service';
import { ReportCardViewComponent } from './report-card-view.component';

/** پیش‌نمایش کارنامه (قبل از صدور) */
@Component({
  selector: 'app-report-card-preview',
  standalone: true,
  imports: [RouterLink, IconComponent, ReportCardViewComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <a routerLink="/grades/report-cards" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← کارنامه‌ها</a>
        <div class="flex gap-2">
          <button type="button" class="btn btn-secondary" (click)="print()"><app-icon name="print" [size]="18" /> چاپ / ذخیره PDF</button>
          @if (canManage && data()) { <button type="button" class="btn btn-primary" [disabled]="issuing()" (click)="issue()">{{ issuing() ? 'در حال صدور…' : 'صدور و ثبت در آرشیو' }}</button> }
        </div>
      </div>
      @if (error()) { <p class="card p-6 text-center text-slate-500">{{ error() }}</p> } @else if (!data()) { <p class="text-center text-slate-500">در حال بارگذاری…</p> }
      <app-report-card-view [data]="data()" />
      <p class="mt-3 text-xs text-slate-500 print:hidden">این پیش‌نمایش فقط از نمره‌های «تأییدشده» ساخته می‌شود. برای ذخیره PDF در پنجره چاپ مرورگر گزینه «Save as PDF» را بزنید.</p>
    </div>
  `,
})
export class ReportCardPreviewComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(GradesService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  data = signal<ReportCardData | null>(null);
  error = signal('');
  issuing = signal(false);

  get canManage(): boolean {
    return this.auth.can('grades.manage');
  }

  private q(name: string): string {
    return this.route.snapshot.queryParamMap.get(name) ?? '';
  }

  ngOnInit(): void {
    this.api.previewCard(+this.q('student_id'), +this.q('term_id'), this.q('kind')).subscribe({
      next: (d) => this.data.set(d),
      error: (e: HttpErrorResponse) => this.error.set(e.error?.message ?? 'ساخت پیش‌نمایش انجام نشد.'),
    });
  }

  print(): void {
    window.print();
  }

  issue(): void {
    this.issuing.set(true);
    this.api.issueCard(+this.q('student_id'), +this.q('term_id'), this.q('kind')).subscribe({
      next: (r) => {
        this.issuing.set(false);
        this.toast.success('کارنامه صادر و در آرشیو ثبت شد.');
        this.router.navigate(['/grades/report-cards', r.id]);
      },
      error: (e: HttpErrorResponse) => {
        this.issuing.set(false);
        this.toast.error(e.error?.message ?? 'صدور انجام نشد.');
      },
    });
  }
}

/** کارنامه صادرشده (آرشیو) + اشتراک‌گذاری امن */
@Component({
  selector: 'app-report-card-saved',
  standalone: true,
  imports: [RouterLink, IconComponent, JalaliPipe, ReportCardViewComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <a routerLink="/grades/report-cards" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← کارنامه‌ها</a>
        <button type="button" class="btn btn-secondary" (click)="print()"><app-icon name="print" [size]="18" /> چاپ / ذخیره PDF</button>
      </div>

      @if (card(); as c) {
        <p class="mb-3 text-xs text-slate-500 print:hidden">نسخه {{ fa(c.version) }} — صادرشده در {{ c.issued_at | jalali }}</p>
        <app-report-card-view [data]="c.data" />

        @if (canManage) {
          <section class="card mt-6 p-5 print:hidden" aria-labelledby="sh-h">
            <h2 id="sh-h" class="mb-1 font-bold">اشتراک‌گذاری امن</h2>
            <p class="mb-3 text-sm text-slate-500">لینک تصادفی و موقت می‌سازد؛ هر کسی لینک را داشته باشد بدون ورود فقط همین کارنامه را می‌بیند. می‌توانید هر زمان لینک را ابطال کنید.</p>
            <div class="flex flex-wrap items-end gap-2">
              <div>
                <label class="label" for="sh-days">اعتبار (روز)</label>
                <input id="sh-days" type="number" min="1" max="90" class="input w-28" [value]="days()" (input)="days.set(+$any($event.target).value)" />
              </div>
              <button type="button" class="btn btn-primary" (click)="createShare()">ساخت لینک</button>
            </div>
            <ul class="mt-4 divide-y divide-slate-100 text-sm dark:divide-slate-800">
              @for (s of shares(); track s.id) {
                <li class="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span class="min-w-0">
                    <span class="block break-all text-xs" dir="ltr">{{ link(s.token) }}</span>
                    <span class="text-xs text-slate-500">{{ s.active ? 'فعال تا ' : 'منقضی/ابطال‌شده — ' }}{{ s.expires_at | jalali }} · {{ fa(s.views) }} بازدید</span>
                  </span>
                  <span class="flex gap-1">
                    @if (s.active) { <button type="button" class="btn btn-secondary px-2 py-1" (click)="copy(s.token)">کپی لینک</button> <button type="button" class="btn btn-danger px-2 py-1" (click)="revoke(s.id)">ابطال</button> }
                  </span>
                </li>
              } @empty {
                <li class="py-2 text-slate-500">لینکی ساخته نشده است.</li>
              }
            </ul>
          </section>
        }
      } @else if (error()) {
        <p class="card p-6 text-center text-slate-500">{{ error() }}</p>
      } @else {
        <p class="text-center text-slate-500">در حال بارگذاری…</p>
      }
    </div>
  `,
})
export class ReportCardSavedComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(GradesService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  card = signal<{ id: number; version: number; issued_at: string; data: ReportCardData } | null>(null);
  shares = signal<any[]>([]);
  error = signal('');
  days = signal(7);

  get canManage(): boolean {
    return this.auth.can('grades.manage');
  }

  private get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  ngOnInit(): void {
    this.api.card(this.id).subscribe({
      next: (c) => {
        this.card.set(c);
        this.loadShares();
      },
      error: (e: HttpErrorResponse) => this.error.set(e.error?.message ?? 'دریافت کارنامه انجام نشد.'),
    });
  }

  private loadShares(): void {
    if (this.canManage) this.api.shares(this.id).subscribe({ next: (r) => this.shares.set(r.data), error: () => {} });
  }

  link(token: string): string {
    return `${location.origin}/r/${token}`;
  }

  print(): void {
    window.print();
  }

  createShare(): void {
    this.api.share(this.id, this.days() || 7).subscribe({
      next: (s) => {
        this.toast.success('لینک ساخته شد.');
        this.copy(s.token);
        this.loadShares();
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'ساخت لینک انجام نشد.'),
    });
  }

  copy(token: string): void {
    navigator.clipboard?.writeText(this.link(token)).then(() => this.toast.success('لینک کپی شد.'), () => {});
  }

  revoke(shareId: number): void {
    if (!confirm('این لینک ابطال شود؟')) return;
    this.api.revokeShare(this.id, shareId).subscribe({ next: () => this.loadShares(), error: () => this.toast.error('ابطال انجام نشد.') });
  }
}

/** صدور کارنامه کلاس، پیش‌نمایش و آرشیو */
@Component({
  selector: 'app-report-cards-page',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliPipe],
  template: `
    <div class="mx-auto max-w-4xl">
      <h1 class="mb-4 text-xl font-bold">کارنامه‌ها</h1>

      <section class="card mb-5 p-5" aria-labelledby="pv-h">
        <h2 id="pv-h" class="mb-3 font-bold">پیش‌نمایش کارنامه یک دانش‌آموز</h2>
        <div class="grid gap-3 sm:grid-cols-3">
          <div class="sm:col-span-3">
            <input type="search" class="input" placeholder="جست‌وجوی دانش‌آموز (نام یا کد)" aria-label="جست‌وجوی دانش‌آموز" (input)="search($any($event.target).value)" />
            @if (found().length) {
              <ul class="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-800">
                @for (s of found(); track s.id) {
                  <li><button type="button" class="w-full px-3 py-2 text-start hover:bg-slate-50 dark:hover:bg-slate-800/50" (click)="pick(s)">{{ s.full_name }} <span class="text-xs text-slate-500">({{ s.student_code }})</span></button></li>
                }
              </ul>
            }
            @if (picked(); as p) { <p class="mt-2 text-sm">دانش‌آموز انتخاب‌شده: <strong>{{ p.full_name }}</strong></p> }
          </div>
          <div>
            <label class="label" for="rc-term">ترم</label>
            <select id="rc-term" class="input" [ngModel]="termId()" (ngModelChange)="termId.set($event)">
              <option [ngValue]="null">انتخاب کنید</option>
              @for (t of terms(); track t.id) { <option [ngValue]="t.id">{{ t.academic_year?.title }} — {{ t.title }}</option> }
            </select>
          </div>
          <div>
            <label class="label" for="rc-kind">نوع کارنامه</label>
            <select id="rc-kind" class="input" [ngModel]="kind()" (ngModelChange)="kind.set($event)"><option value="midterm">میان‌ترم</option><option value="final">پایان‌ترم</option></select>
          </div>
          <div class="flex items-end">
            <a class="btn btn-primary w-full" [class.pointer-events-none]="!picked() || !termId()" [class.opacity-50]="!picked() || !termId()" [routerLink]="['/grades/report-cards/preview']" [queryParams]="{ student_id: picked()?.id, term_id: termId(), kind: kind() }">پیش‌نمایش</a>
          </div>
        </div>
      </section>

      @if (canManage) {
        <section class="card mb-5 p-5" aria-labelledby="ic-h">
          <h2 id="ic-h" class="mb-1 font-bold">صدور کارنامه برای کل کلاس</h2>
          <p class="mb-3 text-sm text-slate-500">برای همه دانش‌آموزان فعال کلاس، کارنامه صادر و در آرشیو ثبت می‌شود (فقط از نمره‌های تأییدشده). صدور دوباره، نسخه جدید می‌سازد و نسخه قبلی در آرشیو می‌ماند.</p>
          <div class="grid gap-3 sm:grid-cols-4">
            <select class="input" aria-label="کلاس" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event)">
              <option [ngValue]="null">کلاس</option>
              @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
            </select>
            <select class="input" aria-label="ترم" [ngModel]="bulkTerm()" (ngModelChange)="bulkTerm.set($event)">
              <option [ngValue]="null">ترم</option>
              @for (t of terms(); track t.id) { <option [ngValue]="t.id">{{ t.academic_year?.title }} — {{ t.title }}</option> }
            </select>
            <select class="input" aria-label="نوع" [ngModel]="bulkKind()" (ngModelChange)="bulkKind.set($event)"><option value="midterm">میان‌ترم</option><option value="final">پایان‌ترم</option></select>
            <button type="button" class="btn btn-primary" [disabled]="!classroomId() || !bulkTerm() || issuing()" (click)="issueClass()">{{ issuing() ? 'در حال صدور…' : 'صدور کلاس' }}</button>
          </div>
        </section>
      }

      <section class="card overflow-hidden" aria-labelledby="ar-h">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3 dark:border-slate-800">
          <h2 id="ar-h" class="font-bold">آرشیو کارنامه‌های صادرشده</h2>
          <label class="flex items-center gap-2 text-xs"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="allVersions()" (ngModelChange)="allVersions.set($event); loadCards()" /> همه نسخه‌ها</label>
        </div>
        <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
          @for (c of cards(); track c.id) {
            <li class="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <span>
                <strong>{{ c.student }}</strong> <span class="text-xs text-slate-500">({{ c.student_code }})</span>
                <span class="block text-xs text-slate-500">{{ c.academic_year }} — {{ c.term }} — {{ kindLabels[c.kind] }} — نسخه {{ c.version }}@if (!c.is_current) { <span class="badge ms-1">قدیمی</span> } · {{ c.issued_at | jalali }}</span>
              </span>
              <a [routerLink]="['/grades/report-cards', c.id]" class="btn btn-secondary px-3 py-1">مشاهده</a>
            </li>
          } @empty {
            <li class="px-5 py-8 text-center text-slate-500">کارنامه‌ای در آرشیو نیست.</li>
          }
        </ul>
      </section>
    </div>
  `,
})
export class ReportCardsPageComponent implements OnInit {
  private api = inject(GradesService);
  private students = inject(StudentService);
  private lookups = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  kindLabels = KIND_LABELS;
  terms = signal<any[]>([]);
  classrooms = signal<any[]>([]);
  cards = signal<any[]>([]);
  found = signal<any[]>([]);
  picked = signal<any | null>(null);
  termId = signal<number | null>(null);
  kind = signal<'midterm' | 'final'>('midterm');
  classroomId = signal<number | null>(null);
  bulkTerm = signal<number | null>(null);
  bulkKind = signal<'midterm' | 'final'>('midterm');
  allVersions = signal(false);
  issuing = signal(false);
  private timer: any;

  get canManage(): boolean {
    return this.auth.can('grades.manage');
  }

  ngOnInit(): void {
    this.lookups.all('structure/terms').subscribe({ next: (r) => this.terms.set(r.data), error: () => {} });
    this.lookups.all('structure/classrooms').subscribe({ next: (r) => this.classrooms.set(r.data), error: () => {} });
    this.loadCards();
  }

  loadCards(): void {
    this.api.cards({ all_versions: this.allVersions() ? 1 : '' }).subscribe({ next: (r) => this.cards.set(r.data), error: () => {} });
  }

  search(term: string): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (term.trim().length < 2) {
        this.found.set([]);
        return;
      }
      this.students.list({ search: term.trim(), per_page: 8 }).subscribe((r) => this.found.set(r.data as any));
    }, 300);
  }

  pick(s: any): void {
    this.picked.set(s);
    this.found.set([]);
  }

  issueClass(): void {
    if (!confirm('کارنامه برای همه دانش‌آموزان این کلاس صادر شود؟')) return;
    this.issuing.set(true);
    this.api.issueClass(this.classroomId()!, this.bulkTerm()!, this.bulkKind()).subscribe({
      next: (r) => {
        this.issuing.set(false);
        this.toast.success(`${faDigits(r.issued)} کارنامه صادر شد.`);
        this.loadCards();
      },
      error: (e: HttpErrorResponse) => {
        this.issuing.set(false);
        this.toast.error(e.error?.message ?? 'صدور انجام نشد.');
      },
    });
  }
}

/** صفحه عمومی کارنامه با لینک امن (بدون ورود) */
@Component({
  selector: 'app-public-report-card',
  standalone: true,
  imports: [IconComponent, JalaliPipe, ReportCardViewComponent],
  template: `
    <main class="mx-auto max-w-4xl px-4 py-6">
      @if (data(); as d) {
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <p class="text-xs text-slate-500">این لینک تا {{ expires() | jalali }} معتبر است.</p>
          <button type="button" class="btn btn-secondary" (click)="print()"><app-icon name="print" [size]="18" /> چاپ / ذخیره PDF</button>
        </div>
        <app-report-card-view [data]="d" />
      } @else if (error()) {
        <p class="card p-8 text-center text-slate-600 dark:text-slate-400">{{ error() }}</p>
      } @else {
        <p class="text-center text-slate-500">در حال بارگذاری…</p>
      }
    </main>
  `,
})
export class PublicReportCardComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(GradesService);

  data = signal<ReportCardData | null>(null);
  expires = signal('');
  error = signal('');

  ngOnInit(): void {
    this.api.publicCard(this.route.snapshot.paramMap.get('token') ?? '').subscribe({
      next: (r) => {
        this.data.set(r.data);
        this.expires.set(r.expires_at);
      },
      error: (e: HttpErrorResponse) => this.error.set(e.status === 404 ? 'این لینک معتبر نیست یا منقضی شده است.' : 'دریافت کارنامه انجام نشد.'),
    });
  }

  print(): void {
    window.print();
  }
}
