import { Component, OnInit, inject, input, signal } from '@angular/core';
import { AuditEntry, EVENT_LABELS, FIELD_LABELS, GENDER_LABELS, STATUS_LABELS, Student } from '../student.models';
import { StudentService } from '../student.service';

@Component({
  selector: 'app-history-tab',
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
        <p class="p-6 text-center text-sm text-slate-500">
          @if (loading()) { در حال بارگذاری… } @else { تغییری ثبت نشده است. }
        </p>
      }
    </div>
  `,
})
export class HistoryTabComponent implements OnInit {
  private svc = inject(StudentService);

  student = input.required<Student>();
  logs = signal<AuditEntry[]>([]);
  loading = signal(true);
  eventLabels = EVENT_LABELS;

  private fmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' });

  ngOnInit(): void {
    this.svc.history(this.student().id).subscribe({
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
    if (!diff) return [];

    if (log.event === 'updated') {
      return Object.keys(diff.new).map(
        (k) => `${FIELD_LABELS[k] ?? k}: ${this.show(k, diff.old[k])} ← ${this.show(k, diff.new[k])}`,
      );
    }

    if (log.event === 'guardian_attached') return [`${diff.new['guardian']}`];
    if (log.event === 'guardian_detached') return [`${diff.new['guardian']}`];
    return [];
  }

  private show(key: string, v: any): string {
    if (v === null || v === undefined || v === '') return '—';
    if (key === 'status') return STATUS_LABELS[v] ?? v;
    if (key === 'gender') return GENDER_LABELS[v] ?? v;
    if (key === 'current_grade_id' || key === 'current_classroom_id') return `#${v}`;
    return String(v);
  }
}
