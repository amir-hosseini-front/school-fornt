import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { FieldDef } from '../../shared/crud.types';
import { DynamicFormComponent } from '../../shared/dynamic-form.component';
import { faDigits } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import {
  ACTIVITY_TYPE_LABELS, ATTENDANCE_LABELS, Attachment, ClassSession, Roster, attendanceBadgeClass, formatBytes,
} from './classbook.models';
import { ClassbookService } from './classbook.service';
import { StudentNotesDialogComponent } from './student-notes-dialog.component';

const ACTIVITY_FIELDS: FieldDef[] = [
  { key: 'type', label: 'نوع', type: 'select', required: true, default: 'group', options: [
    { value: 'group', label: 'فعالیت گروهی' },
    { value: 'project', label: 'پروژه کلاسی' },
    { value: 'other', label: 'سایر' },
  ] },
  { key: 'activity_date', label: 'تاریخ', type: 'date', required: true },
  { key: 'title', label: 'عنوان', type: 'text', required: true, full: true },
  { key: 'description', label: 'توضیحات', type: 'textarea' },
];

@Component({
  selector: 'app-session-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliPipe, DynamicFormComponent, StudentNotesDialogComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <a routerLink="/classbook" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← بازگشت به فهرست</a>

      @if (session(); as s) {
        <header class="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-xl font-bold">{{ s.classroom?.name }} — {{ s.subject?.name }}</h1>
            <p class="mt-1 text-sm text-slate-500">
              {{ s.session_date | jalali }}@if (s.start_time) { · {{ s.start_time }}{{ s.end_time ? ' تا ' + s.end_time : '' }} } · {{ s.staff?.full_name }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span [class]="s.status === 'held' ? 'badge badge-ok' : 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300'">{{ s.status === 'held' ? 'برگزار شد' : 'برگزار نشد' }}</span>
            @if (canRecord) {
              <a [routerLink]="['/classbook/sessions', s.id, 'edit']" class="btn btn-secondary">ویرایش</a>
              <button type="button" class="btn btn-danger" (click)="remove()">حذف</button>
            }
          </div>
        </header>

        @if (s.status === 'held') {
          <section class="card mt-5 p-5">
            <h2 class="mb-1 font-bold">{{ s.topic }}</h2>
            @if (s.curriculum_item) { <p class="text-xs text-brand-700 dark:text-brand-400">سرفصل مصوب: {{ s.curriculum_item.title }}</p> }
            @if (s.content) { <p class="mt-3 whitespace-pre-line text-sm">{{ s.content }}</p> }
          </section>

          <section class="card mt-5 overflow-hidden" aria-labelledby="att-h">
            <h2 id="att-h" class="border-b border-slate-200 px-5 py-3 font-bold dark:border-slate-800">حضور و غیاب و مشارکت</h2>
            <div class="overflow-x-auto">
              <table class="rtable w-full min-w-[32rem] text-sm">
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  @for (a of s.attendances ?? []; track a.student_id) {
                    <tr>
                      <td data-label="" class="px-5 py-2.5 font-medium">{{ a.student?.full_name }}</td>
                      <td data-label="وضعیت" class="px-3 py-2.5"><span [class]="badge(a.status)">{{ labels[a.status] }}</span></td>
                      <td data-label="مشارکت" class="px-3 py-2.5 text-xs text-slate-500">{{ a.participation ? 'مشارکت ' + fa(a.participation) + ' از ۵' : '' }}</td>
                      <td data-label="توضیح" class="px-3 py-2.5 text-xs text-slate-500">{{ a.note }}</td>
                      <td data-label="" class="px-5 py-2.5 text-end"><button type="button" class="btn btn-ghost px-2 py-1" (click)="notesFor.set(a.student!)">یادداشت</button></td>
                    </tr>
                  } @empty {
                    <tr><td class="px-5 py-8 text-center text-slate-500">حضور و غیابی ثبت نشده است.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        } @else {
          <p class="card mt-5 p-5 text-sm">دلیل برگزارنشدن: <strong>{{ s.not_held_reason }}</strong></p>
        }

        <section class="card mt-5 p-5" aria-labelledby="files-h">
          <h2 id="files-h" class="mb-3 font-bold">پیوست‌ها</h2>
          <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            @for (f of files(); track f.id) {
              <li class="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{{ f.original_name }} <span class="text-xs text-slate-500">({{ size(f.size) }})</span></span>
                <span class="flex gap-1">
                  <button type="button" class="btn btn-secondary px-2 py-1" (click)="download(f)">دانلود</button>
                  @if (canRecord) { <button type="button" class="btn btn-danger px-2 py-1" (click)="removeFile(f)">حذف</button> }
                </span>
              </li>
            } @empty {
              <li class="py-2 text-slate-500">پیوستی ندارد.</li>
            }
          </ul>
          @if (canRecord) {
            <div class="mt-3">
              <label class="label" for="up">افزودن تصویر، فایل، صوت یا ویدئو (حداکثر ۲۰ مگابایت)</label>
              <input id="up" type="file" class="input" (change)="upload($any($event.target))" [disabled]="uploading()" />
              @if (uploadError()) { <p class="field-error" role="alert">{{ uploadError() }}</p> }
            </div>
          }
        </section>

        <section class="card mt-5 p-5" aria-labelledby="act-h">
          <h2 id="act-h" class="mb-3 font-bold">فعالیت‌های گروهی و پروژه‌ها</h2>
          <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            @for (a of s.activities ?? []; track a.id) {
              <li class="py-2">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <strong>{{ a.title }}</strong> <span class="badge ms-1">{{ activityTypes[a.type] }}</span>
                    <p class="text-xs text-slate-500">{{ a.activity_date | jalali }}@if (a.students?.length) { · {{ a.students!.length }} دانش‌آموز: {{ names(a) }} }</p>
                    @if (a.description) { <p class="mt-1">{{ a.description }}</p> }
                  </div>
                  @if (canRecord) { <button type="button" class="btn btn-danger px-2 py-1" (click)="removeActivity(a.id)">حذف</button> }
                </div>
              </li>
            } @empty {
              <li class="py-2 text-slate-500">فعالیتی ثبت نشده است.</li>
            }
          </ul>

          @if (canRecord) {
            @if (activityOpen()) {
              <div class="mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                <p class="label">شرکت‌کنندگان</p>
                <div class="mb-4 grid gap-1 sm:grid-cols-2">
                  @for (st of roster(); track st.id) {
                    <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [checked]="members().includes(st.id)" (change)="toggleMember(st.id)" /> {{ st.full_name }}</label>
                  }
                </div>
                <app-dynamic-form
                  [fields]="activityFields" [errors]="activityErrors()" [generalError]="activityGeneral()" [saving]="activitySaving()"
                  [showCancel]="true" submitLabel="ثبت فعالیت" (submitted)="addActivity($event)" (cancelled)="activityOpen.set(false)"
                />
              </div>
            } @else {
              <button type="button" class="btn btn-secondary mt-3" (click)="openActivity()">افزودن فعالیت</button>
            }
          }
        </section>
      } @else if (loadError()) {
        <p class="card mt-4 p-6 text-center text-slate-500">{{ loadError() }}</p>
      } @else {
        <p class="mt-6 text-center text-slate-500">در حال بارگذاری…</p>
      }
    </div>

    @if (notesFor(); as st) {
      <app-student-notes-dialog [studentId]="st.id" [studentName]="st.full_name" [sessionId]="session()?.id ?? null" (closed)="notesFor.set(null)" />
    }
  `,
})
export class SessionDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ClassbookService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  labels = ATTENDANCE_LABELS;
  badge = attendanceBadgeClass;
  size = formatBytes;
  activityTypes = ACTIVITY_TYPE_LABELS;
  activityFields = ACTIVITY_FIELDS;

  session = signal<ClassSession | null>(null);
  loadError = signal('');
  files = signal<Attachment[]>([]);
  uploading = signal(false);
  uploadError = signal('');
  notesFor = signal<Roster | null>(null);

  roster = computed<Roster[]>(() =>
    (this.session()?.attendances ?? []).map((a) => a.student).filter((s): s is Roster => !!s),
  );
  activityOpen = signal(false);
  activitySaving = signal(false);
  activityErrors = signal<Record<string, string[]>>({});
  activityGeneral = signal('');
  members = signal<number[]>([]);

  get canRecord(): boolean {
    return this.auth.can('classbook.record|classbook.manage');
  }

  private get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.session(this.id).subscribe({
      next: (s) => {
        this.session.set(s);
        this.loadFiles();
      },
      error: (e: HttpErrorResponse) => this.loadError.set(e.status === 403 ? 'دسترسی به این جلسه مجاز نیست.' : e.status === 404 ? 'این جلسه پیدا نشد.' : 'دریافت اطلاعات انجام نشد.'),
    });
  }

  names(a: { students?: { full_name: string }[] }): string {
    return (a.students ?? []).map((s) => s.full_name).join('، ');
  }

  remove(): void {
    if (!confirm('این جلسه حذف شود؟')) return;
    this.api.deleteSession(this.id).subscribe({
      next: () => {
        this.toast.success('جلسه حذف شد.');
        this.router.navigateByUrl('/classbook');
      },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message ?? 'حذف انجام نشد.'),
    });
  }

  // ---------- پیوست‌ها ----------
  private loadFiles(): void {
    this.api.attachments('session', this.id).subscribe({ next: (r) => this.files.set(r.data), error: () => {} });
  }

  upload(input: HTMLInputElement): void {
    const file = input.files?.[0];
    if (!file) return;
    this.uploadError.set('');
    this.uploading.set(true);
    this.api.upload('session', this.id, file).subscribe({
      next: () => {
        this.uploading.set(false);
        input.value = '';
        this.toast.success('فایل افزوده شد.');
        this.loadFiles();
      },
      error: (e: HttpErrorResponse) => {
        this.uploading.set(false);
        this.uploadError.set(e.error?.errors?.file?.[0] ?? e.error?.message ?? 'آپلود انجام نشد.');
      },
    });
  }

  download(f: Attachment): void {
    this.api.download(f.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = f.original_name;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.toast.error('دانلود انجام نشد.'),
    });
  }

  removeFile(f: Attachment): void {
    if (!confirm(`«${f.original_name}» حذف شود؟`)) return;
    this.api.deleteAttachment(f.id).subscribe({
      next: () => this.loadFiles(),
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }

  // ---------- فعالیت‌ها ----------
  openActivity(): void {
    this.members.set([]);
    this.activityErrors.set({});
    this.activityGeneral.set('');
    this.activityOpen.set(true);
  }

  toggleMember(id: number): void {
    this.members.update((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  }

  addActivity(value: Record<string, any>): void {
    const s = this.session();
    if (!s) return;
    this.activityErrors.set({});
    this.activityGeneral.set('');
    this.activitySaving.set(true);

    this.api
      .addActivity({ ...value, classroom_id: s.classroom_id, subject_id: s.subject_id, session_id: s.id, student_ids: this.members() })
      .subscribe({
        next: () => {
          this.activitySaving.set(false);
          this.activityOpen.set(false);
          this.toast.success('فعالیت ثبت شد.');
          this.load();
        },
        error: (e: HttpErrorResponse) => {
          this.activitySaving.set(false);
          if (e.status === 422 && e.error?.errors) this.activityErrors.set(e.error.errors);
          else this.activityGeneral.set(e.error?.message ?? 'ثبت انجام نشد.');
        },
      });
  }

  removeActivity(id: number): void {
    if (!confirm('این فعالیت حذف شود؟')) return;
    this.api.deleteActivity(id).subscribe({
      next: () => this.load(),
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }
}
