import { HttpErrorResponse } from "@angular/common/http";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { ApiService } from "../../core/api.service";
import { ToastService } from "../../core/toast.service";
import { JalaliDateInputComponent } from "../../shared/jalali-date-input.component";
import { faDigits } from "../../shared/jalali";
import { Question } from "./homework.models";
import { HomeworkService } from "./homework.service";
import { Observable } from "rxjs";

@Component({
  selector: "app-homework-form",
  standalone: true,
  imports: [FormsModule, RouterLink, JalaliDateInputComponent],
  template: `
    <div class="mx-auto max-w-3xl">
      <a
        routerLink="/homework"
        class="text-sm text-brand-700 hover:underline dark:text-brand-400"
        >← بازگشت</a
      >
      <h1 class="mb-4 mt-2 text-xl font-bold">
        {{ editId ? "ویرایش تکلیف" : "تکلیف جدید" }}
      </h1>

      @if (meta(); as m) {
        <form class="space-y-5" (ngSubmit)="save()">
          <section class="card grid gap-4 p-5 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label class="label" for="hf-title"
                >عنوان <span class="text-red-600">*</span></label
              >
              <input
                id="hf-title"
                type="text"
                class="input"
                name="title"
                [ngModel]="title()"
                (ngModelChange)="title.set($event)"
              />
              @if (err("title"); as e) {
                <p class="field-error">{{ e }}</p>
              }
            </div>

            <div>
              <label class="label" for="hf-class"
                >کلاس <span class="text-red-600">*</span></label
              >
              <select
                id="hf-class"
                class="input"
                name="classroom"
                [ngModel]="classroomId()"
                (ngModelChange)="onClassroom($event)"
                [disabled]="!!editId"
              >
                <option [ngValue]="null">انتخاب کنید</option>
                @for (c of classroomOptions(); track c.id) {
                  <option [ngValue]="c.id">{{ c.label }}</option>
                }
              </select>
              @if (err("classroom_id"); as e) {
                <p class="field-error">{{ e }}</p>
              }
            </div>
            <div>
              <label class="label" for="hf-subject"
                >درس <span class="text-red-600">*</span></label
              >
              <select
                id="hf-subject"
                class="input"
                name="subject"
                [ngModel]="subjectId()"
                (ngModelChange)="subjectId.set($event)"
                [disabled]="!!editId"
              >
                <option [ngValue]="null">انتخاب کنید</option>
                @for (s of subjectOptions(); track s.id) {
                  <option [ngValue]="s.id">{{ s.name }}</option>
                }
              </select>
              @if (err("subject_id"); as e) {
                <p class="field-error">{{ e }}</p>
              }
            </div>

            @if (m.is_manager && !editId) {
              <div class="sm:col-span-2">
                <label class="label" for="hf-staff">معلم</label>
                <select
                  id="hf-staff"
                  class="input"
                  name="staff"
                  [ngModel]="staffId()"
                  (ngModelChange)="staffId.set($event)"
                >
                  <option [ngValue]="null">خودم</option>
                  @for (s of allStaff(); track s.id) {
                    <option [ngValue]="s.id">{{ s.full_name }}</option>
                  }
                </select>
                @if (err("staff_id"); as e) {
                  <p class="field-error">{{ e }}</p>
                }
              </div>
            }

            <div>
              <span class="label"
                >تاریخ مهلت <span class="text-red-600">*</span></span
              >
              <app-jalali-date-input
                name="due"
                [ngModel]="dueDate()"
                (ngModelChange)="dueDate.set($event)"
              />
              @if (err("due_date"); as e) {
                <p class="field-error">{{ e }}</p>
              }
            </div>
            <div>
              <label class="label" for="hf-time">ساعت مهلت</label>
              <input
                id="hf-time"
                type="time"
                dir="ltr"
                class="input"
                name="time"
                [ngModel]="dueTime()"
                (ngModelChange)="dueTime.set($event)"
              />
            </div>

            <div class="sm:col-span-2">
              <label class="label" for="hf-desc">توضیحات</label>
              <textarea
                id="hf-desc"
                rows="4"
                class="input"
                name="desc"
                [ngModel]="description()"
                (ngModelChange)="description.set($event)"
              ></textarea>
              <p class="mt-1 text-xs text-slate-500">
                فایل‌های پیوست (PDF، تصویر، صوت، ویدئو) را بعد از ذخیره در صفحه
                تکلیف اضافه کنید.
              </p>
            </div>
          </section>

          @if (!editId) {
            <section class="card grid gap-4 p-5 sm:grid-cols-2">
              <fieldset class="sm:col-span-2">
                <legend class="label">نوع تکلیف</legend>
                <div class="flex flex-wrap gap-4 text-sm">
                  <label class="flex items-center gap-2"
                    ><input
                      type="radio"
                      class="accent-brand-600"
                      name="kind"
                      value="regular"
                      [ngModel]="kind()"
                      (ngModelChange)="kind.set($event)"
                    />
                    معمولی (پاسخ متنی یا فایل)</label
                  >
                  <label class="flex items-center gap-2"
                    ><input
                      type="radio"
                      class="accent-brand-600"
                      name="kind"
                      value="quiz"
                      [ngModel]="kind()"
                      (ngModelChange)="kind.set($event)"
                    />
                    چندگزینه‌ای (تصحیح خودکار)</label
                  >
                </div>
              </fieldset>

              <fieldset class="sm:col-span-2">
                <legend class="label">برای چه کسانی؟</legend>
                <div class="flex flex-wrap gap-4 text-sm">
                  <label class="flex items-center gap-2"
                    ><input
                      type="radio"
                      class="accent-brand-600"
                      name="target"
                      value="class"
                      [ngModel]="target()"
                      (ngModelChange)="target.set($event)"
                    />
                    کل کلاس</label
                  >
                  <label class="flex items-center gap-2"
                    ><input
                      type="radio"
                      class="accent-brand-600"
                      name="target"
                      value="students"
                      [ngModel]="target()"
                      (ngModelChange)="target.set($event)"
                    />
                    گروه یا دانش‌آموزان مشخص</label
                  >
                </div>
                @if (target() === "students") {
                  <div class="mt-3 grid gap-1 sm:grid-cols-2">
                    @for (s of roster(); track s.id) {
                      <label class="flex items-center gap-2 text-sm"
                        ><input
                          type="checkbox"
                          class="size-4 accent-brand-600"
                          [checked]="studentIds().includes(s.id)"
                          (change)="toggleStudent(s.id)"
                        />
                        {{ s.full_name }}</label
                      >
                    } @empty {
                      <p class="text-sm text-slate-500">
                        ابتدا کلاس را انتخاب کنید.
                      </p>
                    }
                  </div>
                  @if (err("student_ids"); as e) {
                    <p class="field-error">{{ e }}</p>
                  }
                }
              </fieldset>

              <div>
                <label class="label" for="hf-rec">تکرار</label>
                <select
                  id="hf-rec"
                  class="input"
                  name="rec"
                  [ngModel]="recurrence()"
                  (ngModelChange)="recurrence.set($event)"
                >
                  <option value="none">بدون تکرار</option>
                  <option value="daily">روزانه</option>
                  <option value="weekly">هفتگی</option>
                </select>
              </div>
              @if (recurrence() !== "none") {
                <div>
                  <span class="label">تا تاریخ</span>
                  <app-jalali-date-input
                    name="until"
                    [ngModel]="recurrenceUntil()"
                    (ngModelChange)="recurrenceUntil.set($event)"
                  />
                  @if (err("recurrence_until"); as e) {
                    <p class="field-error">{{ e }}</p>
                  }
                </div>
              }
            </section>
          }

          <section class="card grid gap-4 p-5 sm:grid-cols-3">
            @if (kind() === "regular") {
              <div>
                <label class="label" for="hf-max">نمره کامل (اختیاری)</label>
                <input
                  id="hf-max"
                  type="number"
                  min="0"
                  class="input"
                  name="max"
                  [ngModel]="maxScore()"
                  (ngModelChange)="maxScore.set($event)"
                />
                @if (err("max_score"); as e) {
                  <p class="field-error">{{ e }}</p>
                }
              </div>
            }
            <div>
              <label class="label" for="hf-rem"
                >یادآوری (ساعت پیش از مهلت)</label
              >
              <input
                id="hf-rem"
                type="number"
                min="0"
                max="168"
                class="input"
                name="rem"
                [ngModel]="remindHours()"
                (ngModelChange)="remindHours.set($event)"
              />
              <p class="mt-1 text-xs text-slate-500">۰ = بدون یادآوری</p>
            </div>
            @if (kind() === "regular") {
              <label class="flex items-center gap-2 self-end pb-2 text-sm"
                ><input
                  type="checkbox"
                  class="size-4 accent-brand-600"
                  name="resub"
                  [ngModel]="allowResubmit()"
                  (ngModelChange)="allowResubmit.set($event)"
                />
                ارسال چندباره تا پایان مهلت</label
              >
            }
          </section>

          @if (kind() === "quiz" && !editId) {
            <section class="card p-5" aria-labelledby="q-h">
              <h2 id="q-h" class="mb-3 font-bold">سؤال‌های چندگزینه‌ای</h2>
              @if (err("questions"); as e) {
                <p class="field-error mb-2">{{ e }}</p>
              }
              @for (q of questions(); track $index; let qi = $index) {
                <div
                  class="mb-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div class="mb-2 flex gap-2">
                    <input
                      type="text"
                      class="input"
                      [placeholder]="'متن سؤال ' + fa(qi + 1)"
                      [attr.aria-label]="'متن سؤال ' + (qi + 1)"
                      [ngModel]="q.text"
                      (ngModelChange)="setQ(qi, { text: $event })"
                      [name]="'qt' + qi"
                    />
                    <input
                      type="number"
                      min="0.25"
                      step="0.25"
                      class="input w-24"
                      placeholder="نمره"
                      [attr.aria-label]="'نمره سؤال ' + (qi + 1)"
                      [ngModel]="q.points"
                      (ngModelChange)="setQ(qi, { points: $event })"
                      [name]="'qp' + qi"
                    />
                    <button
                      type="button"
                      class="btn btn-danger px-3"
                      (click)="removeQ(qi)"
                      [attr.aria-label]="'حذف سؤال ' + (qi + 1)"
                    >
                      ✕
                    </button>
                  </div>
                  @for (o of q.options; track $index; let oi = $index) {
                    <div class="mb-1 flex items-center gap-2">
                      <input
                        type="radio"
                        class="accent-brand-600"
                        [name]="'qc' + qi"
                        [checked]="q.correct_index === oi"
                        (change)="setQ(qi, { correct_index: oi })"
                        [attr.aria-label]="
                          'گزینه صحیح سؤال ' + (qi + 1) + ': گزینه ' + (oi + 1)
                        "
                      />
                      <input
                        type="text"
                        class="input py-1.5"
                        [placeholder]="'گزینه ' + fa(oi + 1)"
                        [ngModel]="o"
                        (ngModelChange)="setOption(qi, oi, $event)"
                        [name]="'qo' + qi + '_' + oi"
                      />
                      @if (q.options.length > 2) {
                        <button
                          type="button"
                          class="btn btn-ghost px-2 py-1"
                          (click)="removeOption(qi, oi)"
                          [attr.aria-label]="'حذف گزینه ' + (oi + 1)"
                        >
                          ✕
                        </button>
                      }
                    </div>
                  }
                  @if (q.options.length < 6) {
                    <button
                      type="button"
                      class="btn btn-ghost px-2 py-1 text-xs"
                      (click)="addOption(qi)"
                    >
                      افزودن گزینه
                    </button>
                  }
                  <p class="mt-1 text-xs text-slate-500">
                    دکمه رادیویی کنار هر گزینه، پاسخ صحیح را مشخص می‌کند.
                  </p>
                </div>
              }
              <button type="button" class="btn btn-secondary" (click)="addQ()">
                افزودن سؤال
              </button>
            </section>
          }

          @if (general()) {
            <p class="field-error" role="alert">{{ general() }}</p>
          }
          <div class="flex justify-end gap-2">
            <a routerLink="/homework" class="btn btn-secondary">انصراف</a>
            <button type="submit" class="btn btn-primary" [disabled]="saving()">
              {{ saving() ? "در حال ذخیره…" : "ذخیره" }}
            </button>
          </div>
        </form>
      } @else {
        <p class="text-center text-slate-500">
          {{ general() || "در حال بارگذاری…" }}
        </p>
      }
    </div>
  `,
})
export class HomeworkFormComponent implements OnInit {
  private api = inject(HomeworkService);
  private lookups = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  fa = faDigits;
  editId = Number(this.route.snapshot.paramMap.get("id")) || null;

