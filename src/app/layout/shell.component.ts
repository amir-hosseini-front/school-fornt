import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ROLE_LABELS } from '../core/models';
import { NAV } from '../core/nav';
import { ThemeService } from '../core/theme.service';
import { IconComponent } from '../shared/icon.component';
import { GlobalSearchComponent } from '../features/platform/global-search.component';
import { NotificationBellComponent } from '../features/platform/notification-bell.component';
import { OfflineBannerComponent } from '../features/platform/offline-banner.component';
import { HELP_GUIDES } from '../features/platform/help.content';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, GlobalSearchComponent, NotificationBellComponent, OfflineBannerComponent],
  template: `
    <div class="min-h-screen lg:flex">
      @if (open()) {
        <div class="fixed inset-0 z-30 bg-slate-950/50 lg:hidden" (click)="open.set(false)"></div>
      }

      <aside
        class="fixed inset-y-0 start-0 z-40 flex w-64 print:hidden flex-col border-e border-slate-200 bg-white transition-[transform,visibility] duration-200 shrink-0 max-w-[85vw] dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0"
        [class.translate-x-full]="!open()"
        [class.max-lg:invisible]="!open()"
        aria-label="منوی اصلی"
      >
        <div class="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 px-4 dark:border-slate-800">
          <span class="flex size-9 items-center justify-center rounded-lg bg-brand-700 text-white dark:bg-brand-500 dark:text-slate-950">
            <app-icon name="school" [size]="20" />
          </span>
          <div class="min-w-0">
            <div class="truncate text-sm font-bold">{{ schoolName() }}</div>
            <div class="truncate text-xs text-slate-500">{{ roleLabel() }}</div>
          </div>
        </div>

        <nav class="flex-1 overflow-y-auto p-3">
          @for (group of groups(); track $index) {
            <div class="mb-4">
              @if (group.title) {
                <div class="mb-1 px-3 text-xs font-medium text-slate-500">{{ group.title }}</div>
              }
              @for (item of group.items; track item.path) {
                <a
                  [routerLink]="item.path"
                  routerLinkActive="bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-300"
                  [routerLinkActiveOptions]="{ exact: item.exact ?? item.path === '/' }"
                  class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <app-icon [name]="item.icon" [size]="18" />
                  {{ item.label }}
                </a>
              }
            </div>
          }
        </nav>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col">
        <header class="sticky top-0 z-20 flex min-h-[4rem] print:hidden items-center gap-2 pt-[env(safe-area-inset-top)] border-b border-slate-200 bg-white/85 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/85">
          <button type="button" class="btn-icon btn-ghost lg:hidden" (click)="open.set(true)" aria-label="باز کردن منو">
            <app-icon name="menu" />
          </button>
          <div class="flex-1"></div>

          <app-global-search />
          <a routerLink="/platform/help" [queryParams]="{ topic: helpTopic() }" class="btn btn-ghost" aria-label="راهنمای همین صفحه" title="راهنمای همین صفحه">؟</a>
          <app-notification-bell />

          <button type="button" class="btn btn-ghost" (click)="theme.cycle()" [attr.title]="'تم: ' + themeLabel()" [attr.aria-label]="'تغییر تم، حالت فعلی: ' + themeLabel()">
            <app-icon [name]="themeIcon()" [size]="18" />
            <span class="hidden sm:inline">{{ themeLabel() }}</span>
          </button>

          <span class="hidden px-2 text-sm text-slate-600 dark:text-slate-400 sm:inline">{{ auth.user()?.name }}</span>
          <button type="button" class="btn btn-ghost" (click)="auth.logout()" aria-label="خروج از حساب">
            <app-icon name="logout" [size]="18" />
            <span class="hidden sm:inline">خروج</span>
          </button>
        </header>

        <main class="flex-1 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
          <app-offline-banner />
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class ShellComponent {
  auth = inject(AuthService);
  theme = inject(ThemeService);
  private router = inject(Router);

  /** راهنمای مناسب مسیر فعلی (طولانی‌ترین پیشوند منطبق) */
  helpTopic(): string {
    const url = this.router.url.split('?')[0];
    let best = '';
    let id = 'start';
    for (const g of HELP_GUIDES) {
      for (const r of g.routes) {
        if (r !== '/' && url.startsWith(r) && r.length > best.length) { best = r; id = g.id; }
      }
    }
    return id;
  }

  open = signal(false);

  groups = computed(() =>
    NAV.map((g) => ({ ...g, items: g.items.filter((i) => this.auth.can(i.permission)) })).filter((g) => g.items.length),
  );

  schoolName = computed(() => this.auth.user()?.school?.name ?? 'مدیریت سامانه');
  roleLabel = computed(() => {
    const role = this.auth.user()?.roles?.[0];
    return role ? (ROLE_LABELS[role] ?? role) : '';
  });

  themeIcon = computed(() => ({ light: 'sun', dark: 'moon', system: 'monitor' } as Record<string, string>)[this.theme.mode()]);
  themeLabel = computed(() => ({ light: 'روشن', dark: 'تیره', system: 'خودکار' } as Record<string, string>)[this.theme.mode()]);

  constructor() {
    // بعد از رفتن به صفحه جدید، منوی موبایل بسته شود
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.open.set(false));
  }
}
