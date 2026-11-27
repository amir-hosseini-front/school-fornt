import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { ContentItemRow, ContentPathRow } from './content.models';
import { ContentService } from './content.service';

/** مسیرهای یادگیری: ترتیب مطالعه چند محتوا */
@Component({
  selector: 'app-content-paths',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">مسیرهای یادگیری</h1>
          <p class="mt-1 text-sm text-slate-500">چند محتوا را به ترتیب برای دانش‌آموزان بچینید</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="openForm()">مسیر جدید</button>
      </div>

      <div class="card overflow-hidden">
        <table class="rtable w-full text-sm">
          <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
            <tr>
              <th class="px-4 py-3 text-start font-medium">عنوان</th>
              <th class="px-4 py-3 text-start font-medium">تعداد محتوا</th>
              <th class="px-4 py-3 text-start font-medium">وضعیت</th>
              <th class="px-4 py-3"><span class="sr-only">عملیات</span></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (p of rows(); track p.id) {
              <tr>
                <td class="px-4 py-3" data-label="عنوان">
                  <p class="font-medium">{{ p.title }}</p>
                  @if (p.description) { <p class="text-xs text-slate-500">{{ p.description }}</p> }
                </td>
                <td class="px-4 py-3" data-label="تعداد">{{ fa(p.items_count || p.items?.length || 0) }}</td>
                <td class="px-4 py-3" data-label="وضعیت"><span class="badge" [class.badge-ok]="p.is_published">{{ p.is_published ? 'منتشرشده' : 'پیش‌نویس' }}</span></td>
                <td class="px-4 py-2" data-label="">
                  <div class="flex flex-wrap justify-end gap-1">
                    <button type="button" class="btn btn-ghost px-2 py-1" (click)="openForm(p)">ویرایش</button>
                    <button type="button" class="btn btn-secondary px-2 py-1" (click)="togglePublish(p)">{{ p.is_published ? 'لغو انتشار' : 'انتشار' }}</button>
                    <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(p)">حذف</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { مسیری ثبت نشده است. }</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card mx-auto my-8 w-full max-w-2xl p-5">
          <h2 class="mb-4 font-bold">{{ editingId() ? 'ویرایش مسیر' : 'مسیر جدید' }}</h2>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">عنوان</label>
              <input class="input" [(ngModel)]="form.title" name="title" />
            </div>
            <div>
              <label class="label">پایه</label>
              <select class="input" [(ngModel)]="form.grade_id" name="grade">
                <option [ngValue]="null">همه</option>
                @for (g of grades(); track g.id) { <option [ngValue]="g.id">{{ g.name }}</option> }
              </select>
            </div>
          </div>

          <label class="label mt-3">توضیحات</label>
          <textarea class="input" rows="2" [(ngModel)]="form.description" name="description"></textarea>

          <label class="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" [(ngModel)]="form.is_published" name="pub" /> منتشر شود
          </label>

          <h3 class="mt-4 mb-2 text-sm font-bold">محتواها (به همین ترتیب)</h3>
          <div class="max-h-64 space-y-1 overflow-auto rounded-lg border border-slate-200 p-2 dark:border-slate-700">
            @for (i of items(); track i.id) {
              <label class="flex items-center gap-2 rounded p-1 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                <input type="checkbox" [checked]="form.item_ids.includes(i.id)" (change)="toggleItem(i.id, $any($event.target).checked)" />
                <span class="flex-1">{{ i.title }}</span>
                <span class="badge">{{ i.subject?.name || '' }}</span>
                @if (form.item_ids.includes(i.id)) {
                  <span class="flex gap-1">
                    <button type="button" class="btn btn-ghost px-1 py-0 text-xs" (click)="move(i.id, -1)">↑</button>
                    <button type="button" class="btn btn-ghost px-1 py-0 text-xs" (click)="move(i.id, 1)">↓</button>
                  </span>
                }
              </label>
            } @empty {
              <p class="p-2 text-sm text-slate-500">ابتدا محتوا بسازید.</p>
            }
          </div>

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">ذخیره</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ContentPathsComponent {
  private api = inject(ContentService);
  private toast = inject(ToastService);

  fa = faDigits;
  rows = signal<ContentPathRow[]>([]);
  items = signal<ContentItemRow[]>([]);
  grades = signal<{ id: number; name: string }[]>([]);
  loading = signal(true);
  saving = signal(false);
  formOpen = signal(false);
  editingId = signal<number | null>(null);

  form: { title: string; description: string; grade_id: number | null; is_published: boolean; item_ids: number[] } = this.blank();

  constructor() {
    this.load();
    this.api.items({ per_page: 100 }).subscribe({ next: (r) => this.items.set(r.data) });
    this.api.gradesList().subscribe({ next: (r) => this.grades.set(r.data) });
  }

  private blank() {
    return { title: '', description: '', grade_id: null as number | null, is_published: false, item_ids: [] as number[] };
  }

  openForm(p?: ContentPathRow): void {
    if (p) {
      this.editingId.set(p.id);
      this.form = {
        title: p.title,
        description: p.description ?? '',
        grade_id: p.grade_id,
        is_published: p.is_published,
        item_ids: (p.items ?? []).map((i) => i.id),
      };
    } else {
      this.editingId.set(null);
      this.form = this.blank();
    }
    this.formOpen.set(true);
  }

  toggleItem(id: number, checked: boolean): void {
    if (checked && !this.form.item_ids.includes(id)) this.form.item_ids.push(id);
    if (!checked) this.form.item_ids = this.form.item_ids.filter((x) => x !== id);
  }

  move(id: number, delta: number): void {
    const idx = this.form.item_ids.indexOf(id);
    const next = idx + delta;
    if (idx < 0 || next < 0 || next >= this.form.item_ids.length) return;
    [this.form.item_ids[idx], this.form.item_ids[next]] = [this.form.item_ids[next], this.form.item_ids[idx]];
  }

  save(): void {
    if (!this.form.title.trim()) return this.toast.error('عنوان مسیر را بنویسید.');
    if (!this.form.item_ids.length) return this.toast.error('دست‌کم یک محتوا انتخاب کنید.');

    this.saving.set(true);
    const id = this.editingId();
    const body = { ...this.form, description: this.form.description || null };
    const req = id ? this.api.updatePath(id, body) : this.api.createPath(body);
    req.subscribe({
      next: () => {
        this.toast.success(id ? 'مسیر ویرایش شد.' : 'مسیر ثبت شد.');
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

  togglePublish(p: ContentPathRow): void {
    this.api.publishPath(p.id).subscribe({ next: () => this.load(), error: () => this.toast.error('تغییر وضعیت انجام نشد.') });
  }

  remove(p: ContentPathRow): void {
    if (!confirm('این مسیر حذف شود؟')) return;
    this.api.deletePath(p.id).subscribe({
      next: () => { this.toast.success('حذف شد.'); this.load(); },
      error: () => this.toast.error('حذف انجام نشد.'),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api.paths().subscribe({
      next: (r) => { this.rows.set(r.data); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.error('دریافت مسیرها انجام نشد.'); },
    });
  }
}
