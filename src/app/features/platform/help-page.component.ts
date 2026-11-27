import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HELP_GUIDES, HelpGuide } from './help.content';

const GROUPS = ['شروع', 'معلم', 'مدیر و معاون', 'دانش‌آموز و والدین', 'ابزارها'] as const;

/** راهنمای گام‌به‌گام برای کاربران کم‌تجربه */
@Component({
  selector: 'app-help-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-3xl">
      <h1 class="text-xl font-bold">راهنمای استفاده</h1>
      <p class="mt-1 text-sm text-slate-500">کارهای رایج را قدم‌به‌قدم ببینید. در هر صفحه با دکمهٔ «؟» بالای صفحه به راهنمای همان صفحه می‌روید.</p>
      <input class="input mt-4" type="search" placeholder="جست‌وجو در راهنما (مثلاً حضور، رمز، پشتیبان)" [ngModel]="q()" (ngModelChange)="q.set($event)" name="helpQ" aria-label="جست‌وجو در راهنما" />

      @for (g of groups; track g) {
        @if (inGroup(g).length) {
          <h2 class="mb-2 mt-6 text-sm font-bold text-slate-500">{{ g }}</h2>
          <div class="space-y-2">
            @for (h of inGroup(g); track h.id) {
              <details class="card p-4" [open]="open() === h.id || !!q()">
                <summary class="cursor-pointer select-none font-medium">{{ h.title }} <span class="text-xs font-normal text-slate-500">— {{ h.summary }}</span></summary>
                <ol class="mt-3 list-decimal space-y-2 ps-5 text-sm leading-7">
                  @for (s of h.steps; track $index) { <li>{{ s }}</li> }
                </ol>
                @if (h.tips?.length) {
                  <div class="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                    @for (t of h.tips; track $index) { <div>نکته: {{ t }}</div> }
                  </div>
                }
              </details>
            }
          </div>
        }
      }
      @if (!shown().length) { <div class="card mt-6 p-10 text-center text-slate-500">موردی پیدا نشد.</div> }
    </div>
  `,
})
export class HelpPageComponent {
  groups = GROUPS;
  q = signal('');
  open = signal(inject(ActivatedRoute).snapshot.queryParamMap.get('topic') ?? '');
  shown = computed<HelpGuide[]>(() => {
    const t = this.q().trim().toLowerCase();
    return HELP_GUIDES.filter((h) => !t || (h.title + ' ' + h.summary + ' ' + h.steps.join(' ')).toLowerCase().includes(t));
  });
  inGroup(g: string): HelpGuide[] { return this.shown().filter((h) => h.group === g); }
}
