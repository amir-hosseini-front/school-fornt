import { Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import { ACCESS_LABELS, STATUS_LABELS, VcService, extractError } from './vc.service';
import { VcBoardComponent } from './vc-board.component';

type Tab = 'chat' | 'polls' | 'board' | 'files' | 'people' | 'recordings';

/** اتاق کلاس مجازی: ویدئو، چت و پرسش، نظرسنجی/آزمون کوتاه، تخته سفید، فایل‌ها، حاضرین و ضبط‌ها */
@Component({
  selector: 'app-vc-room',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliTimePipe, VcBoardComponent],
  template: `
    <div class="mx-auto max-w-7xl">
      <a routerLink="/vc" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← کلاس‌های آنلاین</a>
      @if (s(); as x) {
        <div class="mb-3 mt-1 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 class="text-xl font-bold">{{ x.title }}</h1>
            <p class="text-sm text-slate-500">{{ x.classroom }}@if (x.subject) { — {{ x.subject }} } · {{ x.teacher }} · {{ x.starts_at | jalaliTime }} <span class="badge ms-1" [class.bg-red-100]="x.status === 'live'" [class.text-red-800]="x.status === 'live'">{{ st[x.status] }}</span></p>
          </div>
          @if (x.role === 'host') {
            <div class="flex flex-wrap gap-2">
              @if (x.status === 'scheduled') { <button type="button" class="btn btn-primary" (click)="act('start')">شروع جلسه</button> }
              @if (x.status === 'live') { <button type="button" class="btn btn-danger" (click)="act('end')">پایان جلسه</button> }
              @if (x.status === 'scheduled' || x.status === 'live') { <button type="button" class="btn btn-secondary" (click)="notify()">ارسال لینک برای دانش‌آموزان</button> }
            </div>
          }
        </div>
        @if (x.allow_recording) { <p class="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="note">این جلسه ممکن است توسط معلم ضبط شود.</p> }
        @if (ended()) { <p class="mb-3 rounded-lg bg-slate-100 px-3 py-2 text-sm dark:bg-slate-800" role="status">این جلسه به پایان رسیده است.</p> }

        <div class="grid gap-4 lg:grid-cols-[1fr_24rem]">
          <section aria-label="جلسه ویدئویی">
            @if (!joined()) {
              <div class="card flex flex-col items-center gap-3 px-4 py-14 text-center">
                <p class="text-slate-600 dark:text-slate-300">{{ x.description || 'برای شرکت در کلاس روی دکمه زیر بزنید.' }}</p>
                @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
                <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="low()" (ngModelChange)="low.set($event)" /> اینترنت ضعیف دارم (فقط صدا و کیفیت کم)</label>
                <button type="button" class="btn btn-primary" [disabled]="joining() || ended()" (click)="join()">{{ joining() ? 'در حال ورود…' : x.role === 'host' ? 'شروع و ورود به جلسه' : 'ورود به کلاس' }}</button>
              </div>
            } @else if (frame(); as f) {
              <div class="overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-800" style="aspect-ratio: 16 / 9">
                <iframe [src]="f" class="size-full" title="کلاس ویدئویی" allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"></iframe>
              </div>
              <p class="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>اشتراک صفحه، دست‌بالابردن و چت تصویری از داخل خود پنجره ویدئو در دسترس است.</span>
                <button type="button" class="btn btn-ghost px-2 py-1" (click)="leave()">خروج از جلسه</button>
              </p>
            } @else {
              <div class="card flex flex-col items-center gap-3 px-4 py-14 text-center">
                <p>این جلسه روی سرویس بیرونی برگزار می‌شود.</p>
                <a [href]="extUrl()" target="_blank" rel="noopener noreferrer" class="btn btn-primary">باز کردن جلسه در پنجره جدید</a>
                <button type="button" class="btn btn-ghost px-2 py-1" (click)="leave()">خروج</button>
              </div>
            }
          </section>

          <aside class="card flex min-h-[28rem] flex-col p-0" aria-label="ابزارهای کلاس">
            <div class="flex flex-wrap border-b border-slate-200 text-sm dark:border-slate-800" role="tablist">
              @for (t of tabs(); track t.key) {
                <button type="button" role="tab" class="border-b-2 px-3 py-2 font-medium" [class.border-brand-600]="tab() === t.key" [class.text-brand-700]="tab() === t.key"
                  [class.border-transparent]="tab() !== t.key" [attr.aria-selected]="tab() === t.key" (click)="setTab(t.key)">{{ t.label }}</button>
              }
            </div>

            <div class="flex-1 overflow-y-auto p-3 text-sm">
              @switch (tab()) {
                @case ('chat') {
                  <ul #chatList class="mb-3 max-h-96 space-y-2" aria-live="polite">
                    @for (m of msgs(); track m.id) {
                      <li class="rounded-lg px-2 py-1" [class]="m.kind === 'question' ? 'bg-amber-50 dark:bg-amber-950/30' : 'bg-slate-50 dark:bg-slate-900/60'">
                        <span class="block text-xs text-slate-500">{{ m.name }}@if (m.is_host) { (معلم) }@if (m.kind === 'question') { · پرسش }</span>
                        {{ m.body }}
                        @if (m.answer) { <span class="mt-1 block rounded bg-emerald-50 px-2 py-1 text-xs text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">پاسخ {{ m.answered_by }}: {{ m.answer }}</span> }
                        @else if (x.role === 'host' && m.kind === 'question') {
                          <span class="mt-1 flex gap-1"><input type="text" class="input py-1 text-xs" placeholder="پاسخ…" [attr.aria-label]="'پاسخ به پرسش ' + m.id" [ngModel]="answers()[m.id] ?? ''" (ngModelChange)="setAnswer(m.id, $event)" [ngModelOptions]="{ standalone: true }" /><button type="button" class="btn btn-secondary px-2 py-1 text-xs" (click)="sendAnswer(m.id)">ارسال</button></span>
                        }
                      </li>
                    } @empty { <li class="text-center text-slate-500">هنوز پیامی نیست.</li> }
                  </ul>
                  @if (!ended()) {
                    <form class="flex flex-col gap-2" (ngSubmit)="sendMsg()">
                      <textarea rows="2" class="input" aria-label="متن پیام" [ngModel]="msgBody()" (ngModelChange)="msgBody.set($event)" [ngModelOptions]="{ standalone: true }" maxlength="1000"></textarea>
                      <div class="flex items-center justify-between gap-2">
                        <label class="flex items-center gap-1 text-xs"><input type="checkbox" class="accent-brand-600" [ngModel]="asQuestion()" (ngModelChange)="asQuestion.set($event)" [ngModelOptions]="{ standalone: true }" /> ثبت به‌عنوان پرسش از معلم</label>
                        <button type="submit" class="btn btn-primary px-3 py-1" [disabled]="!msgBody().trim()">ارسال</button>
                      </div>
                      @if (!x.chat_enabled && x.role !== 'host') { <p class="text-xs text-amber-700">چت عمومی بسته است؛ فقط پرسش ثبت کنید.</p> }
                    </form>
                  }
                }
                @case ('polls') {
                  @if (x.role === 'host' && !ended()) {
                    <form class="mb-4 space-y-2 rounded-lg border border-slate-200 p-2 dark:border-slate-700" (ngSubmit)="createPoll()">
                      <input type="text" class="input" placeholder="سؤال" aria-label="سؤال نظرسنجی" [ngModel]="pq()" (ngModelChange)="pq.set($event)" [ngModelOptions]="{ standalone: true }" />
                      <textarea rows="3" class="input" placeholder="هر گزینه در یک خط (۲ تا ۶ گزینه)" aria-label="گزینه‌ها" [ngModel]="po()" (ngModelChange)="po.set($event)" [ngModelOptions]="{ standalone: true }"></textarea>
                      <label class="flex items-center gap-2 text-xs">شماره گزینه صحیح (برای آزمون کوتاه، اختیاری)
                        <input type="number" min="1" max="6" class="input w-16 py-1" [ngModel]="pc()" (ngModelChange)="pc.set($event)" [ngModelOptions]="{ standalone: true }" /></label>
                      <button type="submit" class="btn btn-primary px-3 py-1">ایجاد</button>
                    </form>
                  }
                  @for (p of polls(); track p.id) {
                    <div class="mb-3 rounded-lg border border-slate-200 p-2 dark:border-slate-700">
                      <p class="font-medium">{{ p.question }} @if (p.is_quiz) { <span class="badge">آزمون کوتاه</span> } @if (p.status === 'closed') { <span class="badge">بسته</span> }</p>
                      @for (o of p.options; track $index; let i = $index) {
                        <div class="mt-1">
                          @if (p.status === 'open' && p.my_vote === null && x.role !== 'host') {
                            <button type="button" class="btn btn-secondary w-full justify-start px-2 py-1 text-start" (click)="vote(p, i)">{{ o }}</button>
                          } @else {
                            <div class="relative overflow-hidden rounded border border-slate-200 px-2 py-1 dark:border-slate-700" [class.border-emerald-500]="p.correct_index === i">
                              @if (p.counts) { <div class="absolute inset-y-0 start-0 bg-brand-100 dark:bg-brand-900/40" [style.width.%]="pct(p, i)"></div> }
                              <span class="relative">{{ o }}@if (p.my_vote === i) { ✓ }@if (p.counts) { — {{ fa(p.counts[i]) }} }@if (p.correct_index === i) { (صحیح) }</span>
                            </div>
                          }
                        </div>
                      }
                      @if (x.role === 'host' && p.status === 'open') { <button type="button" class="btn btn-ghost mt-2 px-2 py-1 text-xs" (click)="closePoll(p)">بستن و نمایش نتیجه</button> }
                    </div>
                  } @empty { <p class="text-center text-slate-500">نظرسنجی‌ای ثبت نشده است.</p> }
                }
                @case ('board') {
                  <p class="text-xs text-slate-500">تخته برای نمایش بهتر در پنجره بزرگ زیر ویدئو باز می‌شود.</p>
                }
                @case ('files') {
                  @if (x.role === 'host' && !ended()) { <label class="mb-3 block text-xs">بارگذاری فایل برای دانش‌آموزان (تا ۵۰ مگابایت)<input type="file" class="mt-1 block w-full text-sm" (change)="upload($event)" /></label> }
                  <ul class="space-y-1">
                    @for (f of files(); track f.id) {
                      <li class="flex items-center justify-between gap-2 rounded bg-slate-50 px-2 py-1 dark:bg-slate-900/60"><span class="truncate">{{ f.name }}</span>
                        <span class="flex shrink-0 gap-1"><button type="button" class="btn btn-secondary px-2 py-1 text-xs" (click)="download(f)">دانلود</button>@if (x.role === 'host') { <button type="button" class="btn btn-ghost px-2 py-1 text-xs text-red-600" (click)="delFile(f)" [attr.aria-label]="'حذف ' + f.name">حذف</button> }</span></li>
                    } @empty { <li class="text-center text-slate-500">فایلی بارگذاری نشده است.</li> }
                  </ul>
                }
                @case ('people') {
                  @if (people(); as pp) {
                    <p class="mb-2 text-xs text-slate-500">{{ fa(pp.online) }} نفر آنلاین · حداقل مدت برای «حاضر»: {{ fa(pp.min_minutes) }} دقیقه</p>
                    <ul class="space-y-1">
                      @for (r of pp.rows; track r.student_id) {
                        <li class="flex items-center justify-between gap-2 rounded px-2 py-1" [class.bg-emerald-50]="r.status === 'present'" [class.bg-amber-50]="r.status === 'partial'" [class.bg-red-50]="r.status === 'absent'">
                          <span>@if (r.online) { <span class="text-emerald-600" aria-label="آنلاین">●</span> } {{ r.name }}</span>
                          <span class="text-xs">{{ r.status === 'present' ? 'حاضر' : r.status === 'partial' ? 'ناقص' : 'غایب' }} · {{ fa(r.minutes) }} دقیقه</span>
                        </li>
                      }
                    </ul>
                    <p class="mt-2 text-xs text-slate-500">حاضر {{ fa(pp.summary.present || 0) }} · ناقص {{ fa(pp.summary.partial || 0) }} · غایب {{ fa(pp.summary.absent || 0) }}</p>
                  }
                }
                @case ('recordings') {
                  <form class="space-y-2" (ngSubmit)="addRecording()">
                    <p class="text-xs text-slate-500">ضبط جلسه را (از سرویس ویدئوکنفرانس) بارگذاری یا لینکش را ثبت کنید.</p>
                    <input type="text" class="input" placeholder="عنوان ضبط" aria-label="عنوان ضبط" [ngModel]="rt()" (ngModelChange)="rt.set($event)" [ngModelOptions]="{ standalone: true }" />
                    <select class="input" aria-label="سطح دسترسی" [ngModel]="ra()" (ngModelChange)="ra.set($event)" [ngModelOptions]="{ standalone: true }">
                      @for (k of accessKeys; track k) { <option [value]="k">{{ acc[k] }}</option> }
                    </select>
                    <input type="url" dir="ltr" class="input" placeholder="لینک ضبط (یا فایل را انتخاب کنید)" aria-label="لینک ضبط" [ngModel]="rl()" (ngModelChange)="rl.set($event)" [ngModelOptions]="{ standalone: true }" />
                    <input type="file" class="block w-full text-sm" accept="video/*,audio/*" aria-label="فایل ضبط" (change)="pickRec($event)" />
                    <button type="submit" class="btn btn-primary px-3 py-1" [disabled]="busy()">ثبت ضبط</button>
                  </form>
                  <a routerLink="/vc/recordings" class="mt-3 block text-brand-700 underline">آرشیو ضبط‌ها</a>
                }
              }
            </div>
          </aside>
        </div>

        @if (tab() === 'board') {
          <section class="card mt-4 p-3" aria-label="تخته سفید"><app-vc-board [sessionId]="x.id" [isHost]="x.role === 'host'" /></section>
        }
      } @else {
        <p class="mt-8 text-center text-slate-500">{{ error() || 'در حال بارگذاری…' }}</p>
      }
    </div>
  `,
})
export class VcRoomComponent implements OnInit, OnDestroy {
  private api = inject(VcService);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  private sanitizer = inject(DomSanitizer);

