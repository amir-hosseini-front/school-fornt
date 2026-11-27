import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { QUESTION_TYPES, STATUS_LABELS, extractError } from './comms.models';
import { CommsService } from './comms.service';

/** نظرسنجی‌ها: برای مدیر فهرست و مدیریت، برای بقیه نظرسنجی‌های در دسترس */
@Component({
  selector: 'app-surveys',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-3xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">نظرسنجی‌ها</h1>
        @if (manager()) { <a routerLink="/comms/surveys/new" class="btn btn-primary">نظرسنجی جدید</a> }
      </div>
      <ul class="space-y-2">
        @for (s of rows(); track s.id) {
          <li class="card flex flex-wrap items-center justify-between gap-2 p-3">
            <span>
              <span class="font-bold">{{ s.title }}</span>
              <span class="block text-xs text-slate-500">{{ s.anonymous ? 'ناشناس' : 'با نام' }} · {{ statusText(s) }}@if (manager()) { · {{ fa(s.responses) }} پاسخ از {{ fa(s.targets) }} }</span>
            </span>
            <span class="flex flex-wrap gap-1">
              @if (manager()) {
                @if (s.status === 'draft') {
                  <button type="button" class="btn btn-primary px-3 py-1" (click)="open(s)">باز کردن برای مخاطبان</button>
                  <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(s)" [attr.aria-label]="'حذف ' + s.title">حذف</button>
                } @else {
                  <a [routerLink]="['/comms/surveys', s.id, 'results']" class="btn btn-secondary px-3 py-1">نتایج</a>
                  @if (s.status === 'open') { <button type="button" class="btn btn-ghost px-2 py-1" (click)="close(s)">بستن</button> }
                }
              } @else if (s.responded) {
                <span class="badge bg-emerald-100 text-emerald-800">پاسخ داده‌اید</span>
              } @else if (s.status === 'open') {
                <a [routerLink]="['/comms/surveys', s.id]" class="btn btn-primary px-3 py-1">شرکت در نظرسنجی</a>
              }
            </span>
          </li>
        } @empty {
          <li class="card px-4 py-10 text-center text-slate-500">نظرسنجی‌ای وجود ندارد.</li>
        }
      </ul>
    </div>
  `,
})
export class SurveysComponent implements OnInit {
  private api = inject(CommsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  manager = computed(() => this.auth.can('comms.manage'));
  rows = signal<any[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    (this.manager() ? this.api.surveys() : this.api.mySurveys()).subscribe({ next: (r) => this.rows.set(r.data), error: () => this.toast.error('دریافت نظرسنجی‌ها انجام نشد.') });
  }

  statusText(s: any): string {
    return s.status === 'draft' ? 'پیش‌نویس' : s.status === 'open' ? 'باز' : 'بسته';
  }

  open(s: any): void {
    this.api.openSurvey(s.id).subscribe({
      next: (r) => {
        this.toast.success(`نظرسنجی برای ${faDigits(r.targets)} نفر باز شد.`);
        this.load();
      },
      error: (e) => this.toast.error(extractError(e, 'باز کردن انجام نشد.')),
    });
  }

  close(s: any): void {
    this.api.closeSurvey(s.id).subscribe({ next: () => this.load(), error: (e) => this.toast.error(extractError(e, 'بستن انجام نشد.')) });
  }

  remove(s: any): void {
    if (!confirm('این نظرسنجی حذف شود؟')) return;
    this.api.deleteSurvey(s.id).subscribe({ next: () => this.load(), error: (e) => this.toast.error(extractError(e, 'حذف انجام نشد.')) });
  }
}

/** ساخت نظرسنجی */
@Component({
  selector: 'app-survey-builder',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/comms/surveys" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← نظرسنجی‌ها</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">نظرسنجی جدید</h1>
      <form class="space-y-5" (ngSubmit)="save()">
        <section class="card grid gap-3 p-5 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label class="label" for="sv-title">عنوان</label>
            <input id="sv-title" type="text" class="input" [ngModel]="title()" (ngModelChange)="title.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div class="sm:col-span-2">
            <label class="label" for="sv-desc">توضیح</label>
            <textarea id="sv-desc" rows="2" class="input" [ngModel]="description()" (ngModelChange)="description.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
          </div>
          <div>
            <label class="label" for="sv-aud">مخاطبان</label>
            <select id="sv-aud" class="input" [ngModel]="audType()" (ngModelChange)="audType.set($event)" [ngModelOptions]="{ standalone: true }">
              <option value="school">کل مدرسه</option>
              <option value="grade">یک پایه</option>
              <option value="classroom">یک کلاس</option>
              <option value="staff">کارکنان</option>
            </select>
          </div>
          @if (audType() === 'grade') {
            <div>
              <label class="label" for="sv-grade">پایه</label>
              <select id="sv-grade" class="input" [ngModel]="gradeId()" (ngModelChange)="gradeId.set($event)" [ngModelOptions]="{ standalone: true }">
                <option [ngValue]="null">انتخاب کنید</option>
                @for (g of grades(); track g.id) { <option [ngValue]="g.id">{{ g.name }}</option> }
              </select>
            </div>
          }
          @if (audType() === 'classroom') {
            <div>
              <label class="label" for="sv-class">کلاس</label>
              <select id="sv-class" class="input" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event)" [ngModelOptions]="{ standalone: true }">
                <option [ngValue]="null">انتخاب کنید</option>
                @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
              </select>
            </div>
          }
          @if (audType() !== 'staff') {
            <fieldset class="sm:col-span-2">
              <legend class="label">پاسخ‌دهندگان</legend>
              <div class="flex gap-4 text-sm">
                <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [checked]="who().includes('guardians')" (change)="toggleWho('guardians')" /> اولیا</label>
                <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [checked]="who().includes('students')" (change)="toggleWho('students')" /> دانش‌آموزان</label>
                <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [checked]="who().includes('staff')" (change)="toggleWho('staff')" /> معلم‌ها</label>
              </div>
            </fieldset>
          }
          <label class="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="anonymous()" (ngModelChange)="anonymous.set($event)" [ngModelOptions]="{ standalone: true }" /> نظرسنجی ناشناس (هویت پاسخ‌دهنده ذخیره نمی‌شود)</label>
        </section>

        @for (q of questions(); track $index; let i = $index) {
          <section class="card space-y-2 p-4">
            <div class="flex items-center justify-between gap-2">
              <h2 class="font-bold">سؤال {{ fa(i + 1) }}</h2>
              @if (questions().length > 1) { <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="removeQ(i)" [attr.aria-label]="'حذف سؤال ' + (i + 1)">حذف</button> }
            </div>
            <div class="grid gap-2 sm:grid-cols-[1fr_12rem]">
              <input type="text" class="input" [attr.aria-label]="'متن سؤال ' + (i + 1)" placeholder="متن سؤال" [ngModel]="q.text" (ngModelChange)="q.text = $event" [ngModelOptions]="{ standalone: true }" />
              <select class="input" [attr.aria-label]="'نوع سؤال ' + (i + 1)" [ngModel]="q.type" (ngModelChange)="q.type = $event" [ngModelOptions]="{ standalone: true }">
                @for (t of typeKeys; track t) { <option [value]="t">{{ types[t] }}</option> }
              </select>
            </div>
            @if (q.type === 'choice') {
              <textarea rows="3" class="input" [attr.aria-label]="'گزینه‌های سؤال ' + (i + 1)" placeholder="هر گزینه در یک خط" [ngModel]="q.optionsText" (ngModelChange)="q.optionsText = $event" [ngModelOptions]="{ standalone: true }"></textarea>
            }
            <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="q.required" (ngModelChange)="q.required = $event" [ngModelOptions]="{ standalone: true }" /> پاسخ‌دادن الزامی است</label>
          </section>
        }
        <button type="button" class="btn btn-secondary" (click)="addQ()">افزودن سؤال</button>

        @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
        <div class="flex justify-end gap-2">
          <a routerLink="/comms/surveys" class="btn btn-secondary">انصراف</a>
          <button type="submit" class="btn btn-primary" [disabled]="busy()">ذخیره (پیش‌نویس)</button>
        </div>
      </form>
    </div>
  `,
})
export class SurveyBuilderComponent implements OnInit {
  private api = inject(CommsService);
  private router = inject(Router);
  private toast = inject(ToastService);