  meta = signal<any>(null);
  allClassrooms = signal<any[]>([]);
  allSubjects = signal<any[]>([]);
  allStaff = signal<any[]>([]);
  roster = signal<{ id: number; full_name: string }[]>([]);

  title = signal("");
  description = signal("");
  classroomId = signal<number | null>(null);
  subjectId = signal<number | null>(null);
  staffId = signal<number | null>(null);
  dueDate = signal<string | null>(null);
  dueTime = signal("23:59");
  kind = signal<"regular" | "quiz">("regular");
  target = signal<"class" | "students">("class");
  studentIds = signal<number[]>([]);
  recurrence = signal<"none" | "daily" | "weekly">("none");
  recurrenceUntil = signal<string | null>(null);
  maxScore = signal<number | null>(null);
  remindHours = signal(24);
  allowResubmit = signal(true);
  questions = signal<Question[]>([]);

  saving = signal(false);
  errors = signal<Record<string, string[]>>({});
  general = signal("");

  classroomOptions = computed(() => {
    const m = this.meta();
    if (!m) return [];
    if (m.is_manager)
      return this.allClassrooms().map((c) => ({
        id: c.id as number,
        label: `${c.name}${c.grade ? " — " + c.grade.name : ""}${c.academic_year ? " (" + c.academic_year.title + ")" : ""}`,
      }));
    const seen = new Map<number, string>();
    for (const a of m.assignments)
      if (a.classroom && !seen.has(a.classroom_id))
        seen.set(a.classroom_id, a.classroom.name);
    return [...seen].map(([id, label]) => ({ id, label }));
  });