  fa = faDigits;
  st = STATUS_LABELS;
  acc = ACCESS_LABELS;
  accessKeys = Object.keys(ACCESS_LABELS);
  id = Number(this.route.snapshot.paramMap.get('id'));

  s = signal<any>(null);
  error = signal('');
  joining = signal(false);
  joined = signal(false);
  low = signal(false);
  frame = signal<SafeResourceUrl | null>(null);
  extUrl = signal('');
  tab = signal<Tab>('chat');
  busy = signal(false);

  msgs = signal<any[]>([]);
  msgBody = signal('');
  asQuestion = signal(false);
  answers = signal<Record<number, string>>({});
  polls = signal<any[]>([]);
  pq = signal('');
  po = signal('');
  pc = signal<number | null>(null);
  files = signal<any[]>([]);
  people = signal<any>(null);
  rt = signal('');
  ra = signal('class');
  rl = signal('');
  private recFile: File | null = null;

  ended = computed(() => ['ended', 'cancelled'].includes(this.s()?.status));
  tabs = computed(() => {
    const t: { key: Tab; label: string }[] = [
      { key: 'chat', label: 'چت و پرسش' }, { key: 'polls', label: 'نظرسنجی' }, { key: 'board', label: 'تخته' }, { key: 'files', label: 'فایل‌ها' },
    ];
    if (this.s()?.role === 'host') t.push({ key: 'people', label: 'حاضرین' }, { key: 'recordings', label: 'ضبط' });

    return t;
  });

