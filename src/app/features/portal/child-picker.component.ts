import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PortalStore } from './portal.store';

/** انتخاب دانش‌آموز (وقتی ولی چند فرزند دارد) */
@Component({
  selector: 'app-child-picker',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (store.students().length > 1) {
      <label class="flex items-center gap-2 text-sm">
        <span class="text-slate-500">فرزند:</span>
        <select class="input max-w-56" [ngModel]="store.current()?.id ?? null" (ngModelChange)="store.select($event)">
          @for (s of store.students(); track s.id) {
            <option [ngValue]="s.id">{{ s.full_name }} — {{ s.classroom || s.grade || '' }}</option>
          }
        </select>
      </label>
    } @else if (store.current(); as s) {
      <span class="text-sm text-slate-500">{{ s.full_name }} — {{ s.classroom || s.grade || '' }}</span>
    }
  `,
})
export class ChildPickerComponent {
  store = inject(PortalStore);
}
