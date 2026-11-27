import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { JalaliDateInputComponent } from '../../shared/jalali-date-input.component';
import { JalaliPipe } from '../../shared/jalali.pipe';
import {
  BEHAVIOR_KIND_LABELS, BehaviorRecordRow, BehaviorTypeRow, CONTACT_CHANNEL_LABELS, ContactRow, behaviorBadge,
} from './behavior.models';
import { BehaviorService } from './behavior.service';

/** ثبت رویدادهای رفتاری، انواع رویداد و ارتباط با والدین */
@Component({
  selector: 'app-behavior-page',
  standalone: true,
  imports: [FormsModule, JalaliPipe, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">انضباط و امور تربیتی</h1>
          <p class="mt-1 text-sm text-slate-500">تشویق، تذکر، تخلف و ارتباط با والدین</p>
        </div>
        <div class="flex flex-wrap gap-2">
          @if (tab() === 'records') { <button type="button" class="btn btn-primary" (click)="openRecord()">ثبت رویداد</button> }
          @if (tab() === 'types' && canManage()) { <button type="button" class="btn btn-primary" (click)="openType()">نوع جدید</button> }
          @if (tab() === 'contacts' && canManage()) { <button type="button" class="btn btn-primary" (click)="openContact()">ثبت تماس</button> }
        </div>
      </div>

      <div class="mb-4 flex gap-1 border-b border-slate-200 dark:border-slate-800">
        @for (t of tabs(); track t.id) {
          <button type="button" class="border-b-2 px-4 py-2 text-sm"
            [class]="tab() === t.id ? 'border-brand-600 font-medium text-brand-800 dark:border-brand-400 dark:text-brand-300' : 'border-transparent text-slate-500'"
            (click)="tab.set(t.id)">{{ t.label }}</button>
        }
      </div>

      @if (tab() === 'records') {
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <input class="input w-52" placeholder="جست‌وجوی دانش‌آموز/عنوان…" [ngModel]="search()" (ngModelChange)="setSearch($event)" name="search" />
          <select class="input w-32" [ngModel]="kind()" (ngModelChange)="setKind($event)" name="kind">
            <option value="">همه انواع</option>
            @for (k of kinds; track k) { <option [value]="k">{{ labels[k] }}</option> }
          </select>
        </div>
        <div class="card overflow-hidden">
          <table class="rtable w-full min-w-[46rem] text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
                <th class="px-4 py-3 text-start font-medium">عنوان</th>
                <th class="px-4 py-3 text-start font-medium">نوع</th>
                <th class="px-4 py-3 text-start font-medium">امتیاز</th>
                <th class="px-4 py-3 text-start font-medium">تاریخ</th>
                <th class="px-4 py-3 text-start font-medium">نمایش به والدین</th>
                <th class="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of records(); track r.id) {
                <tr>
                  <td class="px-4 py-3" data-label="دانش‌آموز">{{ r.student?.first_name }} {{ r.student?.last_name }}</td>
                  <td class="px-4 py-3" data-label="عنوان">
                    <p class="font-medium">{{ r.title }}</p>
                    @if (r.is_confidential) { <span class="badge badge-danger">محرمانه</span> }
                  </td>
                  <td class="px-4 py-3" data-label="نوع"><span [class]="badge(r.kind)">{{ labels[r.kind] }}</span></td>
                  <td class="px-4 py-3 font-bold" [class.text-red-600]="r.points < 0" data-label="امتیاز">{{ fa(r.points) }}</td>
                  <td class="px-4 py-3 text-slate-500" data-label="تاریخ">{{ r.occurred_on | jalali }}</td>
                  <td class="px-4 py-3" data-label="نمایش">{{ r.visible_to_guardian ? 'بله' : 'خیر' }}</td>
                  <td class="px-4 py-2" data-label="">
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost px-2 py-1" (click)="openRecord(r)">ویرایش</button>
                      <button type="button" class="btn btn-danger px-2 py-1" (click)="removeRecord(r)">حذف</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="px-4 py-10 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { رویدادی با این فیلتر نیست. }</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (tab() === 'types') {
        <div class="card overflow-hidden">
          <table class="rtable w-full text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">نام</th>
                <th class="px-4 py-3 text-start font-medium">نوع</th>
                <th class="px-4 py-3 text-start font-medium">شدت</th>
                <th class="px-4 py-3 text-start font-medium">امتیاز</th>
                <th class="px-4 py-3 text-start font-medium">وضعیت</th>
                <th class="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (t of types(); track t.id) {
                <tr>
                  <td class="px-4 py-3 font-medium" data-label="نام">{{ t.name }}</td>
                  <td class="px-4 py-3" data-label="نوع"><span [class]="badge(t.kind)">{{ labels[t.kind] }}</span></td>
                  <td class="px-4 py-3" data-label="شدت">{{ fa(t.severity) }}</td>
                  <td class="px-4 py-3" data-label="امتیاز">{{ fa(t.points) }}</td>
                  <td class="px-4 py-3" data-label="وضعیت"><span class="badge" [class.badge-ok]="t.is_active">{{ t.is_active ? 'فعال' : 'غیرفعال' }}</span></td>
                  <td class="px-4 py-2" data-label="">
                    @if (canManage()) {
                      <div class="flex justify-end gap-1">
                        <button type="button" class="btn btn-ghost px-2 py-1" (click)="openType(t)">ویرایش</button>
                        <button type="button" class="btn btn-danger px-2 py-1" (click)="removeType(t)">حذف</button>
                      </div>
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-4 py-10 text-center text-slate-500">نوعی ثبت نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (tab() === 'contacts') {
        <div class="card overflow-hidden">
          <table class="rtable w-full text-sm">
            <thead class="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">دانش‌آموز</th>
                <th class="px-4 py-3 text-start font-medium">روش</th>
                <th class="px-4 py-3 text-start font-medium">خلاصه</th>
                <th class="px-4 py-3 text-start font-medium">زمان</th>
                <th class="px-4 py-3 text-start font-medium">اطلاع به ولی</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (c of contacts(); track c.id) {
                <tr>
                  <td class="px-4 py-3" data-label="دانش‌آموز">{{ c.student?.first_name }} {{ c.student?.last_name }}</td>
                  <td class="px-4 py-3" data-label="روش"><span class="badge">{{ channels[c.channel] }}</span></td>
                  <td class="px-4 py-3" data-label="خلاصه">{{ c.summary }}</td>
                  <td class="px-4 py-3 text-slate-500" data-label="زمان">{{ c.contacted_at | jalali }}</td>
                  <td class="px-4 py-3" data-label="اطلاع"><span class="badge" [class.badge-ok]="c.guardian_notified">{{ c.guardian_notified ? 'ارسال شد' : '—' }}</span></td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="px-4 py-10 text-center text-slate-500">تماسی ثبت نشده است.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    @if (recordForm()) {
      <div class="fixed inset-0 z-50 overflow-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card mx-auto my-8 w-full max-w-xl p-5">
          <h2 class="mb-4 font-bold">{{ editingRecord() ? 'ویرایش رویداد' : 'ثبت رویداد جدید' }}</h2>

          @if (!editingRecord()) {
            <label class="label">دانش‌آموز</label>
            <select class="input" [(ngModel)]="record.student_id" name="student">
              <option [ngValue]="null">انتخاب…</option>
              @for (s of students(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }} — {{ s.student_code }}</option> }
            </select>
          }

          <div class="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">نوع رویداد</label>
              <select class="input" [(ngModel)]="record.type_id" (ngModelChange)="onType($event)" name="type">
                <option [ngValue]="null">بدون نوع</option>
                @for (t of types(); track t.id) { <option [ngValue]="t.id">{{ t.name }}</option> }
              </select>
            </div>
            <div>
              <label class="label">تاریخ</label>
              <app-jalali-date-input [(ngModel)]="record.occurred_on" name="date" />
            </div>
          </div>

          <label class="label mt-3">عنوان</label>
          <input class="input" [(ngModel)]="record.title" name="title" />

          <label class="label mt-3">توضیحات</label>
          <textarea class="input" rows="3" [(ngModel)]="record.description" name="description"></textarea>

          <div class="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">امتیاز (مثبت/منفی)</label>
              <input class="input" type="number" [(ngModel)]="record.points" name="points" />
            </div>
            <div class="flex flex-col justify-end gap-1 text-sm">
              <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="record.visible_to_guardian" name="vg" /> والدین ببینند</label>
              @if (canCounsel()) {
                <label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="record.is_confidential" name="conf" /> محرمانه (فقط مشاور/مدیر)</label>
              }
            </div>
          </div>

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="recordForm.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="saveRecord()">ذخیره</button>
          </div>
        </div>
      </div>
    }

    @if (typeForm()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card w-full max-w-md p-5">
          <h2 class="mb-4 font-bold">{{ editingType() ? 'ویرایش نوع' : 'نوع جدید' }}</h2>

          <label class="label">نام</label>
          <input class="input" [(ngModel)]="type.name" name="tName" />

          <label class="label mt-3">نوع</label>
          <select class="input" [(ngModel)]="type.kind" name="tKind">
            @for (k of kinds; track k) { <option [value]="k">{{ labels[k] }}</option> }
          </select>

          <div class="mt-3 grid gap-3 sm:grid-cols-3">
            <div><label class="label">شدت</label><input class="input" type="number" min="1" max="5" [(ngModel)]="type.severity" name="tSev" /></div>
            <div><label class="label">امتیاز</label><input class="input" type="number" [(ngModel)]="type.points" name="tPoints" /></div>
            <div class="flex items-end"><label class="flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="type.is_active" name="tActive" /> فعال</label></div>
          </div>

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="typeForm.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="saveType()">ذخیره</button>
          </div>
        </div>
      </div>
    }

    @if (contactForm()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
        <div class="card w-full max-w-md p-5">
          <h2 class="mb-4 font-bold">ثبت ارتباط با والدین</h2>

          <label class="label">دانش‌آموز</label>
          <select class="input" [(ngModel)]="contact.student_id" name="cStudent">
            <option [ngValue]="null">انتخاب…</option>
            @for (s of students(); track s.id) { <option [ngValue]="s.id">{{ s.full_name }}</option> }
          </select>

          <label class="label mt-3">روش</label>
          <select class="input" [(ngModel)]="contact.channel" name="cChannel">
            @for (c of channelKeys; track c) { <option [value]="c">{{ channels[c] }}</option> }
          </select>

          <label class="label mt-3">خلاصه</label>
          <textarea class="input" rows="2" [(ngModel)]="contact.summary" name="cSummary"></textarea>

          <label class="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="contact.notify_guardian" name="cNotify" /> پیام برای ولی ارسال شود</label>

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" (click)="contactForm.set(false)">انصراف</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="saveContact()">ذخیره</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class BehaviorPageComponent {
  private api = inject(BehaviorService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  fa = faDigits;
  badge = behaviorBadge;
  labels = BEHAVIOR_KIND_LABELS;
  channels = CONTACT_CHANNEL_LABELS;
  channelKeys = ['phone', 'message', 'meeting'];
  kinds = ['praise', 'warning', 'violation', 'note'];

  tab = signal('records');
  tabs = signal([
    { id: 'records', label: 'رویدادها' },
    { id: 'types', label: 'انواع رویداد' },
    { id: 'contacts', label: 'ارتباط با والدین' },
  ]);

  records = signal<BehaviorRecordRow[]>([]);
  types = signal<BehaviorTypeRow[]>([]);
  contacts = signal<ContactRow[]>([]);
  students = signal<{ id: number; full_name: string; student_code: string }[]>([]);
  loading = signal(true);
  saving = signal(false);

  search = signal('');
  kind = signal('');

  recordForm = signal(false);
  editingRecord = signal<number | null>(null);
  typeForm = signal(false);
  editingType = signal<number | null>(null);
  contactForm = signal(false);

  record: Record<string, any> = {};
  type: Record<string, any> = {};
  contact: Record<string, any> = { student_id: null, channel: 'phone', summary: '', notify_guardian: false };

  constructor() {
    this.loadRecords();
    this.api.types().subscribe({ next: (r) => this.types.set(r.data) });
    this.api.contacts().subscribe({ next: (r) => this.contacts.set(r.data) });
    this.api.students().subscribe({ next: (r) => this.students.set(r.data) });
  }

  canManage(): boolean { return this.auth.can('behavior.manage'); }
  canCounsel(): boolean { return this.auth.can('counseling.manage|counseling.view'); }

  setSearch(v: string): void { this.search.set(v); this.loadRecords(); }
  setKind(v: string): void { this.kind.set(v); this.loadRecords(); }

  openRecord(r?: BehaviorRecordRow): void {
    this.editingRecord.set(r?.id ?? null);
    this.record = r
      ? {
          student_id: r.student_id, type_id: r.type_id, occurred_on: r.occurred_on,
          title: r.title, description: r.description ?? '', points: r.points,
          visible_to_guardian: r.visible_to_guardian, is_confidential: r.is_confidential,
        }
      : { student_id: null, type_id: null, occurred_on: new Date().toISOString().slice(0, 10), title: '', description: '', points: 0, visible_to_guardian: true, is_confidential: false };
    this.recordForm.set(true);
  }

  onType(id: number | null): void {
    const t = this.types().find((x) => x.id === id);
    if (t) {
      this.record['points'] = t.points;
    }
  }

  saveRecord(): void {
    if (!this.record['student_id'] && !this.editingRecord()) return this.toast.error('دانش‌آموز را انتخاب کنید.');
    if (!this.record['title']?.trim()) return this.toast.error('عنوان را بنویسید.');
    if (!this.record['occurred_on']) return this.toast.error('تاریخ را انتخاب کنید.');

    this.saving.set(true);
    const id = this.editingRecord();
    const req = id ? this.api.updateRecord(id, this.record) : this.api.createRecord(this.record);
    req.subscribe({
      next: () => {
        this.toast.success(id ? 'رویداد ویرایش شد.' : 'رویداد ثبت شد.');
        this.saving.set(false);
        this.recordForm.set(false);
        this.loadRecords();
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  removeRecord(r: BehaviorRecordRow): void {
    if (!confirm('این رویداد حذف شود؟')) return;
    this.api.deleteRecord(r.id).subscribe({ next: () => { this.toast.success('حذف شد.'); this.loadRecords(); }, error: () => this.toast.error('حذف انجام نشد.') });
  }

  openType(t?: BehaviorTypeRow): void {
    this.editingType.set(t?.id ?? null);
    this.type = t ? { ...t } : { name: '', kind: 'warning', severity: 1, points: 0, is_active: true };
    this.typeForm.set(true);
  }

  saveType(): void {
    if (!this.type['name']?.trim()) return this.toast.error('نام را بنویسید.');

    this.saving.set(true);
    const id = this.editingType();
    const req = id ? this.api.updateType(id, this.type) : this.api.createType(this.type);
    req.subscribe({
      next: () => {
        this.toast.success(id ? 'نوع ویرایش شد.' : 'نوع ثبت شد.');
        this.saving.set(false);
        this.typeForm.set(false);
        this.api.types().subscribe({ next: (r) => this.types.set(r.data) });
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  removeType(t: BehaviorTypeRow): void {
    if (!confirm('این نوع حذف شود؟')) return;
    this.api.deleteType(t.id).subscribe({
      next: () => { this.toast.success('حذف شد.'); this.api.types().subscribe({ next: (r) => this.types.set(r.data) }); },
      error: (e) => this.toast.error(e?.error?.message ?? 'حذف انجام نشد.'),
    });
  }

  openContact(): void {
    this.contact = { student_id: null, channel: 'phone', summary: '', notify_guardian: false };
    this.contactForm.set(true);
  }

  saveContact(): void {
    if (!this.contact['student_id']) return this.toast.error('دانش‌آموز را انتخاب کنید.');
    if (!this.contact['summary']?.trim()) return this.toast.error('خلاصه را بنویسید.');

    this.saving.set(true);
    this.api.addContact(this.contact).subscribe({
      next: () => {
        this.toast.success('ثبت شد.');
        this.saving.set(false);
        this.contactForm.set(false);
        this.api.contacts().subscribe({ next: (r) => this.contacts.set(r.data) });
      },
      error: (e) => {
        this.saving.set(false);
        this.toast.error(e?.error?.message ?? 'ثبت انجام نشد.');
      },
    });
  }

  private loadRecords(): void {
    this.loading.set(true);
    const params: Record<string, string | number> = { per_page: 40 };
    if (this.search()) params['search'] = this.search();
    if (this.kind()) params['kind'] = this.kind();

    this.api.records(params).subscribe({
      next: (r) => { this.records.set(r.data); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.error('دریافت رویدادها انجام نشد.'); },
    });
  }
}