  fa = faDigits;
  types = QUESTION_TYPES;
  typeKeys = Object.keys(QUESTION_TYPES);
  title = signal('');
  description = signal('');
  audType = signal<'school' | 'grade' | 'classroom' | 'staff'>('school');
  gradeId = signal<number | null>(null);
  classroomId = signal<number | null>(null);
  who = signal<string[]>(['guardians']);
  anonymous = signal(true);
  questions = signal<{ text: string; type: string; optionsText: string; required: boolean }[]>([{ text: '', type: 'rating', optionsText: '', required: true }]);
  grades = signal<{ id: number; name: string }[]>([]);
  classrooms = signal<{ id: number; name: string }[]>([]);
  busy = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.api.meta().subscribe({ next: (m) => { this.grades.set(m.grades); this.classrooms.set(m.classrooms); }, error: () => {} });
  }

  addQ(): void {
    this.questions.update((q) => [...q, { text: '', type: 'text', optionsText: '', required: false }]);
  }

  removeQ(i: number): void {
    this.questions.update((q) => q.filter((_, k) => k !== i));
  }

  toggleWho(w: string): void {
    this.who.update((a) => (a.includes(w) ? a.filter((x) => x !== w) : [...a, w]));
  }

  save(): void {
    this.error.set('');
    if (!this.title().trim() || this.questions().some((q) => !q.text.trim())) {
      this.error.set('عنوان و متن همه سؤال‌ها را وارد کنید.');
      return;
    }
    const t = this.audType();
    if ((t === 'grade' && !this.gradeId()) || (t === 'classroom' && !this.classroomId())) {
      this.error.set('مخاطبان را کامل انتخاب کنید.');
      return;
    }
    this.busy.set(true);
    this.api
      .createSurvey({
        title: this.title().trim(), description: this.description().trim() || null, anonymous: this.anonymous(),
        audience: { type: t, grade_id: this.gradeId(), classroom_id: this.classroomId(), who: t === 'staff' ? ['staff'] : this.who() },
        questions: this.questions().map((q) => ({ text: q.text.trim(), type: q.type, required: q.required, options: q.type === 'choice' ? q.optionsText.split('\n').map((x) => x.trim()).filter(Boolean) : [] })),
      })
      .subscribe({
        next: () => {
          this.toast.success('نظرسنجی ذخیره شد. برای ارسال به مخاطبان، آن را باز کنید.');
          this.router.navigate(['/comms/surveys']);
        },
        error: (e) => {
          this.busy.set(false);
          this.error.set(extractError(e, 'ذخیره انجام نشد.'));
        },
      });
  }
}

