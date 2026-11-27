import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PlatformService, Row } from './platform.service';

/** زنگولهٔ اعلان‌ها با شمارندهٔ خوانده‌نشده (هر ۶۰ ثانیه در صورت باز بودن صفحه) */
@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="relative">
      <button type="button" class="btn btn-ghost relative" (click)="toggle()" aria-label="اعلان‌ها" [attr.aria-expanded]="open()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
        @if (unread() > 0) { <span class="absolute -end-0.5 -top-0.5 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] leading-4 text-white">{{ unread() > 99 ? '99+' : unread() }}</span> }
      </button>
      @if (open()) {
        <div class="absolute end-0 top-full z-50 mt-1 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div class="flex items-center justify-between border-b border-slate-100 px-3 py-2 dark:border-slate-800">
            <span class="text-sm font-bold">اعلان‌ها</span>
            @if (unread() > 0) { <button type="button" class="text-xs text-sky-600" (click)="readAll()">همه را خوانده کن</button> }
          </div>
          <div class="max-h-80 overflow-auto">
            @for (n of items(); track n['id']) {
              <button type="button" class="block w-full border-b border-slate-100 px-3 py-2 text-start hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60" (click)="openItem(n)">
                <div class="text-sm" [class.font-bold]="!n['read_at']">{{ n['title'] }}</div>
                @if (n['body']) { <div class="line-clamp-2 text-xs text-slate-500">{{ n['body'] }}</div> }
              </button>
            } @empty { <div class="p-4 text-center text-sm text-slate-500">اعلانی ندارید.</div> }
          </div>
          <a routerLink="/platform/notifications" class="block px-3 py-2 text-center text-sm text-sky-600" (click)="open.set(false)">همهٔ اعلان‌ها و تنظیمات</a>
        </div>
      }
    </div>
  `,
})
export class NotificationBellComponent {
  private api = inject(PlatformService);
  private router = inject(Router);
  private el = inject(ElementRef<HTMLElement>);

  open = signal(false);
  unread = signal(0);
  items = signal<Row[]>([]);

  constructor() {
    this.poll();
    setInterval(() => { if (document.visibilityState === 'visible') this.poll(); }, 60000);
  }

  private poll(): void { this.api.unread().subscribe({ next: (r) => this.unread.set(r['unread']), error: () => undefined }); }

  toggle(): void {
    this.open.update((v) => !v);
    if (this.open()) this.api.notifications({ per_page: 8 }).subscribe({ next: (r) => { this.items.set(r['data']); this.unread.set(r['unread']); } });
  }

  openItem(n: Row): void {
    if (!n['read_at']) this.api.markRead(n['id']).subscribe({ next: () => this.poll() });
    this.open.set(false);
    if (n['link']) this.router.navigateByUrl(n['link']);
  }

  readAll(): void { this.api.markAllRead().subscribe({ next: () => { this.unread.set(0); this.items.update((l) => l.map((i) => ({ ...i, read_at: i['read_at'] ?? 'now' }))); } }); }

  @HostListener('document:click', ['$event'])
  onDoc(e: MouseEvent): void { if (!this.el.nativeElement.contains(e.target as Node)) this.open.set(false); }
}
