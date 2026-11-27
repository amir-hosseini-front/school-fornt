import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, of, switchMap, catchError } from 'rxjs';
import { IconComponent } from '../../shared/icon.component';
import { PlatformService, Row } from './platform.service';

/** جست‌وجوی سراسری در سرصفحه (میان‌بر: Ctrl+K) */
@Component({
  selector: 'app-global-search',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="relative">
      <button type="button" class="btn btn-ghost sm:hidden" (click)="openMobile()" aria-label="جست‌وجو"><app-icon name="search" [size]="18" /></button>
      <div class="hidden sm:block" [class.!block]="mobile()" [class.fixed]="mobile()" [class.inset-x-2]="mobile()" [class.top-2]="mobile()" [class.z-50]="mobile()">
        <div class="relative">
          <span class="pointer-events-none absolute inset-y-0 start-3 flex items-center text-slate-400"><app-icon name="search" [size]="16" /></span>
          <input #box class="input ps-9 sm:w-56 lg:w-72" type="search" placeholder="جست‌وجو (دانش‌آموز، معلم، کلاس) — Ctrl+K" aria-label="جست‌وجوی سراسری"
                 [ngModel]="q()" (ngModelChange)="onType($event)" name="gsearch" (keydown.escape)="close()" autocomplete="off" />
        </div>
        @if (q().trim().length >= 2) {
          <div class="absolute start-0 top-full z-50 mt-1 max-h-96 w-full min-w-72 overflow-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900" role="listbox">
            @if (loading()) { <div class="p-3 text-sm text-slate-500">در حال جست‌وجو…</div> }
            @for (g of groups(); track g['key']) {
              <div class="px-2 pt-2 text-xs font-medium text-slate-500">{{ g['label'] }}</div>
              @for (i of g['items']; track $index) {
                <button type="button" class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm hover:bg-slate-100 dark:hover:bg-slate-800" (click)="go(i['link'])">
                  <span>{{ i['title'] }}</span><span class="text-xs text-slate-500">{{ i['sub'] }}</span>
                </button>
              }
            }
            @if (!loading() && !groups().length) { <div class="p-3 text-sm text-slate-500">موردی پیدا نشد.</div> }
          </div>
        }
      </div>
    </div>
  `,
})
export class GlobalSearchComponent {
  private api = inject(PlatformService);
  private router = inject(Router);
  private el = inject(ElementRef<HTMLElement>);
  private input$ = new Subject<string>();

  q = signal('');
  groups = signal<Row[]>([]);
  loading = signal(false);
  mobile = signal(false);

  constructor() {
    this.input$
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((t) => {
          if (t.trim().length < 2) { this.groups.set([]); this.loading.set(false); return of(null); }
          this.loading.set(true);
          return this.api.search(t).pipe(catchError(() => of(null)));
        }),
      )
      .subscribe((r) => { this.loading.set(false); if (r) this.groups.set(r['groups']); });
  }

  onType(v: string): void { this.q.set(v); this.input$.next(v); }
  openMobile(): void { this.mobile.set(true); setTimeout(() => this.el.nativeElement.querySelector('input')?.focus()); }
  close(): void { this.q.set(''); this.groups.set([]); this.mobile.set(false); }
  go(link: string): void { this.router.navigateByUrl(link); this.close(); }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.openMobile();
      (this.el.nativeElement.querySelector('input') as HTMLInputElement | null)?.focus();
    }
  }

  @HostListener('document:click', ['$event'])
  onDoc(e: MouseEvent): void {
    if (!this.el.nativeElement.contains(e.target as Node)) this.close();
  }
}