  private timers: ReturnType<typeof setInterval>[] = [];
  private lastMsg = 0;

  ngOnInit(): void {
    this.api.session(this.id).subscribe({
      next: (r) => {
        this.s.set(r);
        this.loadMsgs();
        this.timers.push(setInterval(() => !document.hidden && this.loadMsgs(), 4000));
        this.timers.push(setInterval(() => !document.hidden && this.refresh(), 8000));
      },
      error: (e) => this.error.set(extractError(e, 'این جلسه پیدا نشد یا دسترسی ندارید.')),
    });
  }

  ngOnDestroy(): void {
    this.timers.forEach(clearInterval);
  }

  /** بروزرسانی دوره‌ای تب فعال */
  private refresh(): void {
    if (this.tab() === 'polls') this.loadPolls();
    if (this.tab() === 'people') this.loadPeople();
    if (this.tab() === 'files') this.loadFiles();
    this.api.session(this.id).subscribe({ next: (r) => this.s.update((o) => ({ ...o, status: r.status })), error: () => {} });
  }

  setTab(t: Tab): void {
    this.tab.set(t);
    if (t === 'polls') this.loadPolls();
    if (t === 'files') this.loadFiles();
    if (t === 'people') this.loadPeople();
  }

  // ---------- ورود
  join(): void {
    this.joining.set(true);
    this.error.set('');
    this.api.join(this.id).subscribe({
      next: (r) => {
        this.joining.set(false);
        this.joined.set(true);
        const url = this.low() ? r.url_low : r.url;
        if (r.provider === 'jitsi') this.frame.set(this.sanitizer.bypassSecurityTrustResourceUrl(url));
        else this.extUrl.set(url);
        this.s.update((o) => ({ ...o, status: r.status }));
        this.timers.push(setInterval(() => this.api.ping(this.id).subscribe({ next: (p) => this.s.update((o) => ({ ...o, status: p.status })), error: () => {} }), 30000));
      },
      error: (e) => {
        this.joining.set(false);
        this.error.set(extractError(e, 'ورود به جلسه انجام نشد.'));
      },
    });
  }

