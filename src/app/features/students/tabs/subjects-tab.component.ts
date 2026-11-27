import { Component, OnInit, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { ToastService } from '../../../core/toast.service';
import { Student } from '../student.models';
import { StudentService } from '../student.service';

@Component({
  selector: 'app-subjects-tab',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="card p-5">
      <div class="mb-4 max-w-xs">
        <label class="label" for="subj-year">سال تحصیلی</label>
        <select id="subj-year" class="input" [ngModel]="year()" (ngModelChange)="year.set($event)">
          @for (y of years(); track y.id) { <option [ngValue]="y.id">{{ y.title }}</option> }
        </select>
      </div>

      @if (!years().length) {
        <p class="text-sm text-slate-500">ابتدا از بخش «ساختار مدرسه» یک سال تحصیلی تعریف کنید.</p>
      } @else if (!subjects().length) {
        <p class="text-sm text-slate-500">درسی تعریف نشده است. از بخش «دروس» اضافه کنید.</p>
      } @else {
        <fieldset [disabled]="!canManage">
          <legend class="sr-only">درس‌های انتخابی</legend>
          <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            @for (s of subjects(); track s.id) {
              <label class="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-800">
                <input type="checkbox" class="size-4 accent-brand-600" [checked]="selected().includes(s.id)" (change)="toggle(s.id)" />
                {{ s.name }}
              </label>
            }
          </div>
        </fieldset>

        @if (canManage) {
          <div class="mt-4 flex justify-end">
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">{{ saving() ? 'در حال ذخیره…' : 'ذخیره' }}</button>
          </div>
        }
      }
    </div>
  `,
})
export class SubjectsTabComponent implements OnInit {
  private api = inject(ApiService);
  private svc = inject(StudentService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  student = input.required<Student>();
  changed = output<void>();

  years = signal<any[]>([]);
  subjects = signal<any[]>([]);
  year = signal<number | null>(null);
  selected = signal<number[]>([]);
  saving = signal(false);

  constructor() {
    // با تغییر سال یا دریافت دوباره پرونده، انتخاب‌ها از پرونده خوانده می‌شود
    effect(() => {
      const st = this.student();
      const y = this.year();
      untracked(() => this.selected.set((st.subjects ?? []).filter((s) => s.pivot.academic_year_id === y).map((s) => s.id)));
    });
  }

  get canManage(): boolean {
    return this.auth.can('students.manage');
  }

  ngOnInit(): void {
    this.api.all('structure/academic-years').subscribe({
      next: (r) => {
        this.years.set(r.data);
        this.year.set((r.data.find((y: any) => y.is_current) ?? r.data[0])?.id ?? null);
      },
      error: () => {},
    });
    this.api.all('structure/subjects').subscribe({ next: (r) => this.subjects.set(r.data), error: () => {} });
  }

  toggle(id: number): void {
    this.selected.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  save(): void {
    const y = this.year();
    if (!y) return;
    this.saving.set(true);
    this.svc.syncSubjects(this.student().id, y, this.selected()).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('درس‌های انتخابی ذخیره شد.');
        this.changed.emit();
      },
      error: () => {
        this.saving.set(false);
        this.toast.error('ذخیره انجام نشد.');
      },
    });
  }
}
