import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { faDigits } from '../../shared/jalali';
import { MyContext, PendingSession, Roster } from './classbook.models';
import { ClassbookService } from './classbook.service';

const QUEUE_KEY = 'cb.queue';

/**
 * ثبت آفلاین جلسه‌ها:
 *  - جلسه‌ای که بدون اینترنت ثبت شود در صف (localStorage) می‌ماند و با برگشت اینترنت ارسال می‌شود.
 *  - هر جلسه یک client_uuid دارد؛ اگر ارسال دو بار تکرار شود، سرور رکورد تکراری نمی‌سازد.
 *  - فهرست دانش‌آموزان کلاس و تخصیص‌های معلم برای استفاده آفلاین در دستگاه نگه‌داری می‌شود
 *    (هنگام خروج از حساب پاک می‌شود).
 */
@Injectable({ providedIn: 'root' })
export class OfflineService {
  private api = inject(ClassbookService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  readonly online = signal(navigator.onLine);
  readonly syncing = signal(false);
  readonly pending = signal<PendingSession[]>(this.readQueue());

  constructor() {
    window.addEventListener('online', () => {
      this.online.set(true);
      this.sync();
    });
    window.addEventListener('offline', () => this.online.set(false));

    setTimeout(() => this.sync(), 3000);
    setInterval(() => {
      if (this.mine().some((p) => !p.error)) this.sync();
    }, 60_000);
  }

  /** موارد در صفِ کاربر جاری */
  mine(): PendingSession[] {
    const id = this.auth.user()?.id;
    return this.pending().filter((p) => p.userId === id);
  }

  enqueue(payload: any, label: string): void {
    const userId = this.auth.user()?.id;
    if (!userId) return;
    this.save([...this.pending(), { id: payload.client_uuid, userId, label, createdAt: Date.now(), payload }]);
  }

  remove(id: string): void {
    this.save(this.pending().filter((p) => p.id !== id));
  }

  retry(id: string): void {
    this.save(this.pending().map((p) => (p.id === id ? { ...p, error: undefined } : p)));
    this.sync();
  }

  async sync(): Promise<void> {
    if (this.syncing() || !navigator.onLine || !this.auth.isLoggedIn() || !this.auth.user()) return;

    const items = this.mine().filter((p) => !p.error);
    if (!items.length) return;

    this.syncing.set(true);
    let sent = 0;

    for (const item of items) {
      try {
        await new Promise<void>((resolve, reject) =>
          this.api.createSession(item.payload).subscribe({ next: () => resolve(), error: reject }),
        );
        this.remove(item.id);
        sent++;
      } catch (e) {
        const err = e as HttpErrorResponse;
        if (err.status === 0 || err.status >= 500) break; // اینترنت یا سرور مشکل دارد؛ بعداً دوباره
        const message = err.error?.errors ? Object.values<string[]>(err.error.errors)[0]?.[0] : err.error?.message;
        this.save(this.pending().map((p) => (p.id === item.id ? { ...p, error: message ?? 'ارسال این جلسه پذیرفته نشد.' } : p)));
      }
    }

    this.syncing.set(false);
    if (sent) this.toast.success(`${faDigits(sent)} جلسه ثبت‌شده در حالت آفلاین همگام شد.`);
  }

  // ---------- کش آفلاین ----------
  cacheMe(ctx: MyContext): void {
    this.setItem(this.meKey(), ctx);
  }

  getMe(): MyContext | null {
    return this.getItem<MyContext>(this.meKey());
  }

  cacheRoster(classroomId: number, rows: Roster[]): void {
    this.setItem(`cb.roster.${classroomId}`, rows);
  }

  getRoster(classroomId: number): Roster[] | null {
    return this.getItem<Roster[]>(`cb.roster.${classroomId}`);
  }

  // ---------- ابزارها ----------
  private meKey(): string {
    return `cb.me.${this.auth.user()?.id ?? 0}`;
  }

  private save(list: PendingSession[]): void {
    this.pending.set(list);
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(list));
    } catch {
      this.toast.error('حافظه دستگاه پر است؛ جلسه‌های آفلاین ذخیره نشد.');
    }
  }

  private readQueue(): PendingSession[] {
    try {
      return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]');
    } catch {
      return [];
    }
  }

  private setItem(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* حافظه پر است؛ کش اختیاری است */
    }
  }

  private getItem<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
}