  subjectOptions = computed(() => {
    const m = this.meta();
    if (!m) return [];
    if (m.is_manager)
      return this.allSubjects().map((s) => ({
        id: s.id as number,
        name: s.name as string,
      }));
    return m.assignments
      .filter((a: any) => a.classroom_id === this.classroomId() && a.subject)
      .map((a: any) => ({
        id: a.subject_id as number,
        name: a.subject.name as string,
      }));
  });

  ngOnInit(): void {
    this.api.meta().subscribe({
      next: (m) => {
        this.meta.set(m);
        if (m.is_manager) {
          this.lookups.all("structure/classrooms").subscribe({
            next: (r) => this.allClassrooms.set(r.data),
            error: () => {},
          });
          this.lookups.all("structure/subjects").subscribe({
            next: (r) => this.allSubjects.set(r.data),
            error: () => {},
          });
          this.lookups.all("staff").subscribe({
            next: (r) =>
              this.allStaff.set(r.data.filter((s: any) => s.status !== "left")),
            error: () => {},
          });
        }
        if (this.editId) this.loadExisting();
      },
      error: () => this.general.set("دریافت اطلاعات فرم انجام نشد."),
    });
  }

  private loadExisting(): void {
    this.api.get(this.editId!).subscribe({
      next: (r) => {
        const h = r.homework;
        this.title.set(h.title);
        this.description.set(h.description ?? "");
        this.classroomId.set(h.classroom_id);
        this.subjectId.set(h.subject_id);
        this.kind.set(h.kind);
        const due = new Date(h.due_at);
        const p = (n: number) => String(n).padStart(2, "0");
        this.dueDate.set(
          `${due.getFullYear()}-${p(due.getMonth() + 1)}-${p(due.getDate())}`,
        );
        this.dueTime.set(`${p(due.getHours())}:${p(due.getMinutes())}`);
        this.maxScore.set(h.max_score);
        this.remindHours.set(h.remind_hours);
        this.allowResubmit.set(h.allow_resubmit);
      },
      error: () => this.general.set("این تکلیف پیدا نشد یا دسترسی ندارید."),
    });
  }

