import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { FieldDef } from '../../shared/crud.types';
import { DynamicFormComponent } from '../../shared/dynamic-form.component';
import { faDigits } from '../../shared/jalali';
import { GradesService } from './grades.service';

/** صفحه اصلی تنظیمات نمره‌دهی */
@Component({
  selector: 'app-grades-settings',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-3xl">
      <h1 class="mb-4 text-xl font-bold">تنظیمات نمره‌دهی و کارنامه</h1>

      @if (needsDefaults()) {
        <div class="card mb-4 border-brand-300 p-4 dark:border-brand-800">
          <p class="text-sm">هنوز نوع ارزشیابی تعریف نشده است. می‌توانید مجموعه پیش‌فرض (شفاهی، کتبی میان‌ترم، عملی، مستمر، پایانی) را بسازید و بعد ضرایب را ویرایش کنید.</p>
          <button type="button" class="btn btn-primary mt-3" [disabled]="busy()" (click)="createDefaults()">ساخت انواع ارزشیابی پیش‌فرض</button>
        </div>
      }

      <div class="grid gap-3 sm:grid-cols-2">
        @for (i of items; track i.path) {
          <a [routerLink]="i.path" class="card block p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span class="block font-bold">{{ i.title }}</span>
            <span class="mt-1 block text-sm text-slate-500">{{ i.hint }}</span>
          </a>
        }
      </div>
    </div>
  `,
})
export class GradesSettingsComponent implements OnInit {
  private api = inject(GradesService);
  private toast = inject(ToastService);

  items = [
    { path: '/grades/settings/types', title: 'انواع ارزشیابی و ضرایب', hint: 'شفاهی، کتبی، عملی، مستمر، پایانی و ضریب پیش‌فرض هر کدام' },
    { path: '/grades/settings/schemes', title: 'معیار ارزشیابی مقاطع', hint: 'عددی، توصیفی یا کیفی؛ سقف نمره و حد نصاب قبولی هر مقطع' },
    { path: '/grades/settings/rules', title: 'قوانین ارتقا و قبولی', hint: 'حداقل معدل، حداکثر دروس مردودی و درصد حضور هر مقطع' },
    { path: '/grades/settings/template', title: 'قالب کارنامه', hint: 'عنوان، سربرگ، پانویس، نام مدیر و نمایش رتبه/میانگین کلاس' },
  ];
  needsDefaults = signal(false);
  busy = signal(false);

  ngOnInit(): void {
    this.api.assessmentTypes().subscribe({ next: (r) => this.needsDefaults.set(r.data.length === 0), error: () => {} });
  }

  createDefaults(): void {
    this.busy.set(true);
    this.api.createDefaultTypes().subscribe({
      next: () => {
        this.busy.set(false);
        this.needsDefaults.set(false);
        this.toast.success('انواع ارزشیابی ساخته شد.');
      },
      error: (e: HttpErrorResponse) => {
        this.busy.set(false);
        this.toast.error(e.error?.message ?? 'ساخت انجام نشد.');
      },
    });
  }
}

/** معیار ارزشیابی مقاطع */
@Component({
  selector: 'app-schemes-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/grades/settings" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← تنظیمات</a>
      <div class="mb-4 mt-2 flex flex-wrap items-center justify-between gap-2">
        <h1 class="text-xl font-bold">معیار ارزشیابی مقاطع</h1>
        @if (!formOpen()) { <button type="button" class="btn btn-primary" (click)="openNew()">معیار جدید</button> }
      </div>
      <p class="mb-4 text-sm text-slate-500">اگر برای یک مقطع معیار تعریف نکنید، «معیار پیش‌فرض مدرسه» (مقطع خالی) و در نهایت ۰ تا ۲۰ با حد نصاب ۱۰ استفاده می‌شود. رتبه در کارنامه و گزارش کلاس خودکار محاسبه می‌شود.</p>

      @if (formOpen()) {
        <form class="card mb-5 grid gap-4 p-5 sm:grid-cols-2" (ngSubmit)="save()">
          <div class="sm:col-span-2"><label class="label" for="sc-name">نام معیار <span class="text-red-600">*</span></label><input id="sc-name" type="text" class="input" name="name" [ngModel]="name()" (ngModelChange)="name.set($event)" />@if (err('name'); as e) { <p class="field-error">{{ e }}</p> }</div>
          <div>
            <label class="label" for="sc-stage">مقطع</label>
            <select id="sc-stage" class="input" name="stage" [ngModel]="stageId()" (ngModelChange)="stageId.set($event)"><option [ngValue]="null">پیش‌فرض مدرسه (همه مقاطع)</option>@for (s of stages(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }</select>
            @if (err('stage_id'); as e) { <p class="field-error">{{ e }}</p> }
          </div>
          <div>
            <label class="label" for="sc-type">نوع نمره‌دهی</label>
            <select id="sc-type" class="input" name="type" [ngModel]="type()" (ngModelChange)="onType($event)"><option value="numeric">عددی</option><option value="descriptive">توصیفی</option><option value="qualitative">کیفی</option></select>
          </div>
          <div><label class="label" for="sc-min">حداقل نمره</label><input id="sc-min" type="number" class="input" name="min" [ngModel]="min()" (ngModelChange)="min.set($event)" /></div>
          <div><label class="label" for="sc-max">حداکثر نمره</label><input id="sc-max" type="number" class="input" name="max" [ngModel]="max()" (ngModelChange)="max.set($event)" />@if (err('max_score'); as e) { <p class="field-error">{{ e }}</p> }</div>
          <div><label class="label" for="sc-pass">حد نصاب قبولی</label><input id="sc-pass" type="number" class="input" name="pass" [ngModel]="pass()" (ngModelChange)="pass.set($event)" />@if (err('pass_mark'); as e) { <p class="field-error">{{ e }}</p> }</div>
          <div><label class="label" for="sc-dec">تعداد رقم اعشار</label><input id="sc-dec" type="number" min="0" max="3" class="input" name="dec" [ngModel]="decimals()" (ngModelChange)="decimals.set($event)" /></div>

          @if (type() !== 'numeric') {
            <fieldset class="sm:col-span-2">
              <legend class="label">سطوح (مقدار عددی برای محاسبه معدل)</legend>
              @for (l of levels(); track $index) {
                <div class="mb-2 flex gap-2">
                  <input type="text" class="input" placeholder="عنوان سطح (مثلاً عالی)" [attr.aria-label]="'عنوان سطح ' + ($index + 1)" [ngModel]="l.label" (ngModelChange)="setLevel($index, { label: $event })" [name]="'ll' + $index" />
                  <input type="number" class="input w-28" placeholder="مقدار" [attr.aria-label]="'مقدار سطح ' + ($index + 1)" [ngModel]="l.value" (ngModelChange)="setLevel($index, { value: $event })" [name]="'lv' + $index" />
                  <button type="button" class="btn btn-danger px-3" (click)="removeLevel($index)" [attr.aria-label]="'حذف سطح ' + ($index + 1)">✕</button>
                </div>
              }
              <button type="button" class="btn btn-secondary" (click)="addLevel()">افزودن سطح</button>
              @if (err('levels'); as e) { <p class="field-error">{{ e }}</p> }
            </fieldset>
          }

          @if (general()) { <p class="field-error sm:col-span-2" role="alert">{{ general() }}</p> }
          <div class="flex justify-end gap-2 sm:col-span-2"><button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button><button type="submit" class="btn btn-primary" [disabled]="saving()">ذخیره</button></div>
        </form>
      }

      <ul class="space-y-3">
        @for (s of schemes(); track s.id) {
          <li class="card p-4">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="font-bold">{{ s.name }} <span class="badge ms-1">{{ s.stage?.name ?? 'پیش‌فرض مدرسه' }}</span></p>
                <p class="mt-1 text-sm text-slate-500">{{ typeLabels[s.type] }} · از {{ fa(s.min_score) }} تا {{ fa(s.max_score) }} · حد نصاب {{ fa(s.pass_mark) }}</p>
                @if (s.levels?.length) { <p class="mt-1 text-xs text-slate-500">سطوح: @for (l of s.levels; track l.id) { <span class="me-2">{{ l.label }} ({{ fa(l.value) }})</span> }</p> }
              </div>
              <div class="flex gap-1"><button type="button" class="btn btn-ghost px-2 py-1" (click)="edit(s)">ویرایش</button><button type="button" class="btn btn-danger px-2 py-1" (click)="remove(s)">حذف</button></div>
            </div>
          </li>
        } @empty {
          <li class="card p-8 text-center text-slate-500">معیاری تعریف نشده است؛ ۰ تا ۲۰ با حد نصاب ۱۰ استفاده می‌شود.</li>
        }
      </ul>
    </div>
  `,
})
export class SchemesPageComponent implements OnInit {
  private api = inject(GradesService);
  private lookups = inject(ApiService);
  private toast = inject(ToastService);

