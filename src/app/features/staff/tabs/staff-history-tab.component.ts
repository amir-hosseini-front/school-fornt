import { Component, OnInit, inject, input, signal } from '@angular/core';
import { AuditEntry, GENDER_LABELS } from '../../students/student.models';
import { EMPLOYMENT_LABELS, STAFF_EVENT_LABELS, STAFF_FIELD_LABELS, STATUS_LABELS, Staff, TYPE_LABELS } from '../staff.models';
import { StaffService } from '../staff.service';

@Component({
  selector: 'app-staff-history-tab',
  standalone: true,
  template: `
    <div class="card divide-y divide-slate-100 dark:divide-slate-800">
      @for (log of logs(); track log.id) {
        <article class="p-4">
          <div class="flex flex-wrap items-center justify-between gap-2 text-sm">
            <strong>{{ eventLabels[log.event] ?? log.event }}</strong>
            <span class="text-xs text-slate-500">{{ when(log.created_at) }} · {{ log.user?.name ?? 'سیستم' }}</span>
          </div>
          @if (lines(log).length) {
            <ul class="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-400">
              @for (l of lines(log); track $index) { <li>{{ l }}</li> }
            </ul>
          }
        </article>
      } @empty {
        <p class="p-6 text-center text-sm text-slate-500">@if (loading()) { در حال بارگذاری… } @else { تغییری ثبت نشده است. }</p>
      }
    </div>
  `,
})
export class StaffHistoryTabComponent implements OnInit {
  private svc = inject(StaffService);

  staff = input.required<Staff>();
  logs = signal<AuditEntry[]>([]);
  loading = signal(true);
  eventLabels = STAFF_EVENT_LABELS;

  private fmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' });

  ngOnInit(): void {
    this.svc.history(this.staff().id).subscribe({
      next: (r) => {
        this.logs.set(r.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  when(iso: string): string {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '' : this.fmt.format(d);
  }

  lines(log: AuditEntry): string[] {
    const diff = log.diff;
    if (!diff || log.event !== 'updated') return [];
    return Object.keys(diff.new).map((k) => `${STAFF_FIELD_LABELS[k] ?? k}: ${this.show(k, diff.old[k])} ← ${this.show(k, diff.new[k])}`);
  }

  private show(key: string, v: any): string {
    if (v === null || v === undefined || v === '') return '—';
    if (key === 'status') return STATUS_LABELS[v] ?? v;
    if (key === 'gender') return GENDER_LABELS[v] ?? v;
    if (key === 'staff_type') return TYPE_LABELS[v] ?? v;
    if (key === 'employment_type') return EMPLOYMENT_LABELS[v] ?? v;
    return String(v);
  }
}
