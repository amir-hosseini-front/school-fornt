import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface PickedStudent {
  id: number;
  full_name: string;
  student_code: string | null;
}

/** انتخاب دانش‌آموز با جست‌وجوی نام/کد/موبایل */
@Component({
  selector: 'app-student-picker',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="relative">
      @if (picked(); as p) {
        <div class="input flex items-center justify-between">
          <span>{{ p.full_name }} <span class="text-xs text-slate-500">{{ p.student_code }}</span></span>
          <button type="button" class="text-xs text-red-600" (click)="clear()">تغییر</button>
        </div>
      } @else {
        <input class="input" type="search" [placeholder]="placeholder()" [ngModel]="q()" (ngModelChange)="type($event)" name="stPick" autocomplete="off" aria-label="جست‌وجوی دانش‌آموز" />
        @if (results().length) {
          <div class="absolute start-0 top-full z-40 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900" role="listbox">
            @for (s of results(); track s.id) {
              <button type="button" class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm hover:bg-slate-100 dark:hover:bg-slate-800" (click)="pick(s)">
                <span>{{ s.full_name }}</span><span class="text-xs text-slate-500">{{ s.student_code }}</span>
              </button>
            }
          </div>
        }
      }
    </div>
  `,
})
export class StudentPickerComponent {
  private http = inject(HttpClient);
  placeholder = input('نام، کد یا موبایل دانش‌آموز…');
  selected = output<PickedStudent | null>();

  q = signal('');
  results = signal<PickedStudent[]>([]);
  picked = signal<PickedStudent | null>(null);
  private input$ = new Subject<string>();

  constructor() {
    this.input$
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((t) => (t.trim().length < 2 ? of(null) : this.http.get<any>(`${environment.apiUrl}/students`, { params: new HttpParams().set('search', t).set('per_page', 8) }).pipe(catchError(() => of(null))))),
      )
      .subscribe((r) => this.results.set(r ? r.data.map((s: any) => ({ id: s.id, full_name: s.full_name ?? `${s.first_name} ${s.last_name}`, student_code: s.student_code })) : []));
  }

  type(v: string): void { this.q.set(v); this.input$.next(v); }
  pick(s: PickedStudent): void { this.picked.set(s); this.results.set([]); this.selected.emit(s); }
  clear(): void { this.picked.set(null); this.q.set(''); this.selected.emit(null); }
}