  leave(): void {
    this.joined.set(false);
    this.frame.set(null);
  }

  act(name: 'start' | 'end'): void {
    if (name === 'end' && !confirm('جلسه برای همه پایان یابد؟')) return;
    this.api.action(this.id, name).subscribe({
      next: (r) => this.s.update((o) => ({ ...o, status: r.status })),
      error: (e) => this.toast.error(extractError(e, 'انجام نشد.')),
    });
  }

  notify(): void {
    this.api.action(this.id, 'notify').subscribe({
      next: (r) => this.toast.success(`لینک برای ${faDigits(r.notified)} نفر ارسال شد.`),
      error: (e) => this.toast.error(extractError(e, 'ارسال انجام نشد.')),
    });
  }

  // ---------- چت
  loadMsgs(): void {
    this.api.messages(this.id, this.lastMsg).subscribe({
      next: (r) => {
        if (r.data.length) {
          this.lastMsg = r.data[r.data.length - 1].id;
          this.msgs.update((l) => [...l, ...r.data]);
        }
        // پاسخ‌های جدید به پرسش‌های قبلی: بازخوانی کامل هر چند ثانیه فقط برای پرسش‌های بدون پاسخ
        if (this.msgs().some((m) => m.kind === 'question' && !m.answer)) this.reloadAnswers();
      },
      error: () => {},
    });
  }