/** شرکت در نظرسنجی */
@Component({
  selector: 'app-survey-respond',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-2xl">
      <a routerLink="/comms/inbox" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← صندوق پیام</a>
      @if (s(); as sv) {
        <h1 class="mb-1 mt-2 text-xl font-bold">{{ sv.title }}</h1>
        @if (sv.description) { <p class="mb-2 text-sm text-slate-600 dark:text-slate-400">{{ sv.description }}</p> }
        <p class="mb-4 text-xs text-slate-500">{{ sv.anonymous ? 'این نظرسنجی ناشناس است و هویت شما ذخیره نمی‌شود.' : 'پاسخ شما با نام ثبت می‌شود.' }}</p>

        @if (sv.responded || done()) {
          <p class="card p-5 text-center" role="status">پاسخ شما ثبت شد. سپاسگزاریم.</p>
        } @else if (sv.status !== 'open') {
          <p class="card p-5 text-center">این نظرسنجی بسته شده است.</p>
        } @else {
          <form class="space-y-4" (ngSubmit)="submit()">
            @for (q of sv.questions; track q.id; let i = $index) {
              <fieldset class="card p-4">
                <legend class="px-1 font-medium">{{ i + 1 }}. {{ q.text }}@if (q.required) { <span class="text-red-600"> *</span> }</legend>
                @switch (q.type) {
                  @case ('rating') {
                    <div class="flex gap-2" role="radiogroup" [attr.aria-label]="q.text">
                      @for (n of [1, 2, 3, 4, 5]; track n) {
                        <label class="flex size-10 cursor-pointer items-center justify-center rounded-lg border text-sm" [class.border-brand-500]="answers()[q.id] === n" [class.bg-brand-50]="answers()[q.id] === n">
                          <input type="radio" class="sr-only" [name]="q.id" [checked]="answers()[q.id] === n" (change)="set(q.id, n)" />{{ fa(n) }}
                        </label>
                      }
                    </div>
                  }
                  @case ('choice') {
                    <div class="space-y-1">
                      @for (o of q.options; track $index; let oi = $index) {
                        <label class="flex items-center gap-2 text-sm"><input type="radio" class="accent-brand-600" [name]="q.id" [checked]="answers()[q.id] === oi" (change)="set(q.id, oi)" /> {{ o }}</label>
                      }
                    </div>
                  }
                  @case ('yesno') {
                    <div class="flex gap-4 text-sm">
                      <label class="flex items-center gap-2"><input type="radio" class="accent-brand-600" [name]="q.id" [checked]="answers()[q.id] === true" (change)="set(q.id, true)" /> بله</label>
                      <label class="flex items-center gap-2"><input type="radio" class="accent-brand-600" [name]="q.id" [checked]="answers()[q.id] === false" (change)="set(q.id, false)" /> خیر</label>
                    </div>
                  }
                  @default {
                    <textarea rows="3" class="input" [attr.aria-label]="q.text" [ngModel]="answers()[q.id] ?? ''" (ngModelChange)="set(q.id, $event)" [ngModelOptions]="{ standalone: true }"></textarea>
                  }
                }
              </fieldset>
            }
            @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
            <button type="submit" class="btn btn-primary" [disabled]="busy()">ثبت پاسخ</button>
          </form>
        }
      } @else {
        <p class="mt-6 text-center text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class SurveyRespondComponent implements OnInit {
  private api = inject(CommsService);
  private route = inject(ActivatedRoute);

  fa = faDigits;
  id = Number(this.route.snapshot.paramMap.get('id'));
  s = signal<any>(null);
  answers = signal<Record<string, any>>({});
  busy = signal(false);
  done = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.api.survey(this.id).subscribe({ next: (r) => this.s.set(r), error: (e) => this.error.set(extractError(e, 'این نظرسنجی برای شما در دسترس نیست.')) });
  }

  set(id: string, v: any): void {
    this.answers.update((a) => ({ ...a, [id]: v }));
  }

  submit(): void {
    this.error.set('');
    this.busy.set(true);
    this.api.respond(this.id, this.answers()).subscribe({
      next: () => {
        this.busy.set(false);
        this.done.set(true);
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(extractError(e, 'ثبت پاسخ انجام نشد.'));
      },
    });
  }
}

/** نتایج نظرسنجی (مدیر) */
@Component({
  selector: 'app-survey-results',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/comms/surveys" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← نظرسنجی‌ها</a>
      @if (r(); as d) {
        <h1 class="mb-1 mt-2 text-xl font-bold">{{ d.survey.title }}</h1>
        <p class="mb-4 text-sm text-slate-500">{{ fa(d.responses) }} پاسخ از {{ fa(d.targets) }} نفر · {{ d.survey.anonymous ? 'ناشناس' : 'با نام' }}</p>
        @for (q of d.questions; track q.id; let i = $index) {
          <section class="card mb-3 p-4">
            <h2 class="mb-2 font-bold">{{ fa(i + 1) }}. {{ q.text }} <span class="text-xs font-normal text-slate-500">({{ fa(q.answered) }} پاسخ)</span></h2>
            @if (q.type === 'rating') {
              <p class="mb-2 text-sm">میانگین: <strong>{{ q.average === null ? '—' : fa(q.average) }}</strong> از ۵</p>
              @for (n of [5, 4, 3, 2, 1]; track n) { <div class="flex items-center gap-2 text-xs"><span class="w-4">{{ fa(n) }}</span><div class="h-3 rounded bg-brand-500" [style.width.%]="pct(q.distribution[n], q.answered)"></div><span>{{ fa(q.distribution[n]) }}</span></div> }
            } @else if (q.counts) {
              @for (k of keys(q.counts); track k) { <div class="flex items-center gap-2 text-sm"><span class="w-40 truncate">{{ k }}</span><div class="h-3 rounded bg-brand-500" [style.width.%]="pct(q.counts[k], q.answered)"></div><span>{{ fa(q.counts[k]) }}</span></div> }
            } @else {
              <ul class="max-h-60 space-y-1 overflow-y-auto text-sm">@for (t of q.texts; track $index) { <li class="rounded bg-slate-50 px-2 py-1 dark:bg-slate-900/60">{{ t }}</li> } @empty { <li class="text-slate-500">پاسخی ثبت نشده.</li> }</ul>
            }
          </section>
        }
      } @else {
        <p class="mt-6 text-center text-slate-500">در حال بارگذاری…</p>
      }
    </div>
  `,
})
export class SurveyResultsComponent implements OnInit {
  private api = inject(CommsService);
  private route = inject(ActivatedRoute);

  fa = faDigits;
  r = signal<any>(null);

  ngOnInit(): void {
    this.api.surveyResults(Number(this.route.snapshot.paramMap.get('id'))).subscribe({ next: (d) => this.r.set(d), error: () => {} });
  }

  keys(o: Record<string, number>): string[] {
    return Object.keys(o);
  }

  pct(v: number, total: number): number {
    return total ? Math.round((v / total) * 100) : 0;
  }
}