  onClassroom(id: number | null): void {
    this.classroomId.set(id);
    const options = this.subjectOptions();
    this.subjectId.set(options.length === 1 ? options[0].id : null);
    this.studentIds.set([]);
    this.roster.set([]);
    if (id)
      this.api
        .roster(id)
        .subscribe({ next: (r) => this.roster.set(r.data), error: () => {} });
  }

  toggleStudent(id: number): void {
    this.studentIds.update((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id],
    );
  }

  // ---------- سؤال‌ها ----------
  addQ(): void {
    this.questions.update((q) => [
      ...q,
      { text: "", options: ["", "", "", ""], correct_index: 0, points: 1 },
    ]);
  }

  removeQ(i: number): void {
    this.questions.update((q) => q.filter((_, k) => k !== i));
  }

  setQ(i: number, patch: Partial<Question>): void {
    this.questions.update((q) =>
      q.map((x, k) => (k === i ? { ...x, ...patch } : x)),
    );
  }

  setOption(qi: number, oi: number, value: string): void {
    this.questions.update((q) =>
      q.map((x, k) =>
        k === qi
          ? { ...x, options: x.options.map((o, j) => (j === oi ? value : o)) }
          : x,
      ),
    );
  }

  addOption(qi: number): void {
    this.questions.update((q) =>
      q.map((x, k) => (k === qi ? { ...x, options: [...x.options, ""] } : x)),
    );
  }