  fa = faDigits;
  typeLabels: Record<string, string> = { numeric: 'عددی', descriptive: 'توصیفی', qualitative: 'کیفی' };

  schemes = signal<any[]>([]);
  stages = signal<any[]>([]);
  formOpen = signal(false);
  editId = signal<number | null>(null);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  general = signal('');

  name = signal('');
  stageId = signal<number | null>(null);
  type = signal<'numeric' | 'descriptive' | 'qualitative'>('numeric');
  min = signal(0);
  max = signal(20);
  pass = signal(10);
  decimals = signal(2);
  levels = signal<{ label: string; value: number | null }[]>([]);

  ngOnInit(): void {
    this.lookups.all('structure/stages').subscribe({ next: (r) => this.stages.set(r.data), error: () => {} });
    this.load();
  }

  load(): void {
    this.api.schemes().subscribe({ next: (r) => this.schemes.set(r.data), error: () => {} });
  }

  err(key: string): string | null {
    return this.errors()[key]?.[0] ?? null;
  }

  openNew(): void {
    this.editId.set(null);
    this.name.set('');
    this.stageId.set(null);
    this.type.set('numeric');
    this.min.set(0);
    this.max.set(20);
    this.pass.set(10);
    this.decimals.set(2);
    this.levels.set([]);
    this.errors.set({});
    this.general.set('');
    this.formOpen.set(true);
  }

