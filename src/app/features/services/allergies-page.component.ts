import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { PickedStudent, StudentPickerComponent } from '../../shared/student-picker.component';
import { Row, ServicesApi, msg } from './services.api';

const SEV: Record<string, string> = { mild: 'خفیف', moderate: 'متوسط', severe: 'شدید' };

/** حساسیت‌های غذایی (اطلاعات حساس؛ فقط با مجوز ویژه) */
@Component({
  selector: 'app-allergies-page',
  standalone: true,
  imports: [FormsModule, StudentPickerComponent],
  template: `
    <div class="mx-auto max-w-4xl">
      <div class="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div><h1 class="text-xl font-bold">حساسیت‌های غذایی</h1><p class="mt-1 text-sm text-slate-500">این اطلاعات فقط برای افراد دارای مجوز دیده می‌شود و هنگام سفارش غذا و بوفه هشدار می‌دهد.</p></div>
        <button type="button" class="btn btn-primary" (click)="open()">ثبت حساسیت</button>
      </div>
      <div class="card mb-3 p-3"><input class="input" type="search" placeholder="جست‌وجوی ماده یا دانش‌آموز" [ngModel]="q()" (ngModelChange)="q.set($event)" name="aq" aria-label="جست‌وجو" /></div>
      <div class="card overflow-hidden"><table class="rtable w-full text-sm"><tbody class="divide-y divide-slate-100 dark:divide-slate-800">
        @for (a of shown(); track a['id']) {
          <tr>
            <td class="px-4 py-2.5 font-medium" data-label="دانش‌آموز">{{ a['student']?.first_name }} {{ a['student']?.last_name }}</td>
            <td class="px-4 py-2.5" data-label="ماده">{{ a['allergen'] }}</td>
            <td class="px-4 py-2.5" data-label="شدت"><span class="badge" [class.badge-danger]="a['severity'] === 'severe'" [class.badge-warn]="a['severity'] === 'moderate'">{{ sev[a['severity']] }}</span></td>
            <td class="px-4 py-2.5 text-xs text-slate-500" data-label="توضیح">{{ a['note'] }}</td>
            <td class="px-4 py-2 text-end" data-label=""><button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove(a)">حذف</button></td>
          </tr>
        } @empty { <tr><td class="px-4 py-10 text-center text-slate-500">موردی ثبت نشده است.</td></tr> }
      </tbody></table></div>
    </div>

    @if (formOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div class="card w-full max-w-md p-5">
        <h2 class="mb-3 font-bold">ثبت حساسیت غذایی</h2>
        <label class="label">دانش‌آموز</label><app-student-picker (selected)="onStudent($event)" />
        <label class="label mt-3">ماده (مثلاً گلوتن، شیر، بادام‌زمینی)</label><input class="input" [(ngModel)]="form['allergen']" name="alAl" />
        <label class="label mt-3">شدت</label><select class="input" [(ngModel)]="form['severity']" name="alSev"><option value="mild">خفیف</option><option value="moderate">متوسط</option><option value="severe">شدید</option></select>
        <label class="label mt-3">توضیح</label><input class="input" [(ngModel)]="form['note']" name="alNote" />
        @if (error()) { <p class="mt-2 text-sm text-red-600">{{ error() }}</p> }
        <div class="mt-4 flex justify-end gap-2"><button type="button" class="btn btn-secondary" (click)="formOpen.set(false)">انصراف</button><button type="button" class="btn btn-primary" [disabled]="!form['student_id'] || !form['allergen']" (click)="save()">ثبت</button></div>
      </div></div>
    }
  `,
})
export class AllergiesPageComponent {
  private api = inject(ServicesApi);
  private toast = inject(ToastService);
  sev = SEV;
  rows = signal<Row[]>([]);
  q = signal('');
  formOpen = signal(false);
  form: Row = {};
  error = signal('');

  shown = () => {
    const t = this.q().trim().toLowerCase();
    return this.rows().filter((a) => !t || (a['allergen'] + ' ' + (a['student']?.first_name ?? '') + ' ' + (a['student']?.last_name ?? '')).toLowerCase().includes(t));
  };

  constructor() { this.load(); }
  load(): void { this.api.get('allergies', { all: 1 }).subscribe({ next: (r) => this.rows.set(r.data), error: (e) => this.toast.error(msg(e)) }); }
  open(): void { this.form = { student_id: null, allergen: '', severity: 'moderate', note: '' }; this.error.set(''); this.formOpen.set(true); }
  onStudent(s: PickedStudent | null): void { this.form['student_id'] = s?.id ?? null; }
  save(): void { this.api.post('allergies', this.form).subscribe({ next: () => { this.formOpen.set(false); this.toast.success('ثبت شد.'); this.load(); }, error: (e) => this.error.set(msg(e)) }); }
  remove(a: Row): void { if (confirm('این مورد حذف شود؟')) this.api.del(`allergies/${a['id']}`).subscribe({ next: () => this.load(), error: (e) => this.toast.error(msg(e)) }); }
}
