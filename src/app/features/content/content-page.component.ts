import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliTimePipe } from '../../shared/jalali.pipe';
import {
  CONTENT_KIND_LABELS, ContentFileRow, ContentItemRow, contentBadge,
} from './content.models';
import { ContentService } from './content.service';
import { saveBlob } from './download.util';

/** مدیریت محتواهای آموزشی (معلم/مدیر): ثبت، فایل و لینک، انتشار و گزارش پیشرفت */
@Component({
  selector: 'app-content-page',
  standalone: true,
  imports: [FormsModule, JalaliTimePipe],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">محتواهای آموزشی</h1>
          <p class="mt-1 text-sm text-slate-500">جزوه، ویدئو، ارائه، لینک و فلش‌کارت برای کلاس‌ها</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <input class="input w-44" placeholder="جست‌وجو…" [ngModel]="search()" (ngModelChange)="setSearch($event)" name="search" />
          <select class="input w-32" [ngModel]="kind()" (ngModelChange)="setKind($event)" name="kind">
            <option value="">همه انواع</option>
            @for (k of kinds; track k) { <option [value]="k">{{ labels[k] }}</option> }
          </select>
          <button type="button" class="btn btn-primary" (click)="openForm()">محتوای جدید</button>
        </div>
      </div>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[52rem] text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">عنوان</th>
                <th class="px-4 py-3 text-start font-medium">نوع</th>
                <th class="px-4 py-3 text-start font-medium">درس / پایه</th>
                <th class="px-4 py-3 text-start font-medium">پیوست</th>
                <th class="px-4 py-3 text-start font-medium">مطالعه</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (i of rows(); track i.id) {
                <tr>
                  <td class="px-4 py-3" data-label="عنوان">
                    <p class="font-medium">{{ i.title }}</p>
                    @if (i.tags) { <p class="text-xs text-slate-500">{{ i.tags }}</p> }
                  </td>
                  <td class="px-4 py-3" data-label="نوع"><span class="badge">{{ labels[i.kind] }}</span></td>
                  <td class="px-4 py-3 text-slate-600 dark:text-slate-400" data-label="درس/پایه">
                    {{ i.subject?.name || '—' }} @if (i.grade) { · {{ i.grade.name }} }
                  </td>
                  <td class="px-4 py-3" data-label="پیوست">{{ fa(i.files_count || 0) }}</td>
                  <td class="px-4 py-3" data-label="مطالعه">{{ fa(i.progress_count || 0) }}</td>
                  <td class="px-4 py-3" data-label="وضعیت">
                    <span class="badge" [class.badge-ok]="i.is_published">{{ i.is_published ? 'منتشرشده' : 'پیش‌نویس' }}</span>
                  </td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex flex-wrap justify-end gap-1">
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="openForm(i)">ویرایش</button>
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="openFiles(i)">فایل‌ها</button>
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="openProgress(i)">پیشرفت</button>
                      <button type="button" class="btn btn-secondary px-2 py-1" (click)="togglePublish(i)">{{ i.is_published ? 'لغو انتشار' : 'انتشار' }}</button>
                      <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(i)">حذف</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { محتوایی ثبت نشده است. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card mx-auto my-8 w-full max-w-2xl p-5">
          <h2 class="mb-4 font-bold">{{ editingId() ? 'ویرایش محتوا' : 'محتوای جدید' }}</h2>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">نوع</label>
              <select class="input" [(ngModel)]="form.kind" name="kind">
                @for (k of kinds; track k) { <option [value]="k">{{ labels[k] }}</option> }
              </select>
            </div>
            <div>
              <label class="label">عنوان</label>
              <input class="input" [(ngModel)]="form.title" name="title" />
            </div>
            <div>
              <label class="label">درس</label>
              <select class="input" [(ngModel)]="form.subject_id" name="subject">
                <option [ngValue]="null">همه</option>
                @for (s of subjects(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
              </select>
            </div>
            <div>
              <label class="label">پایه</label>
              <select class="input" [(ngModel)]="form.grade_id" name="grade">
                <option [ngValue]="null">همه</option>
                @for (g of grades(); track g.id) { <option [ngValue]="g.id">{{ g.name }}</option> }
              </select>
            </div>
            <div>
              <label class="label">کلاس (اختیاری)</label>
              <select class="input" [(ngModel)]="form.classroom_id" name="classroom">
                <option [ngValue]="null">همه کلاس‌ها</option>
                @for (c of classrooms(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
              </select>
            </div>
            <div>
              <label class="label">برچسب‌ها</label>
              <input class="input" [(ngModel)]="form.tags" name="tags" placeholder="با کاما جدا کنید" />
            </div>
          </div>

          <label class="label mt-3">توضیحات</label>
          <textarea class="input" rows="3" [(ngModel)]="form.description" name="description"></textarea>

          <div class="mt-3 flex flex-wrap gap-4 text-sm">
            <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="form.is_published" name="pub" /> منتشر شود</label>
            <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="form.allow_download" name="dl" /> دانلود فایل مجاز باشد</label>
          </div>

          @if (form.kind === 'flashcards') {
            <div class="mt-4">
              <div class="mb-2 flex items-center justify-between">
                <h3 class="text-sm font-bold">کارت‌ها</h3>
                <button type="button" class="btn btn-ghost px-2 py-1" (click)="addCard()">افزودن کارت</button>
              </div>
              @for (c of form.cards; track $index) {
                <div class="mb-2 flex flex-wrap items-center gap-2">
                  <input class="input flex-1" [(ngModel)]="c.front" [name]="'front-' + $index" placeholder="روی کارت" />
                  <input class="input flex-1" [(ngModel)]="c.back" [name]="'back-' + $index" placeholder="پشت کارت" />
                  <button type="button" class="btn btn-danger px-2 py-1" (click)="form.cards.splice($index, 1)">حذف</button>
                </div>
              }
            </div>
          }

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">ذخیره</button>
          </div>
        </div>
      </div>
    }

    @if (filesFor(); as item) {
      <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card mx-auto my-8 w-full max-w-2xl p-5">
          <div class="mb-3 flex items-start justify-between gap-2">
            <div>
              <h2 class="font-bold">فایل‌ها و لینک‌های «{{ item.title }}»</h2>
              <p class="text-xs text-slate-500">حجم هر فایل تا ۵۰ مگابایت</p>
            </div>
            <button type="button" class="btn btn-ghost" (click)="filesFor.set(null)">بستن</button>
          </div>

          <ul class="mb-4 space-y-2">
            @for (f of files(); track f.id) {
              <li class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-sm last:border-0 dark:border-slate-800">
                <span class="min-w-0">
                  <span class="font-medium">{{ f.original_name || 'فایل' }}</span>
                  @if (f.url) { <span class="badge ms-1">لینک</span> }
                </span>
                <span class="flex items-center gap-1">
                  @if (f.url) {
                    <a class="btn btn-ghost px-2 py-1" [href]="f.url" target="_blank" rel="noopener">بازکردن</a>
                  } @else {
                    <button type="button" class="btn btn-ghost px-2 py-1" (click)="download(f)">دانلود</button>
                  }
                  <button type="button" class="btn btn-danger px-2 py-1" (click)="removeFile(f)">حذف</button>
                </span>
              </li>
            } @empty {
              <li class="text-sm text-slate-500">هنوز فایلی اضافه نشده است.</li>
            }
          </ul>

          <div class="rounded-lg border border-dashed border-slate-300 p-3 dark:border-slate-700">
            <label class="label">افزودن فایل</label>
            <input type="file" class="input" (change)="onFile($event)" />

            <label class="label mt-3">یا افزودن لینک</label>
            <div class="flex flex-wrap gap-2">
              <input class="input flex-1" [(ngModel)]="linkUrl" name="linkUrl" placeholder="https://…" />
              <input class="input w-40" [(ngModel)]="linkTitle" name="linkTitle" placeholder="عنوان (اختیاری)" />
              <button type="button" class="btn btn-secondary" [disabled]="saving()" (click)="addLink()">افزودن</button>
            </div>
          </div>
        </div>
      </div>
    }

    @if (progressItem(); as p) {
      <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card mx-auto my-8 w-full max-w-xl p-5">
          <div class="mb-3 flex items-start justify-between gap-2">
            <h2 class="font-bold">پیشرفت مطالعه «{{ p.title }}»</h2>
            <button type="button" class="btn btn-ghost" (click)="progressItem.set(null)">بستن</button>
          </div>
          @if (progressData(); as d) {
            <p class="mb-3 text-sm text-slate-500">
              {{ fa(d.summary.completed) }} از {{ fa(d.summary.total) }} نفر تکمیل کرده‌اند
              @if (d.summary.average_percent !== null) { · میانگین {{ fa(d.summary.average_percent) }}٪ }
            </p>
            <table class="rtable w-full text-sm">
              <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th class="px-3 py-2 text-start font-medium">دانش‌آموز</th>
                  <th class="px-3 py-2 text-start font-medium">درصد</th>
                  <th class="px-3 py-2 text-start font-medium">وضعیت</th>
                  <th class="px-3 py-2 text-start font-medium">آخرین مشاهده</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (r of d.students; track r.student.id) {
                  <tr>
                    <td class="px-3 py-2" data-label="دانش‌آموز">{{ r.student.full_name }}</td>
                    <td class="px-3 py-2" data-label="درصد">{{ fa(r.percent) }}٪</td>
                    <td class="px-3 py-2" data-label="وضعیت"><span [class]="badge(r.status)">{{ r.status === 'completed' ? 'تکمیل' : 'در حال مطالعه' }}</span></td>
                    <td class="px-3 py-2 text-slate-500" data-label="آخرین مشاهده">{{ r.last_viewed_at | jalaliTime }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="4" class="px-3 py-6 text-center text-slate-500">هنوز کسی این محتوا را باز نکرده است.</td></tr>
                }
              </tbody>
            </table>
          } @else {
            <p class="text-sm text-slate-500">در حال بارگذاری…</p>
          }
        </div>
      </div>
    }
  `,
})
export class ContentPageComponent {
  private api = inject(ContentService);
  private toast = inject(ToastService);

  fa = faDigits;
  badge = contentBadge;
  labels = CONTENT_KIND_LABELS;
  kinds = ['document', 'video', 'audio', 'presentation', 'book', 'link', 'flashcards'];

  rows = signal<ContentItemRow[]>([]);
  loading = signal(true);
  saving = signal(false);
  search = signal('');
  kind = signal('');

  subjects = signal<{ id: number; name: string }[]>([]);
  grades = signal<{ id: number; name: string }[]>([]);
  classrooms = signal<{ id: number; name: string }[]>([]);

  formOpen = signal(false);
  editingId = signal<number | null>(null);
  filesFor = signal<ContentItemRow | null>(null);
  files = signal<ContentFileRow[]>([]);
  progressItem = signal<ContentItemRow | null>(null);
  progressData = signal<any>(null);

  linkUrl = '';
  linkTitle = '';

  form: {
    kind: string; title: string; description: string; subject_id: number | null; grade_id: number | null;
    classroom_id: number | null; tags: string; is_published: boolean; allow_download: boolean;
    cards: { front: string; back: string }[];
  } = this.blank();

  constructor() {
    this.load();
    this.api.subjects().subscribe({ next: (r) => this.subjects.set(r.data) });
    this.api.gradesList().subscribe({ next: (r) => this.grades.set(r.data) });
    this.api.classrooms().subscribe({ next: (r) => this.classrooms.set(r.data) });
  }

  private blank() {
    return {
      kind: 'document', title: '', description: '', subject_id: null as number | null,
      grade_id: null as number | null, classroom_id: null as number | null, tags: '',
      is_published: false, allow_download: true, cards: [] as { front: string; back: string }[],
    };
  }

  setSearch(v: string): void { this.search.set(v); this.load(); }
  setKind(v: string): void { this.kind.set(v); this.load(); }

  openForm(i?: ContentItemRow): void {
    if (i) {
      this.editingId.set(i.id);
      this.form = {
        kind: i.kind, title: i.title, description: i.description ?? '',
        subject_id: i.subject_id, grade_id: i.grade_id, classroom_id: i.classroom_id,
        tags: i.tags ?? '', is_published: i.is_published, allow_download: i.allow_download,
        cards: (i.cards ?? []).map((c) => ({ ...c })),
      };
    } else {
      this.editingId.set(null);
      this.form = this.blank();
    }
    this.formOpen.set(true);
  }

  addCard(): void {
    this.form.cards.push({ front: '', back: '' });
  }

  save(): void {
    if (!this.form.title.trim()) return this.toast.error('عنوان محتوا را بنویسید.');
    const body = {
      ...this.form,
      description: this.form.description || null,
      tags: this.form.tags || null,
      cards: this.form.kind === 'flashcards' ? this.form.cards.filter((c) => c.front.trim()) : null,
    };

    this.saving.set(true);
    const id = this.editingId();
    const req = id ? this.api.updateItem(id, body) : this.api.createItem(body);
    req.subscribe({
      next: () => {
        this.toast.success(id ? 'محتوا ویرایش شد.' : 'محتوا ثبت شد.');
        this.saving.set(false);
        this.formOpen.set(false);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  togglePublish(i: ContentItemRow): void {
    this.api.publishItem(i.id).subscribe({
      next: (r) => {
        this.toast.success(r.is_published ? 'منتشر شد.' : 'انتشار لغو شد.');
        this.load();
      },
      error: () => this.toast.error('تغییر وضعیت انجام نشد.'),
    });
  }

  remove(i: ContentItemRow): void {
    if (!confirm('این محتوا و فایل‌هایش حذف شود؟')) return;
    this.api.deleteItem(i.id).subscribe({
      next: () => { this.toast.success('حذف شد.'); this.load(); },
      error: (e) => this.toast.error(e?.error?.message ?? 'حذف انجام نشد.'),
    });
  }

  openFiles(i: ContentItemRow): void {
    this.filesFor.set(i);
    this.files.set([]);
    this.linkUrl = '';
    this.linkTitle = '';
    this.api.item(i.id).subscribe({ next: (d) => this.files.set(d.files ?? []) });
  }

  onFile(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    const item = this.filesFor();
    if (!file || !item) return;

    this.saving.set(true);
    this.api.uploadFile(item.id, file).subscribe({
      next: () => {
        this.toast.success('فایل بارگذاری شد.');
        this.saving.set(false);
        input.value = '';
        this.reloadFiles(item.id);
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'بارگذاری انجام نشد.');
      },
    });
  }

  addLink(): void {
    const item = this.filesFor();
    if (!item) return;
    if (!this.linkUrl.trim()) return this.toast.error('آدرس لینک را وارد کنید.');

    this.saving.set(true);
    this.api.addLink(item.id, this.linkUrl.trim(), this.linkTitle.trim() || null).subscribe({
      next: () => {
        this.toast.success('لینک اضافه شد.');
        this.saving.set(false);
        this.linkUrl = '';
        this.linkTitle = '';
        this.reloadFiles(item.id);
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'افزودن لینک انجام نشد.');
      },
    });
  }

  removeFile(f: ContentFileRow): void {
    if (!confirm('این فایل حذف شود؟')) return;
    this.api.deleteFile(f.id).subscribe({
      next: () => {
        this.toast.success('حذف شد.');
        const item = this.filesFor();
        if (item) this.reloadFiles(item.id);
      },
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }

  download(f: ContentFileRow): void {
    this.api.download(f.id).subscribe({
      next: (blob) => saveBlob(blob, f.original_name || 'file'),
      error: () => this.toast.error('دانلود انجام نشد.'),
    });
  }

  openProgress(i: ContentItemRow): void {
    this.progressItem.set(i);
    this.progressData.set(null);
    this.api.progressReport(i.id).subscribe({
      next: (d) => this.progressData.set(d),
      error: () => this.toast.error('دریافت گزارش انجام نشد.'),
    });
  }

  private reloadFiles(itemId: number): void {
    this.api.item(itemId).subscribe({ next: (d) => this.files.set(d.files ?? []) });
  }

  private load(): void {
    this.loading.set(true);
    const params: Record<string, string | number> = { per_page: 30 };
    if (this.search()) params['search'] = this.search();
    if (this.kind()) params['kind'] = this.kind();

    this.api.items(params).subscribe({
      next: (r) => { this.rows.set(r.data); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.error('دریافت محتواها انجام نشد.'); },
    });
  }
}
