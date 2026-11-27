import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { StudentService } from '../students/student.service';
import { AttendanceService } from './attendance.service';

interface Member {
  id: number;
  full_name: string;
  student_code: string;
}

const TYPE_LABELS: Record<string, string> = { remedial: 'جبرانی', private: 'خصوصی', extracurricular: 'فوق‌برنامه' };

@Component({
  selector: 'app-extracurricular-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-3xl">
      <h1 class="mb-1 text-xl font-bold">عضویت در کلاس‌های فوق‌برنامه</h1>
      <p class="mb-4 text-sm text-slate-500">دانش‌آموزان کلاس‌های فوق‌برنامه، جبرانی و خصوصی را مشخص کنید تا معلم بتواند حضور آن‌ها را در «دفتر کلاسی» ثبت کند. (کلاس‌ها در «ساختار مدرسه ← کلاس‌ها» با همین نوع تعریف می‌شوند.)</p>

      <div class="card mb-4 p-4">
        <label class="label" for="ex-class">کلاس</label>
        <select id="ex-class" class="input" [ngModel]="classroomId()" (ngModelChange)="select($event)">
          <option [ngValue]="null">انتخاب کنید</option>
          @for (c of classes(); track c.id) { <option [ngValue]="c.id">{{ c.name }} — {{ types[c.type] }} ({{ fa(c.members_count) }} نفر)</option> }
        </select>
        @if (!classes().length && !loading()) { <p class="mt-2 text-sm text-slate-500">کلاس فوق‌برنامه‌ای تعریف نشده است.</p> }
      </div>

      @if (classroomId()) {
        <section class="card mb-4 p-4" aria-labelledby="mem-h">
          <h2 id="mem-h" class="mb-3 font-bold">اعضا ({{ fa(members().length) }})</h2>
          <ul class="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            @for (m of members(); track m.id) {
              <li class="flex items-center justify-between gap-2 py-2">
                <span>{{ m.full_name }} <span class="text-xs text-slate-500">({{ m.student_code }})</span></span>
                <button type="button" class="btn btn-danger px-2 py-1" (click)="remove(m.id)">حذف</button>
              </li>
            } @empty {
              <li class="py-2 text-slate-500">عضوی ندارد.</li>
            }
          </ul>
        </section>

        <section class="card p-4" aria-labelledby="add-h">
          <h2 id="add-h" class="mb-3 font-bold">افزودن دانش‌آموز</h2>
          <input type="search" class="input" placeholder="جست‌وجوی نام یا کد دانش‌آموزی" aria-label="جست‌وجوی دانش‌آموز" (input)="search($any($event.target).value)" />
          <ul class="mt-3 divide-y divide-slate-100 text-sm dark:divide-slate-800">
            @for (s of results(); track s.id) {
              <li class="flex items-center justify-between gap-2 py-2">
                <span>{{ s.full_name }} <span class="text-xs text-slate-500">({{ s.student_code }})</span></span>
                @if (isMember(s.id)) { <span class="badge badge-ok">عضو است</span> } @else { <button type="button" class="btn btn-secondary px-2 py-1" (click)="add(s)">افزودن</button> }
              </li>
            }
          </ul>
        </section>

        <div class="mt-4 flex justify-end">
          <button type="button" class="btn btn-primary" [disabled]="saving() || !dirty()" (click)="save()">{{ saving() ? 'در حال ذخیره…' : 'ذخیره اعضا' }}</button>
        </div>
      }
    </div>
  `,
})
export class ExtracurricularPageComponent implements OnInit {
  private api = inject(AttendanceService);
  private students = inject(StudentService);
  private toast = inject(ToastService);

  fa = faDigits;
  types = TYPE_LABELS;
  classes = signal<any[]>([]);
  classroomId = signal<number | null>(null);
  members = signal<Member[]>([]);
  results = signal<Member[]>([]);
  loading = signal(true);
  saving = signal(false);
  dirty = signal(false);
  private timer: any;

  ngOnInit(): void {
    this.loadClasses();
  }

  private loadClasses(): void {
    this.api.extracurricular().subscribe({
      next: (r) => {
        this.classes.set(r.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  select(id: number | null): void {
    this.classroomId.set(id);
    this.results.set([]);
    this.dirty.set(false);
    this.members.set([]);
    if (id) this.api.members(id).subscribe((r) => this.members.set(r.data as Member[]));
  }

  search(term: string): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (term.trim().length < 2) {
        this.results.set([]);
        return;
      }
      this.students.list({ search: term.trim(), status: 'active', per_page: 15 }).subscribe((r) => this.results.set(r.data as any));
    }, 300);
  }

  isMember(id: number): boolean {
    return this.members().some((m) => m.id === id);
  }

  add(s: Member): void {
    this.members.update((m) => [...m, { id: s.id, full_name: s.full_name, student_code: s.student_code }]);
    this.dirty.set(true);
  }

  remove(id: number): void {
    this.members.update((m) => m.filter((x) => x.id !== id));
    this.dirty.set(true);
  }

  save(): void {
    const id = this.classroomId();
    if (!id) return;
    this.saving.set(true);
    this.api.syncMembers(id, this.members().map((m) => m.id)).subscribe({
      next: (r) => {
        this.saving.set(false);
        this.dirty.set(false);
        this.members.set(r.data as Member[]);
        this.toast.success('اعضا ذخیره شد.');
        this.loadClasses();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        this.toast.error(e.error?.message ?? 'ذخیره انجام نشد.');
      },
    });
  }
}
