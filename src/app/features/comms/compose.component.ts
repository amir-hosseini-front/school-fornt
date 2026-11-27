import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { CATEGORY_LABELS, CHANNEL_LABELS, KIND_LABELS, extractError } from './comms.models';
import { CommsService } from './comms.service';

/** ارسال پیام گروهی، اطلاعیه رسمی و بخشنامه (فوری، زمان‌بندی‌شده یا پیش‌نویس) */
@Component({
  selector: 'app-compose',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/comms" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← پیام‌های ارسالی</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">ارسال پیام یا اطلاعیه</h1>

      @if (meta(); as m) {
        <form class="space-y-5" (ngSubmit)="submit()">
          <section class="card grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <label class="label" for="cp-kind">نوع</label>
              <select id="cp-kind" class="input" [ngModel]="kind()" (ngModelChange)="kind.set($event)" [ngModelOptions]="{ standalone: true }">
                @for (k of m.kinds; track k) { <option [value]="k">{{ kinds[k] }}</option> }
              </select>
            </div>
            <div>
              <label class="label" for="cp-cat">دسته</label>
              <select id="cp-cat" class="input" [ngModel]="category()" (ngModelChange)="category.set($event)" [ngModelOptions]="{ standalone: true }">
                @for (c of m.categories; track c) { <option [value]="c">{{ cats[c] }}</option> }
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="label" for="cp-tpl">استفاده از قالب آماده</label>
              <select id="cp-tpl" class="input" [ngModel]="templateId()" (ngModelChange)="applyTemplate($event)" [ngModelOptions]="{ standalone: true }">
                <option [ngValue]="null">— بدون قالب —</option>
                @for (t of m.templates; track t.id) { <option [ngValue]="t.id">{{ t.name }}</option> }
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="label" for="cp-title">عنوان <span class="text-red-600">*</span></label>
              <input id="cp-title" type="text" class="input" [ngModel]="title()" (ngModelChange)="title.set($event)" [ngModelOptions]="{ standalone: true }" />
            </div>
            <div class="sm:col-span-2">
              <label class="label" for="cp-body">متن <span class="text-red-600">*</span></label>
              <textarea id="cp-body" rows="5" class="input" [ngModel]="body()" (ngModelChange)="body.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
              <p class="mt-1 text-xs text-slate-500">متغیرها: {{ '{recipient_name}' }} نام گیرنده، {{ '{student_name}' }} نام دانش‌آموز، {{ '{school}' }} مدرسه، {{ '{date}' }} تاریخ امروز.</p>
            </div>
          </section>

          <section class="card space-y-4 p-5">
            <h2 class="font-bold">مخاطبان</h2>
            <div>
              <label class="label" for="cp-aud">ارسال برای</label>
              <select id="cp-aud" class="input" [ngModel]="audType()" (ngModelChange)="setAudType($event)" [ngModelOptions]="{ standalone: true }">
                <option value="classroom">یک کلاس</option>
                <option value="students">دانش‌آموزان منتخب</option>
                @if (m.is_manager) {
                  <option value="grade">یک پایه</option>
                  <option value="school">کل مدرسه</option>
                  <option value="staff">کارکنان</option>
                }
              </select>
            </div>
            @if (audType() === 'classroom' || audType() === 'students') {
              <div>
                <label class="label" for="cp-class">کلاس</label>
                <select id="cp-class" class="input" [ngModel]="classroomId()" (ngModelChange)="onClass($event)" [ngModelOptions]="{ standalone: true }">
                  <option [ngValue]="null">انتخاب کنید</option>
                  @for (c of m.classrooms; track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
                </select>
              </div>
            }
            @if (audType() === 'students') {
              <div class="grid gap-1 sm:grid-cols-2">
                @for (s of roster(); track s.id) {
                  <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [checked]="studentIds().includes(s.id)" (change)="toggleStudent(s.id)" /> {{ s.full_name }}</label>
                } @empty { <p class="text-sm text-slate-500">ابتدا کلاس را انتخاب کنید.</p> }
              </div>
            }
            @if (audType() === 'grade') {
              <div>
                <label class="label" for="cp-grade">پایه</label>
                <select id="cp-grade" class="input" [ngModel]="gradeId()" (ngModelChange)="gradeId.set($event); doPreview()" [ngModelOptions]="{ standalone: true }">
                  <option [ngValue]="null">انتخاب کنید</option>
                  @for (g of m.grades; track g.id) { <option [ngValue]="g.id">{{ g.name }}</option> }
                </select>
              </div>
            }
            @if (audType() !== 'staff') {
              <fieldset>
                <legend class="label">گیرندگان</legend>
                <div class="flex flex-wrap gap-4 text-sm">
                  <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [checked]="who().includes('guardians')" (change)="toggleWho('guardians')" /> اولیا</label>
                  <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [checked]="who().includes('students')" (change)="toggleWho('students')" /> دانش‌آموزان</label>
                  @if (m.is_manager) { <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [checked]="who().includes('staff')" (change)="toggleWho('staff')" /> {{ audType() === 'school' ? 'همه کارکنان' : 'معلم‌های مربوط' }}</label> }
                </div>
              </fieldset>
            }
            @if (preview(); as p) {
              <p class="rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-900/60" role="status">
                {{ fa(p.total) }} گیرنده ({{ fa(p.guardians) }} ولی، {{ fa(p.students) }} دانش‌آموز، {{ fa(p.staff) }} کارمند).
                @if (p.without_account) { {{ fa(p.without_account) }} نفر حساب کاربری ندارند و فقط پیامک می‌گیرند. }
                @if (p.without_mobile) { {{ fa(p.without_mobile) }} نفر شماره موبایل ندارند. }
              </p>
            }
          </section>

          <section class="card space-y-4 p-5">
            <fieldset>
              <legend class="label">کانال‌های ارسال</legend>
              <div class="flex flex-wrap gap-4 text-sm">
                @for (c of channelKeys; track c) {
                  <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-brand-600" [checked]="channels().includes(c)" (change)="toggleChannel(c)" /> {{ chLabels[c] }}</label>
                }
              </div>
              <p class="mt-1 text-xs text-slate-500">پیامک و ایمیل در ساعات سکوت مدرسه ({{ fa(m.settings.quiet_start) }} تا {{ fa(m.settings.quiet_end) }}) تا پایان آن به تعویق می‌افتد{{ m.settings.urgent_bypass ? '؛ دسته «فوری» معاف است' : '' }}. ارسال واقعی بعد از اتصال درگاه انجام می‌شود.</p>
            </fieldset>
            @if (m.is_manager) {
              <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="requiresAck()" (ngModelChange)="requiresAck.set($event)" [ngModelOptions]="{ standalone: true }" /> نیاز به تأیید دریافت توسط گیرنده</label>
            }
            <fieldset>
              <legend class="label">زمان ارسال</legend>
              <div class="flex flex-wrap items-center gap-4 text-sm">
                <label class="flex items-center gap-2"><input type="radio" name="cp-when" class="accent-brand-600" [checked]="when() === 'now'" (change)="when.set('now')" /> همین حالا</label>
                <label class="flex items-center gap-2"><input type="radio" name="cp-when" class="accent-brand-600" [checked]="when() === 'later'" (change)="when.set('later')" /> زمان‌بندی</label>
                @if (when() === 'later') {
                  <input type="datetime-local" dir="ltr" class="input w-auto" aria-label="زمان ارسال" [ngModel]="scheduledAt()" (ngModelChange)="scheduledAt.set($event)" [ngModelOptions]="{ standalone: true }" />
                }
              </div>
            </fieldset>
          </section>

          @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
          <div class="flex flex-wrap justify-end gap-2">
            <button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="submit('draft')">ذخیره پیش‌نویس</button>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ when() === 'now' ? 'ارسال' : 'زمان‌بندی' }}</button>
          </div>
        </form>
      } @else {
        <p class="text-center text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class ComposeComponent implements OnInit {
  private api = inject(CommsService);
  private router = inject(Router);
  private toast = inject(ToastService);

  fa = faDigits;
  kinds = KIND_LABELS;
  cats = CATEGORY_LABELS;
  chLabels = CHANNEL_LABELS;
  channelKeys = ['inapp', 'sms', 'email'];

  meta = signal<any>(null);
  kind = signal('message');
  category = signal('general');
  templateId = signal<number | null>(null);
  title = signal('');
  body = signal('');
  audType = signal<'school' | 'grade' | 'classroom' | 'students' | 'staff'>('classroom');
  classroomId = signal<number | null>(null);
  gradeId = signal<number | null>(null);
  studentIds = signal<number[]>([]);
  roster = signal<{ id: number; full_name: string }[]>([]);
  who = signal<string[]>(['guardians']);
  channels = signal<string[]>(['inapp', 'sms']);
  requiresAck = signal(false);
  when = signal<'now' | 'later'>('now');
  scheduledAt = signal('');
  preview = signal<any>(null);
  busy = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.api.meta().subscribe({ next: (m) => this.meta.set(m), error: (e) => this.error.set(extractError(e, 'دریافت اطلاعات انجام نشد.')) });
  }

  applyTemplate(id: number | null): void {
    this.templateId.set(id);
    const t = this.meta()?.templates.find((x: any) => x.id === id);
    if (t) {
      this.title.set(t.title);
      this.body.set(t.body);
      this.category.set(t.category);
    }
  }

  setAudType(v: any): void {
    this.audType.set(v);
    this.preview.set(null);
    if (v === 'students' && this.classroomId()) this.api.roster(this.classroomId()!).subscribe({ next: (r) => this.roster.set(r.data), error: () => {} });
    if (v === 'staff') this.who.set(['staff']);
    else if (this.who().length === 0 || this.who().join() === 'staff') this.who.set(['guardians']);
    this.doPreview();
  }

  onClass(id: number | null): void {
    this.classroomId.set(id);
    this.studentIds.set([]);
    this.roster.set([]);
    if (id && this.audType() === 'students') {
      this.api.roster(id).subscribe({ next: (r) => this.roster.set(r.data), error: () => {} });
    }
    this.doPreview();
  }

  toggleStudent(id: number): void {
    this.studentIds.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
    this.doPreview();
  }

  toggleWho(w: string): void {
    this.who.update((a) => (a.includes(w) ? a.filter((x) => x !== w) : [...a, w]));
    this.doPreview();
  }

  toggleChannel(c: string): void {
    this.channels.update((a) => (a.includes(c) ? a.filter((x) => x !== c) : [...a, c]));
  }

  private audience(): any {
    const t = this.audType();
    return { type: t, who: this.who(), classroom_id: this.classroomId(), grade_id: this.gradeId(), student_ids: this.studentIds() };
  }

  private ready(): boolean {
    const t = this.audType();
    return t === 'school' || t === 'staff' || (t === 'classroom' && !!this.classroomId()) || (t === 'grade' && !!this.gradeId()) || (t === 'students' && this.studentIds().length > 0);
  }

  doPreview(): void {
    if (!this.ready()) {
      this.preview.set(null);
      return;
    }
    this.api.preview(this.audience()).subscribe({ next: (r) => this.preview.set(r), error: () => this.preview.set(null) });
  }

  submit(forceMode?: 'draft'): void {
    this.error.set('');
    if (!this.title().trim() || !this.body().trim()) {
      this.error.set('عنوان و متن را وارد کنید.');
      return;
    }
    if (!this.ready()) {
      this.error.set('مخاطبان را مشخص کنید.');
      return;
    }
    if (!this.channels().length) {
      this.error.set('حداقل یک کانال ارسال را انتخاب کنید.');
      return;
    }
    const mode = forceMode ?? (this.when() === 'later' ? 'schedule' : 'send');
    if (mode === 'schedule' && !this.scheduledAt()) {
      this.error.set('زمان ارسال را انتخاب کنید.');
      return;
    }
    this.busy.set(true);
    this.api
      .createBroadcast({
        kind: this.kind(), category: this.category(), title: this.title().trim(), body: this.body().trim(), audience: this.audience(),
        channels: this.channels(), mode, scheduled_at: mode === 'schedule' ? this.scheduledAt() : null, requires_ack: this.requiresAck(),
      })
      .subscribe({
        next: (r) => {
          this.toast.success(mode === 'send' ? `برای ${faDigits(r.recipients)} گیرنده ارسال شد.` : mode === 'schedule' ? 'پیام زمان‌بندی شد.' : 'پیش‌نویس ذخیره شد.');
          this.router.navigate(['/comms/broadcasts', r.broadcast.id]);
        },
        error: (e) => {
          this.busy.set(false);
          this.error.set(extractError(e, 'ارسال انجام نشد.'));
        },
      });
  }
}