  private reloadAnswers(): void {
    this.api.messages(this.id, 0).subscribe({ next: (r) => this.msgs.set(r.data), error: () => {} });
  }

  sendMsg(): void {
    const body = this.msgBody().trim();
    if (!body) return;
    this.api.postMessage(this.id, this.asQuestion() ? 'question' : 'chat', body).subscribe({
      next: () => {
        this.msgBody.set('');
        this.loadMsgs();
      },
      error: (e) => this.toast.error(extractError(e, 'ارسال انجام نشد.')),
    });
  }

  setAnswer(id: number, v: string): void {
    this.answers.update((a) => ({ ...a, [id]: v }));
  }

  sendAnswer(id: number): void {
    const a = (this.answers()[id] ?? '').trim();
    if (!a) return;
    this.api.answer(id, a).subscribe({ next: () => this.reloadAnswers(), error: (e) => this.toast.error(extractError(e, 'ارسال پاسخ انجام نشد.')) });
  }

  // ---------- نظرسنجی
  loadPolls(): void {
    this.api.polls(this.id).subscribe({ next: (r) => this.polls.set(r.data), error: () => {} });
  }

  createPoll(): void {
    const options = this.po().split('\n').map((x) => x.trim()).filter(Boolean);
    if (!this.pq().trim() || options.length < 2) {
      this.toast.error('سؤال و حداقل دو گزینه لازم است.');
      return;
    }
    const c = this.pc();
    this.api.createPoll(this.id, { question: this.pq().trim(), options, correct_index: c ? c - 1 : null }).subscribe({
      next: () => {
        this.pq.set('');
        this.po.set('');
        this.pc.set(null);
        this.loadPolls();
      },
      error: (e) => this.toast.error(extractError(e, 'ایجاد انجام نشد.')),
    });
  }

