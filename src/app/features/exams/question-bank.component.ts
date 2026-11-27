import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';
import { faDigits } from '../../shared/jalali';
import { BankQuestion, DIFF_LABELS, QTYPE_LABELS, QType, extractError } from './exams.models';
import { ExamsService } from './exams.service';

@Component({
  selector: 'app-question-bank',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">بانک سؤال</h1>
        @if (canRecord) { <a routerLink="/exams/bank/new" class="btn btn-primary"><app-icon name="plus" [size]="18" /> سؤال جدید</a> }
      </div>

      <section class="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="فیلتر سؤال‌ها">
        <input type="search" class="input" placeholder="جستجو در متن سؤال" aria-label="جستجو" [ngModel]="q()" (ngModelChange)="q.set($event)" (keyup.enter)="reload()" />
        <select class="input" aria-label="درس" [ngModel]="subjectId()" (ngModelChange)="subjectId.set($event); reload()">
          <option [ngValue]="null">همه درس‌ها</option>
          @for (s of meta()?.all_subjects ?? []; track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
        </select>
        <select class="input" aria-label="پایه" [ngModel]="gradeId()" (ngModelChange)="gradeId.set($event); reload()">
          <option [ngValue]="null">همه پایه‌ها</option>
          @for (g of meta()?.grades ?? []; track g.id) { <option [ngValue]="g.id">{{ g.name }}</option> }
        </select>
        <select class="input" aria-label="نوع سؤال" [ngModel]="type()" (ngModelChange)="type.set($event); reload()">
          <option value="">همه انواع</option>
          @for (t of typeKeys; track t) { <option [value]="t">{{ typeLabels[t] }}</option> }
        </select>
        <select class="input" aria-label="فصل" [ngModel]="chapter()" (ngModelChange)="chapter.set($event); reload()">
          <option value="">همه فصل‌ها</option>
          @for (c of meta()?.chapters ?? []; track c) { <option [value]="c">{{ c }}</option> }
        </select>
        <select class="input" aria-label="مبحث" [ngModel]="topic()" (ngModelChange)="topic.set($event); reload()">
          <option value="">همه مباحث</option>
          @for (t of meta()?.topics ?? []; track t) { <option [value]="t">{{ t }}</option> }
        </select>
        <select class="input" aria-label="دشواری" [ngModel]="difficulty()" (ngModelChange)="difficulty.set($event); reload()">
          <option value="">همه سطوح دشواری</option>
          @for (d of diffKeys; track d) { <option [value]="d">{{ diffLabels[d] }}</option> }
        </select>
        <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-brand-600" [ngModel]="mine()" (ngModelChange)="mine.set($event); reload()" /> فقط سؤال‌های من</label>
      </section>

      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="rtable w-full min-w-[48rem] text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th class="px-4 py-3 text-start font-medium">سؤال</th>
                <th class="px-4 py-3 text-start font-medium">نوع</th>
                <th class="px-4 py-3 text-start font-medium">درس / فصل / مبحث</th>
                <th class="px-4 py-3 text-start font-medium">دشواری</th>
                <th class="px-4 py-3 text-start font-medium">آمار استفاده</th>
                <th class="px-4 py-3 text-start font-medium"><span class="sr-only">عملیات</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (r of rows(); track r.id) {
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td class="max-w-sm px-4 py-3" data-label="سؤال">
                    <span class="line-clamp-2">{{ r.text }}</span>
                    @if (r.has_media) { <span class="badge mt-1">دارای فایل</span> }
                  </td>
                  <td class="px-4 py-3" data-label="نوع"><span class="badge">{{ typeLabels[r.type] }}</span></td>
                  <td class="px-4 py-3" data-label="درس">
                    {{ r.subject?.name }}@if (r.grade) { <span class="text-slate-500"> — {{ r.grade.name }}</span> }
                    @if (r.chapter || r.topic) { <span class="block text-xs text-slate-500">{{ r.chapter }}@if (r.chapter && r.topic) { ، }{{ r.topic }}</span> }
                  </td>
                  <td class="px-4 py-3" data-label="دشواری">{{ diffLabels[r.difficulty] }}</td>
                  <td class="px-4 py-3" data-label="آمار">
                    @if (r.usage_count) {
                      {{ fa(r.usage_count) }} آزمون
                      @if (r.answered_count) { <span class="block text-xs text-slate-500">{{ fa(rate(r)) }}٪ پاسخ درست</span> }
                    } @else { <span class="text-slate-400">استفاده نشده</span> }
                  </td>
                  <td class="px-4 py-3" data-label="عملیات">
                    @if (canRecord) {
                      <div class="flex gap-1">
                        <a [routerLink]="['/exams/bank', r.id, 'edit']" class="btn btn-ghost px-2 py-1" [attr.aria-label]="'ویرایش سؤال ' + r.id"><app-icon name="edit" [size]="16" /></a>
                        <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(r)" [attr.aria-label]="'حذف سؤال ' + r.id"><app-icon name="trash" [size]="16" /></button>
                      </div>
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="px-4 py-12 text-center text-slate-500">@if (loading()) { در حال بارگذاری… } @else { سؤالی پیدا نشد. }</td></tr>
              }
            </tbody>
          </table>
        </div>
        @if (lastPage() > 1) {
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span class="text-slate-500">صفحه {{ fa(page()) }} از {{ fa(lastPage()) }}</span>
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary" [disabled]="page() <= 1" (click)="go(page() - 1)">قبلی</button>
              <button type="button" class="btn btn-secondary" [disabled]="page() >= lastPage()" (click)="go(page() + 1)">بعدی</button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class QuestionBankComponent implements OnInit {
  private api = inject(ExamsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  fa = faDigits;
  typeKeys = Object.keys(QTYPE_LABELS) as QType[];
  typeLabels = QTYPE_LABELS;
  diffKeys = Object.keys(DIFF_LABELS) as (keyof typeof DIFF_LABELS)[];
  diffLabels = DIFF_LABELS;

  meta = signal<any>(null);
  rows = signal<BankQuestion[]>([]);
  loading = signal(false);
  page = signal(1);
  lastPage = signal(1);

  q = signal('');
  subjectId = signal<number | null>(null);
  gradeId = signal<number | null>(null);
  type = signal('');
  chapter = signal('');
  topic = signal('');
  difficulty = signal('');
  mine = signal(false);

  get canRecord(): boolean {
    return this.auth.can('exams.record|exams.manage');
  }

  ngOnInit(): void {
    this.api.bankMeta().subscribe({ next: (m) => this.meta.set(m), error: () => {} });
    this.load();
  }

  rate(r: BankQuestion): number {
    return r.answered_count ? Math.round(((r.correct_count ?? 0) / r.answered_count) * 100) : 0;
  }

  load(): void {
    this.loading.set(true);
    this.api
      .bankList({
        page: this.page(),
        q: this.q().trim(),
        subject_id: this.subjectId(),
        grade_id: this.gradeId(),
        type: this.type(),
        chapter: this.chapter(),
        topic: this.topic(),
        difficulty: this.difficulty(),
        mine: this.mine(),
      })
      .subscribe({
        next: (r) => {
          this.rows.set(r.data);
          this.lastPage.set(r.last_page);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.toast.error('دریافت فهرست سؤال‌ها انجام نشد.');
        },
      });
  }

  reload(): void {
    this.page.set(1);
    this.load();
  }

  go(p: number): void {
    this.page.set(p);
    this.load();
  }

  remove(r: BankQuestion): void {
    if (!confirm('این سؤال از بانک حذف شود؟ آزمون‌هایی که قبلاً از آن استفاده کرده‌اند تغییری نمی‌کنند.')) return;
    this.api.bankDelete(r.id).subscribe({
      next: () => {
        this.toast.success('سؤال حذف شد.');
        this.load();
      },
      error: (e) => this.toast.error(extractError(e, 'حذف انجام نشد.')),
    });
  }
}
