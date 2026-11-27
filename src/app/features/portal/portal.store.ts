import { Injectable, computed, inject, signal } from '@angular/core';
import { PortalStudent } from './portal.models';
import { PortalService } from './portal.service';

/**
 * وضعیت مشترک پنل: فهرست دانش‌آموزان قابل دسترس و دانش‌آموز انتخاب‌شده.
 * انتخاب بین فرزندان در والدین (و صفحه‌های پنل) در localStorage نگه داشته می‌شود.
 */
@Injectable({ providedIn: 'root' })
export class PortalStore {
  private api = inject(PortalService);
  private readonly KEY = 'portal.student';

  students = signal<PortalStudent[]>([]);
  selectedId = signal<number | null>(null);
  loading = signal(false);
  loaded = signal(false);

  current = computed(() => {
    const list = this.students();
    return list.find((s) => s.id === this.selectedId()) ?? list[0] ?? null;
  });

  constructor() {
    const saved = Number(localStorage.getItem(this.KEY));
    if (saved) this.selectedId.set(saved);
  }

  load(force = false): void {
    if ((this.loaded() && !force) || this.loading()) return;
    this.loading.set(true);
    this.api.students().subscribe({
      next: (r) => {
        this.students.set(r.data);
        this.loaded.set(true);
        this.loading.set(false);
        const saved = this.selectedId();
        if (!saved || !r.data.some((s) => s.id === saved)) {
          this.select(r.data[0]?.id ?? null);
        }
      },
      error: () => this.loading.set(false),
    });
  }

  select(id: number | null): void {
    this.selectedId.set(id);
    if (id) localStorage.setItem(this.KEY, String(id));
  }
}
