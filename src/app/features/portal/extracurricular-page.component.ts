import { Component, effect, inject, signal } from '@angular/core';
import { ToastService } from '../../core/toast.service';
import { ChildPickerComponent } from './child-picker.component';
import { PortalService } from './portal.service';
import { PortalStore } from './portal.store';

const TYPE_LABELS: Record<string, string> = {
  main: 'کلاس اصلی',
  remedial: 'جبرانی',
  private: 'خصوصی',
  extracurricular: 'فوق‌برنامه',
};

/** کلاس‌های فوق‌برنامه و جبرانی دانش‌آموز */
@Component({
  selector: 'app-portal-extracurricular',
  standalone: true,
  imports: [ChildPickerComponent],
  template: `
    <div class="mx-auto max-w-2xl">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">کلاس‌های فوق‌برنامه</h1>
          <p class="mt-1 text-sm text-slate-500">کلاس‌هایی که دانش‌آموز در آن‌ها ثبت‌نام شده است</p>
        </div>
        <app-child-picker />
      </div>

      @if (loading()) {
        <p class="card p-10 text-center text-slate-500">در حال بارگذاری…</p>
      } @else {
        <div class="card mb-4 p-4">
          <p class="text-sm text-slate-500">کلاس اصلی</p>
          <p class="mt-1 text-lg font-bold">{{ mainClass() || '—' }}</p>
        </div>
        <ul class="space-y-2">
          @for (c of rows(); track c.id) {
            <li class="card flex items-center justify-between p-4">
              <span class="font-medium">{{ c.name }}</span>
              <span class="badge">{{ label(c.type) }}</span>
            </li>
          } @empty {
            <li class="card p-8 text-center text-slate-500">در کلاس فوق‌برنامه‌ای ثبت‌نام نشده است.</li>
          }
        </ul>
      }
    </div>
  `,
})
export class PortalExtracurricularComponent {
  store = inject(PortalStore);
  private api = inject(PortalService);
  private toast = inject(ToastService);

  rows = signal<{ id: number; name: string; type: string }[]>([]);
  mainClass = signal<string | null>(null);
  loading = signal(true);

  constructor() {
    effect(() => {
      const id = this.store.current()?.id;
      if (id) this.load(id);
    });
    this.store.load();
  }

  label(type: string): string {
    return TYPE_LABELS[type] ?? type;
  }

  private load(id: number): void {
    this.loading.set(true);
    this.api.extracurricular(id).subscribe({
      next: (r) => {
        this.rows.set(r.classrooms);
        this.mainClass.set(r.main_classroom);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('دریافت کلاس‌ها انجام نشد.');
      },
    });
  }
}