  removeOption(qi: number, oi: number): void {
    this.questions.update((q) =>
      q.map((x, k) => {
        if (k !== qi) return x;
        const options = x.options.filter((_, j) => j !== oi);
        return {
          ...x,
          options,
          correct_index: Math.min(x.correct_index ?? 0, options.length - 1),
        };
      }),
    );
  }

  err(key: string): string | null {
    return this.errors()[key]?.[0] ?? null;
  }

  save(): void {
    this.errors.set({});
    this.general.set("");

    const missing: Record<string, string[]> = {};
    if (!this.title().trim()) missing["title"] = ["عنوان را بنویسید."];
    if (!this.classroomId()) missing["classroom_id"] = ["کلاس را انتخاب کنید."];
    if (!this.subjectId()) missing["subject_id"] = ["درس را انتخاب کنید."];
    if (!this.dueDate()) missing["due_date"] = ["تاریخ مهلت را انتخاب کنید."];
    if (this.kind() === "quiz" && !this.editId && !this.questions().length)
      missing["questions"] = ["حداقل یک سؤال اضافه کنید."];
    if (Object.keys(missing).length) {
      this.errors.set(missing);
      return;
    }

    const base: any = {
      title: this.title().trim(),
      description: this.description().trim() || null,
      due_date: this.dueDate(),
      due_time: this.dueTime() || "23:59",
      max_score: this.kind() === "regular" ? this.maxScore() : null,
      allow_resubmit: this.allowResubmit(),
      remind_hours: this.remindHours() ?? 0,
    };

    const body = this.editId
      ? base
      : {
          ...base,
          classroom_id: this.classroomId(),
          subject_id: this.subjectId(),
          staff_id: this.meta()?.is_manager ? this.staffId() : null,
          kind: this.kind(),
          target: this.target(),
          student_ids: this.target() === "students" ? this.studentIds() : [],
          recurrence: this.recurrence(),
          recurrence_until:
            this.recurrence() === "none" ? null : this.recurrenceUntil(),
          questions:
            this.kind() === "quiz"
              ? this.questions().map((q) => ({ ...q, points: q.points ?? 1 }))
              : null,
        };

    this.saving.set(true);
    const req: Observable<any> = this.editId
      ? this.api.update(this.editId, body)
      : this.api.create(body);
    req.subscribe({
      next: (r: any) => {
        this.saving.set(false);
        this.toast.success(
          !this.editId && r.count > 1
            ? `${faDigits(r.count)} تکلیف تکرارشونده ساخته شد.`
            : "تکلیف ذخیره شد.",
        );
        this.router.navigate(["/homework", this.editId ?? r.id]);
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        if (e.status === 422 && e.error?.errors)
          this.errors.set(e.error.errors);
        else this.general.set(e.error?.message ?? "ذخیره انجام نشد.");
      },
    });
  }
}