  vote(p: any, i: number): void {
    this.api.vote(p.id, i).subscribe({ next: () => this.loadPolls(), error: (e) => this.toast.error(extractError(e, 'ثبت رأی انجام نشد.')) });
  }

  closePoll(p: any): void {
    this.api.closePoll(p.id).subscribe({ next: () => this.loadPolls(), error: () => {} });
  }

  pct(p: any, i: number): number {
    return p.total ? Math.round((p.counts[i] / p.total) * 100) : 0;
  }

  // ---------- فایل‌ها و حاضرین
  loadFiles(): void {
    this.api.files(this.id).subscribe({ next: (r) => this.files.set(r.data), error: () => {} });
  }

  upload(ev: Event): void {
    const f = (ev.target as HTMLInputElement).files?.[0];
    if (!f) return;
    this.api.uploadFile(this.id, f).subscribe({
      next: () => {
        this.toast.success('فایل بارگذاری شد.');
        this.loadFiles();
      },
      error: (e) => this.toast.error(extractError(e, 'بارگذاری انجام نشد.')),
    });
  }

  download(f: any): void {
    this.api.fileBlob(f.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = f.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      },
      error: (e) => this.toast.error(extractError(e, 'دانلود انجام نشد.')),
    });
  }

  delFile(f: any): void {
    this.api.deleteFile(f.id).subscribe({ next: () => this.loadFiles(), error: (e) => this.toast.error(extractError(e, 'حذف انجام نشد.')) });
  }

  loadPeople(): void {
    this.api.participants(this.id).subscribe({ next: (r) => this.people.set(r), error: () => {} });
  }

  // ---------- ضبط
  pickRec(ev: Event): void {
    this.recFile = (ev.target as HTMLInputElement).files?.[0] ?? null;
  }

  addRecording(): void {
    if (!this.rt().trim() || (!this.recFile && !this.rl().trim())) {
      this.toast.error('عنوان و فایل یا لینک ضبط را وارد کنید.');
      return;
    }
    const f = new FormData();
    f.append('title', this.rt().trim());
    f.append('access', this.ra());
    if (this.recFile) f.append('file', this.recFile);
    else f.append('url', this.rl().trim());
    this.busy.set(true);
    this.api.createRecording(this.id, f).subscribe({
      next: () => {
        this.busy.set(false);
        this.rt.set('');
        this.rl.set('');
        this.recFile = null;
        this.toast.success('ضبط ثبت شد.');
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.error(extractError(e, 'ثبت ضبط انجام نشد.'));
      },
    });
  }
}
