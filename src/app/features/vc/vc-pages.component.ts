import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { ACCESS_LABELS, STATUS_LABELS, VcService, extractError } from './vc.service';

/** فهرست کلاس‌های آنلاین (معلم/مدیر: مدیریت؛ دانش‌آموز: ورود) */
@Component({
  selector: 'app-vc-list',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">کلاس‌های آنلاین</h1>
        <div class="flex gap-2">
          <a routerLink="/vc/recordings" class="btn btn-secondary">آرشیو ضبط‌ها</a>
          @if (teacher()) { <a routerLink="/vc/new" class="btn btn-primary">جلسه جدید</a> }
        </div>
      </div>
      <div class="mb-3 flex gap-1 border-b border-slate-200 dark:border-slate-800" role="tablist">
        @for (t of tabs; track t.key) {
          <button type="button" role="tab" class="-mb-px border-b-2 px-4 py-2 text-sm font-medium" [class.border-brand-600]="scope() === t.key" [class.text-brand-700]="scope() === t.key"
            [class.border-transparent]="scope() !== t.key" [attr.aria-selected]="scope() === t.key" (click)="scope.set(t.key); load()">{{ t.label }}</button>
        }
      </div>
      <ul class="space-y-2">
        @for (x of rows(); track x.id) {
          <li class="card flex flex-wrap items-center justify-between gap-2 p-3">
            <span>
              <a [routerLink]="['/vc', x.id]" class="font-bold hover:text-brand-700">{{ x.title }}</a>
              <span class="badge ms-2" [class.bg-red-100]="x.status === 'live'" [class.text-red-800]="x.status === 'live'">{{ st[x.status] }}</span>
              <span class="block text-xs text-slate-500">{{ x.classroom }}@if (x.subject) { — {{ x.subject }} } · {{ x.teacher }} · {{ x.starts_at | jalaliTime }}</span>
            </span>
            <span class="flex flex-wrap gap-1">
              @if (x.status === 'live' || x.status === 'scheduled') { <a [routerLink]="['/vc', x.id]" class="btn btn-primary px-3 py-1">{{ x.status === 'live' ? 'ورود به کلاس' : 'ورود به اتاق' }}</a> }
              @else { <a [routerLink]="['/vc', x.id]" class="btn btn-secondary px-3 py-1">مشاهده</a> }
              @if (teacher() && x.status === 'scheduled') { <button type="button" class="btn btn-ghost px-2 py-1" (click)="cancel(x)">لغو</button> }
            </span>
          </li>
        } @empty {
          <li class="card px-4 py-10 text-center text-slate-500">{{ loading() ? 'در حال بارگذاری…' : 'جلسه‌ای وجود ندارد.' }}</li>
        }
      </ul>
    </div>
  `,
})
export class VcListComponent implements OnInit {
  private api = inject(VcService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  st = STATUS_LABELS;
  teacher = computed(() => this.auth.can('vc.manage|vc.teach'));
  tabs: { key: 'upcoming' | 'past'; label: string }[] = [{ key: 'upcoming', label: 'پیش‌رو' }, { key: 'past', label: 'گذشته' }];
  scope = signal<'upcoming' | 'past'>('upcoming');
  rows = signal<any[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.sessions({ scope: this.scope() }).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.toast.error(extractError(e, 'دریافت جلسه‌ها انجام نشد.'));
      },
    });
  }

  cancel(x: any): void {
    if (!confirm('این جلسه لغو شود و به دانش‌آموزان اطلاع داده شود؟')) return;
    this.api.action(x.id, 'cancel').subscribe({ next: () => this.load(), error: (e) => this.toast.error(extractError(e, 'لغو انجام نشد.')) });
  }
}

/** ساخت جلسه جدید */
@Component({
  selector: 'app-vc-form',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/vc" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← کلاس‌های آنلاین</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">جلسه جدید</h1>
      @if (meta(); as m) {
        <form class="card grid gap-4 p-5 sm:grid-cols-2" (ngSubmit)="save()">
          <div class="sm:col-span-2">
            <label class="label" for="vc-title">عنوان</label>
            <input id="vc-title" type="text" class="input" [ngModel]="title()" (ngModelChange)="title.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div>
            <label class="label" for="vc-class">کلاس</label>
            <select id="vc-class" class="input" [ngModel]="classroomId()" (ngModelChange)="classroomId.set($event)" [ngModelOptions]="{ standalone: true }">
              <option [ngValue]="null">انتخاب کنید</option>
              @for (c of m.classrooms; track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
            </select>
          </div>
          <div>
            <label class="label" for="vc-sub">درس</label>
            <select id="vc-sub" class="input" [ngModel]="subjectId()" (ngModelChange)="subjectId.set($event)" [ngModelOptions]="{ standalone: true }">
              <option [ngValue]="null">—</option>
              @for (s of m.subjects; track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
            </select>
          </div>
          @if (m.is_manager) {
            <div class="sm:col-span-2">
              <label class="label" for="vc-staff">معلم</label>
              <select id="vc-staff" class="input" [ngModel]="staffId()" (ngModelChange)="staffId.set($event)" [ngModelOptions]="{ standalone: true }">
                <option [ngValue]="null">خودم</option>
                @for (t of m.staff; track t.id) { <option [ngValue]="t.id">{{ t.full_name }}</option> }
              </select>
            </div>
          }
          <div>
            <span class="label">تاریخ</span>
            <app-jalali-date-input name="vc-date" [ngModel]="date()" (ngModelChange)="date.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div><label class="label" for="vc-from">شروع</label><input id="vc-from" type="time" dir="ltr" class="input" [ngModel]="from()" (ngModelChange)="from.set($event)" [ngModelOptions]="{ standalone: true }" /></div>
            <div><label class="label" for="vc-to">پایان</label><input id="vc-to" type="time" dir="ltr" class="input" [ngModel]="to()" (ngModelChange)="to.set($event)" [ngModelOptions]="{ standalone: true }" /></div>
          </div>
          <div class="sm:col-span-2">
            <label class="label" for="vc-prov">سرویس برگزاری</label>
            <select id="vc-prov" class="input" [ngModel]="provider()" (ngModelChange)="provider.set($event)" [ngModelOptions]="{ standalone: true }">
              <option value="jitsi">داخل سامانه (Jitsi Meet — {{ m.jitsi_domain }})</option>
              <option value="external">سرویس بیرونی (زوم، گوگل میت، …)</option>
            </select>
          </div>
          @if (provider() === 'external') {
            <div class="sm:col-span-2">
              <label class="label" for="vc-url">لینک جلسه</label>
              <input id="vc-url" type="url" dir="ltr" class="input" placeholder="https://" [ngModel]="url()" (ngModelChange)="url.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
          }
          <div class="sm:col-span-2">
            <label class="label" for="vc-desc">توضیحات</label>
            <textarea id="vc-desc" rows="2" class="input" [ngModel]="description()" (ngModelChange)="description.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
          </div>
          <div>
            <label class="label" for="vc-min">حداقل مدت حضور برای «حاضر» (دقیقه)</label>
            <input id="vc-min" type="number" min="1" max="240" class="input" [ngModel]="minMinutes()" (ngModelChange)="minMinutes.set($event)" [ngModelOptions]="{ standalone: true }" />
          </div>
          <div class="space-y-1 text-sm">
            <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="allowRec()" (ngModelChange)="allowRec.set($event)" [ngModelOptions]="{ standalone: true }" /> ضبط جلسه مجاز است (به دانش‌آموزان اعلام می‌شود)</label>
            <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="chat()" (ngModelChange)="chat.set($event)" [ngModelOptions]="{ standalone: true }" /> چت عمومی باز باشد</label>
            <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="draw()" (ngModelChange)="draw.set($event)" [ngModelOptions]="{ standalone: true }" /> دانش‌آموزان روی تخته بنویسند</label>
            <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="notify()" (ngModelChange)="notify.set($event)" [ngModelOptions]="{ standalone: true }" /> ارسال لینک و زمان برای دانش‌آموزان</label>
          </div>
          @if (error()) { <p class="field-error sm:col-span-2" role="alert">{{ error() }}</p> }
          <div class="flex justify-end gap-2 sm:col-span-2">
            <a routerLink="/vc" class="btn btn-secondary">انصراف</a>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">ذخیره</button>
          </div>
        </form>
      } @else {
        <p class="text-center text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class VcFormComponent implements OnInit {
  private api = inject(VcService);
  private router = inject(Router);
  private toast = inject(ToastService);

  meta = signal<any>(null);
  title = signal('');
  classroomId = signal<number | null>(null);
  subjectId = signal<number | null>(null);
  staffId = signal<number | null>(null);
  date = signal<string | null>(null);
  from = signal('17:00');
  to = signal('18:00');
  provider = signal<'jitsi' | 'external'>('jitsi');
  url = signal('');
  description = signal('');
  minMinutes = signal(10);
  allowRec = signal(false);
  chat = signal(true);
  draw = signal(false);
  notify = signal(true);
  busy = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.api.meta().subscribe({ next: (m) => this.meta.set(m), error: (e) => this.error.set(extractError(e, 'دریافت اطلاعات انجام نشد.')) });
  }

  save(): void {
    this.error.set('');
    if (!this.title().trim() || !this.classroomId() || !this.date() || !this.from() || !this.to()) {
      this.error.set('عنوان، کلاس، تاریخ و ساعت‌ها را وارد کنید.');
      return;
    }
    this.busy.set(true);
    this.api
      .createSession({
        title: this.title().trim(), classroom_id: this.classroomId(), subject_id: this.subjectId(), staff_id: this.staffId(),
        starts_at: `${this.date()} ${this.from()}`, ends_at: `${this.date()} ${this.to()}`, provider: this.provider(),
        external_url: this.provider() === 'external' ? this.url().trim() : null, description: this.description().trim() || null,
        min_minutes: this.minMinutes(), allow_recording: this.allowRec(), chat_enabled: this.chat(), student_draw: this.draw(), notify: this.notify(),
      })
      .subscribe({
        next: (r) => {
          this.toast.success('جلسه ساخته شد.' + (r.notified ? ` لینک برای ${faDigits(r.notified)} نفر ارسال شد.` : ''));
          this.router.navigate(['/vc', r.session.id]);
        },
        error: (e) => {
          this.busy.set(false);
          this.error.set(extractError(e, 'ذخیره انجام نشد.'));
        },
      });
  }
}

/** آرشیو ضبط‌ها */
@Component({
  selector: 'app-vc-recordings',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-4xl">
      <a routerLink="/vc" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← کلاس‌های آنلاین</a>
      <h1 class="mb-3 mt-2 text-xl font-bold">آرشیو ضبط جلسه‌ها</h1>
      <input type="search" class="input mb-3 w-64" placeholder="جستجوی عنوان" aria-label="جستجو" [ngModel]="q()" (ngModelChange)="q.set($event)" (keyup.enter)="load()" />

      @if (playing(); as p) {
        <section class="card mb-4 p-3" aria-label="پخش ضبط">
          <p class="mb-2 font-bold">{{ playingTitle() }}</p>
          @if (p.kind === 'file') { <video controls class="max-h-[70vh] w-full rounded-lg bg-black" [src]="p.url" preload="metadata"></video> }
          @else { <a [href]="p.url" target="_blank" rel="noopener noreferrer" class="btn btn-primary">باز کردن لینک ضبط</a> }
          <button type="button" class="btn btn-ghost mt-2 px-2 py-1" (click)="playing.set(null)">بستن پخش‌کننده</button>
        </section>
      }

      <ul class="space-y-2">
        @for (r of rows(); track r.id) {
          <li class="card flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
            <span><strong>{{ r.title }}</strong><span class="block text-xs text-slate-500">{{ r.classroom }} · {{ r.session_title }}@if (r.date) { · {{ r.date }} } · {{ r.kind === 'file' ? 'فایل' : 'لینک' }}@if (host()) { · {{ acc[r.access] }} }</span></span>
            <span class="flex gap-1">
              <button type="button" class="btn btn-primary px-3 py-1" (click)="play(r)">تماشا</button>
              @if (host()) { <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(r)" [attr.aria-label]="'حذف ' + r.title">حذف</button> }
            </span>
          </li>
        } @empty { <li class="card px-4 py-10 text-center text-slate-500">{{ loading() ? 'در حال بارگذاری…' : 'ضبطی در دسترس نیست.' }}</li> }
      </ul>
    </div>
  `,
})
export class VcRecordingsComponent implements OnInit {
  private api = inject(VcService);
  private toast = inject(ToastService);

  acc = ACCESS_LABELS;
  rows = signal<any[]>([]);
  host = signal(false);
  loading = signal(true);
  q = signal('');
  playing = signal<{ kind: string; url: string } | null>(null);
  playingTitle = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.recordings({ q: this.q().trim() }).subscribe({
      next: (r) => {
        this.rows.set(r.data);
        this.host.set(r.is_host);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت ضبط‌ها انجام نشد.');
      },
    });
  }

  play(r: any): void {
    this.api.play(r.id).subscribe({
      next: (p) => {
        this.playingTitle.set(r.title);
        this.playing.set(p);
      },
      error: (e) => this.toast.error(extractError(e, 'دسترسی به این ضبط ممکن نیست.')),
    });
  }

  remove(r: any): void {
    if (!confirm(`ضبط «${r.title}» حذف شود؟`)) return;
    this.api.deleteRecording(r.id).subscribe({ next: () => this.load(), error: (e) => this.toast.error(extractError(e, 'حذف انجام نشد.')) });
  }
}
