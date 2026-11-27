import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { PlatformService, Row } from './platform.service';

/** فیلترهای ذخیره‌شدهٔ هر کاربر برای یک صفحهٔ فهرست؛ فیلتر «پیش‌فرض» هنگام ورود خودکار اعمال می‌شود. */
@Component({
  selector: 'app-saved-filters',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="flex flex-wrap items-center gap-2 text-sm">
      <select class="input w-auto" aria-label="فیلترهای ذخیره‌شده" [ngModel]="selected()" (ngModelChange)="pick($event)" name="savedFilter">
        <option value="">فیلترهای ذخیره‌شده…</option>
        @for (f of list(); track f['id']) { <option [value]="f['id']">{{ f['is_default'] ? '★ ' : '' }}{{ f['name'] }}</option> }
      </select>
      <button type="button" class="btn btn-secondary px-2 py-1" [disabled]="!hasCurrent()" (click)="save()">ذخیرهٔ فیلتر فعلی</button>
      @if (selected()) {
        <button type="button" class="btn btn-ghost px-2 py-1" (click)="toggleDefault()">پیش‌فرض</button>
        <button type="button" class="btn btn-ghost px-2 py-1 text-red-600" (click)="remove()">حذف</button>
      }
    </div>
  `,
})
export class SavedFiltersComponent implements OnInit {
  private api = inject(PlatformService);
  private toast = inject(ToastService);

  scope = input.required<string>();
  current = input<Record<string, unknown>>({});
  apply = output<Record<string, any>>();

  list = signal<Row[]>([]);
  selected = signal('');

  ngOnInit(): void {
    this.load(true);
  }

  hasCurrent(): boolean {
    return Object.values(this.current()).some((v) => v !== '' && v !== null && v !== undefined);
  }

  private load(applyDefault = false): void {
    this.api.savedFilters(this.scope()).subscribe({
      next: (r) => {
        this.list.set(r['data']);
        const d = (r['data'] as Row[]).find((f) => f['is_default']);
        if (applyDefault && d && !this.hasCurrent()) {
          this.selected.set(String(d['id']));
          this.apply.emit(d['payload']);
        }
      },
      error: () => undefined,
    });
  }

  pick(id: string): void {
    this.selected.set(id);
    const f = this.list().find((x) => String(x['id']) === id);
    if (f) this.apply.emit(f['payload']);
  }

  save(): void {
    const name = prompt('نام این فیلتر را بنویسید (مثلاً «پایه هفتم - غایبین»):')?.trim();
    if (!name) return;
    this.api.saveFilter({ scope: this.scope(), name, payload: this.current() }).subscribe({
      next: () => { this.toast.success('فیلتر ذخیره شد.'); this.load(); },
      error: (e) => this.toast.error(e?.error?.message ?? 'ذخیره نشد.'),
    });
  }

  toggleDefault(): void {
    this.api.toggleDefaultFilter(+this.selected()).subscribe({ next: () => this.load() });
  }

  remove(): void {
    if (!confirm('این فیلتر حذف شود؟')) return;
    this.api.deleteFilter(+this.selected()).subscribe({ next: () => { this.selected.set(''); this.load(); } });
  }
}
