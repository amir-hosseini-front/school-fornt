import { Component, computed, input } from '@angular/core';
import { faDigits } from '../../shared/jalali';
import { DAY_NAMES, DayItem, DayView, EVENT_LABELS, Period, jalaliLabel, timeFa } from './timetable.models';

const CARD: Record<string, string> = {
  normal: 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900',
  cancelled: 'border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200',
  changed: 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
  extra: 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200',
};
const STATUS_TEXT: Record<string, string> = { cancelled: 'لغو شد', changed: 'تغییر کرد', extra: 'کلاس اضافه' };

/** جدول هفتگی: ستون = روز، ردیف = زنگ */
@Component({
  selector: 'app-week-grid',
  standalone: true,
  template: `
    <div class="print-area overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
      <table class="w-full min-w-[46rem] border-collapse text-sm">
        <caption class="sr-only">برنامه هفتگی</caption>
        <thead class="bg-slate-50 dark:bg-slate-900/60">
          <tr>
            <th scope="col" class="w-28 border-b border-slate-200 px-2 py-2 text-start font-medium dark:border-slate-800">زنگ</th>
            @for (d of visibleDays(); track d.date) {
              <th scope="col" class="border-b border-s border-slate-200 px-2 py-2 text-start font-medium dark:border-slate-800">
                {{ dayNames[d.weekday] }}
                <span class="block text-xs font-normal text-slate-500">{{ label(d.date) }}</span>
                @if (d.holiday) { <span class="badge mt-1 bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">{{ d.holiday.title }}</span> }
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (p of periods(); track p.id) {
            @if (p.kind === 'break') {
              <tr class="bg-slate-50/70 text-xs text-slate-500 dark:bg-slate-900/30">
                <th scope="row" class="border-b border-slate-100 px-2 py-1 text-start font-normal dark:border-slate-800">{{ p.name }}<span class="block">{{ time(p.start_time) }}–{{ time(p.end_time) }}</span></th>
                <td [attr.colspan]="visibleDays().length" class="border-b border-slate-100 px-2 py-1 text-center dark:border-slate-800">استراحت</td>
              </tr>
            } @else {
              <tr>
                <th scope="row" class="border-b border-slate-100 px-2 py-2 text-start align-top font-medium dark:border-slate-800">{{ p.name }}<span class="block text-xs font-normal text-slate-500">{{ time(p.start_time) }}–{{ time(p.end_time) }}</span></th>
                @for (d of visibleDays(); track d.date) {
                  <td class="border-b border-s border-slate-100 p-1 align-top dark:border-slate-800">
                    @for (it of cell(d.date, p.id); track $index) {
                      <div class="mb-1 rounded-lg border px-2 py-1.5 text-xs" [class]="cardClass(it)">
                        <span class="block font-bold" [class.line-through]="it.status === 'cancelled' || it.role === 'replaced'">{{ it.subject?.name || '—' }}</span>
                        @if (mode() !== 'class' && it.classroom?.name) { <span class="block">{{ it.classroom?.name }}</span> }
                        @if (mode() !== 'staff' && it.staff?.name) { <span class="block">{{ it.staff?.name }}</span> }
                        @if (it.room) { <span class="block">مکان: {{ it.room }}</span> }
                        @if (it.start && (it.start !== p.start_time || it.end !== p.end_time)) { <span class="block">ساعت {{ time(it.start) }}–{{ time(it.end) }}</span> }
                        @if (statusText(it); as st) { <span class="mt-0.5 block font-bold">{{ st }}@if (it.change?.reason) { — {{ it.change?.reason }} }</span> }
                        @if (it.original && it.status === 'changed') {
                          <span class="block opacity-80">قبلی: {{ it.original.subject.name }}@if (it.original.staff.name) { — {{ it.original.staff.name }} }</span>
                        }
                        @if (it.online_link && it.status !== 'cancelled') { <a [href]="it.online_link" target="_blank" rel="noopener noreferrer" class="mt-0.5 block underline">ورود به کلاس آنلاین</a> }
                      </div>
                    }
                  </td>
                }
              </tr>
            }
          }
          @if (hasEvents()) {
            <tr class="bg-slate-50/70 dark:bg-slate-900/30">
              <th scope="row" class="px-2 py-2 text-start align-top font-medium">رویدادها</th>
              @for (d of visibleDays(); track d.date) {
                <td class="border-s border-slate-100 p-1 align-top text-xs dark:border-slate-800">
                  @for (e of events(d); track $index) {
                    <div class="mb-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-sky-900 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
                      <span class="block font-bold">{{ eventLabels[e.event_type || 'other'] }}: {{ e.title }}</span>
                      @if (e.start) { <span class="block">{{ time(e.start) }}@if (e.end) { تا {{ time(e.end) }} }</span> }
                      @if (e.classroom?.name) { <span class="block">{{ e.classroom?.name }}</span> }
                      @if (e.room) { <span class="block">مکان: {{ e.room }}</span> }
                      @if (e.online_link) { <a [href]="e.online_link" target="_blank" rel="noopener noreferrer" class="block underline">لینک ورود</a> }
                    </div>
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class WeekGridComponent {
  days = input.required<DayView[]>();
  periods = input.required<Period[]>();
  mode = input<'class' | 'staff' | 'student' | 'school'>('class');

  dayNames = DAY_NAMES;
  eventLabels = EVENT_LABELS;

  visibleDays = computed(() => this.days().filter((d) => d.weekday !== 6 || d.items.length > 0 || d.holiday));

  private map = computed(() => {
    const m = new Map<string, DayItem[]>();
    for (const d of this.days()) {
      for (const it of d.items) {
        if (it.kind !== 'lesson') continue;
        const key = d.date + '|' + it.period_id;
        m.set(key, [...(m.get(key) ?? []), it]);
      }
    }
    return m;
  });

  hasEvents = computed(() => this.visibleDays().some((d) => this.events(d).length));

  label = (iso: string) => jalaliLabel(iso);
  time = (t: string | null) => timeFa(t);

  cell(date: string, periodId: number): DayItem[] {
    return this.map().get(date + '|' + periodId) ?? [];
  }

  events(d: DayView): DayItem[] {
    return d.items.filter((i) => i.kind === 'event');
  }

  cardClass(it: DayItem): string {
    if (it.role === 'replaced') return CARD['cancelled'];
    return CARD[it.status] ?? CARD['normal'];
  }

  statusText(it: DayItem): string {
    if (it.role === 'replaced') return 'جانشین دارد';
    if (it.role === 'substitute') return 'شما جانشین هستید';
    return STATUS_TEXT[it.status] ?? '';
  }
}

/** فهرست یک روز (برای نمای روزانه و جزئیات تقویم) */
@Component({
  selector: 'app-day-list',
  standalone: true,
  template: `
    @if (day(); as d) {
      @if (d.holiday) {
        <p class="mb-3 rounded-lg bg-slate-100 px-4 py-3 text-sm font-medium dark:bg-slate-800" role="status">تعطیل: {{ d.holiday.title }}</p>
      }
      <ul class="space-y-2">
        @for (it of d.items; track $index) {
          <li class="rounded-lg border px-3 py-2 text-sm" [class]="cardClass(it)">
            @if (it.kind === 'lesson') {
              <span class="block font-bold" [class.line-through]="it.status === 'cancelled' || it.role === 'replaced'">
                {{ it.period_name }}: {{ it.subject?.name || '—' }}
              </span>
              <span class="block text-xs">
                {{ time(it.start) }}–{{ time(it.end) }}
                @if (it.classroom?.name) { · {{ it.classroom?.name }} }
                @if (it.staff?.name) { · {{ it.staff?.name }} }
                @if (it.room) { · مکان: {{ it.room }} }
              </span>
              @if (statusText(it); as st) { <span class="block text-xs font-bold">{{ st }}@if (it.change?.reason) { — {{ it.change?.reason }} }</span> }
            } @else {
              <span class="block font-bold">{{ eventLabels[it.event_type || 'other'] }}: {{ it.title }}</span>
              <span class="block text-xs">
                @if (it.start) { {{ time(it.start) }}@if (it.end) { تا {{ time(it.end) }} } }
                @if (it.classroom?.name) { · {{ it.classroom?.name }} }
                @if (it.room) { · مکان: {{ it.room }} }
              </span>
              @if (it.notes) { <span class="block text-xs">{{ it.notes }}</span> }
            }
            @if (it.online_link && it.status !== 'cancelled') { <a [href]="it.online_link" target="_blank" rel="noopener noreferrer" class="mt-1 block text-xs underline">ورود به کلاس آنلاین</a> }
          </li>
        } @empty {
          <li class="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-sm text-slate-500 dark:border-slate-700">برای این روز برنامه‌ای ثبت نشده است.</li>
        }
      </ul>
    }
  `,
})
export class DayListComponent {
  day = input<DayView | null>(null);
  eventLabels = EVENT_LABELS;
  time = (t: string | null) => timeFa(t);

  cardClass(it: DayItem): string {
    if (it.kind === 'event') return 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200';
    if (it.role === 'replaced') return CARD['cancelled'];
    return CARD[it.status] ?? CARD['normal'];
  }

  statusText(it: DayItem): string {
    if (it.role === 'replaced') return 'جانشین دارد';
    if (it.role === 'substitute') return 'شما جانشین هستید';
    return STATUS_TEXT[it.status] ?? '';
  }
}

export { faDigits };