  edit(s: any): void {
    this.editId.set(s.id);
    this.name.set(s.name);
    this.stageId.set(s.stage_id);
    this.type.set(s.type);
    this.min.set(s.min_score);
    this.max.set(s.max_score);
    this.pass.set(s.pass_mark);
    this.decimals.set(s.decimals);
    this.levels.set((s.levels ?? []).map((l: any) => ({ label: l.label, value: l.value })));
    this.errors.set({});
    this.general.set('');
    this.formOpen.set(true);
  }

  /** با انتخاب توصیفی/کیفی، سطوح و سقف پیش‌فرض ۴ سطحی پر می‌شود */
  onType(t: 'numeric' | 'descriptive' | 'qualitative'): void {
    this.type.set(t);
    if (t !== 'numeric' && !this.levels().length) {
      this.levels.set([
        { label: 'عالی', value: 4 },
        { label: 'خوب', value: 3 },
        { label: 'قابل قبول', value: 2 },
        { label: 'نیاز به تلاش', value: 1 },
      ]);
      this.min.set(0);
      this.max.set(4);
      this.pass.set(2);
      this.decimals.set(1);
    }
  }

  setLevel(i: number, patch: Partial<{ label: string; value: number | null }>): void {
    this.levels.update((l) => l.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  }

  addLevel(): void {
    this.levels.update((l) => [...l, { label: '', value: null }]);
  }

  removeLevel(i: number): void {
    this.levels.update((l) => l.filter((_, k) => k !== i));
  }

  save(): void {
    this.errors.set({});
    this.general.set('');
    this.saving.set(true);

    const body = {
      name: this.name().trim(),
      stage_id: this.stageId(),
      type: this.type(),
      min_score: this.min(),
      max_score: this.max(),
      pass_mark: this.pass(),
      decimals: this.decimals(),
      levels: this.type() === 'numeric' ? [] : this.levels(),
    };

    this.api.saveScheme(this.editId(), body).subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success('معیار ذخیره شد.');
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.general.set(e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }

  remove(s: any): void {
    if (!confirm(`معیار «${s.name}» حذف شود؟`)) return;
    this.api.deleteScheme(s.id).subscribe({ next: () => this.load(), error: () => this.toast.error('حذف انجام نشد.') });
  }
}

const TEMPLATE_FIELDS: FieldDef[] = [
  { key: 'title', label: 'عنوان کارنامه', type: 'text', required: true, default: 'کارنامه تحصیلی', full: true },
  { key: 'header', label: 'سربرگ (مثلاً نام اداره آموزش و پرورش)', type: 'text', full: true },
  { key: 'footer', label: 'پانویس', type: 'textarea' },
  { key: 'principal', label: 'نام مدیر مدرسه (برای امضا)', type: 'text' },
  { key: 'show_rank', label: 'نمایش رتبه در کلاس', type: 'checkbox', default: true },
  { key: 'show_class_average', label: 'نمایش میانگین کلاس', type: 'checkbox', default: true },
];

/** قالب کارنامه رسمی مدرسه */
@Component({
  selector: 'app-report-template-page',
  standalone: true,
  imports: [RouterLink, DynamicFormComponent],
  template: `
    <div class="mx-auto max-w-2xl">
      <a routerLink="/grades/settings" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← تنظیمات</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">قالب کارنامه</h1>
      @if (value(); as v) {
        <div class="card p-5">
          <app-dynamic-form [fields]="fields" [value]="v" [errors]="errors()" [generalError]="general()" [saving]="saving()" submitLabel="ذخیره قالب" (submitted)="save($event)" />
        </div>
        <p class="mt-3 text-xs text-slate-500">نام مدرسه از اطلاعات مدرسه خوانده می‌شود. بعد از ذخیره، «پیش‌نمایش کارنامه» را باز کنید تا قالب را ببینید. کارنامه‌های قبلاً صادرشده تغییر نمی‌کنند.</p>
      }
    </div>
  `,
})
export class ReportTemplatePageComponent implements OnInit {
  private api = inject(GradesService);
  private toast = inject(ToastService);

  fields = TEMPLATE_FIELDS;
  value = signal<Record<string, any> | null>(null);
  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  general = signal('');

  ngOnInit(): void {
    this.api.template().subscribe({ next: (t) => this.value.set(t as any), error: () => this.general.set('دریافت قالب انجام نشد.') });
  }

  save(v: Record<string, any>): void {
    this.errors.set({});
    this.general.set('');
    this.saving.set(true);
    this.api.saveTemplate({ ...v, show_rank: !!v['show_rank'], show_class_average: !!v['show_class_average'] }).subscribe({
      next: (t) => {
        this.saving.set(false);
        this.value.set(t as any);
        this.toast.success('قالب ذخیره شد.');
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors) this.errors.set(e.error.errors);
        else this.general.set(e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }
}
