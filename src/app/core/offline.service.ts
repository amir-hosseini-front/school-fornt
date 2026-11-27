import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

export interface QueuedRequest {
  id: string;
  userId: number | null;
  method: string;
  url: string;
  body: unknown;
  label: string;
  createdAt: number;
  status: 'pending' | 'failed';
  error?: string;
}

const DB = 'school-offline';
const STORE = 'queue';

/** صف درخواست‌های «ثبت آفلاین»: در IndexedDB نگه‌داری می‌شود و با اتصال دوباره به‌ترتیب ارسال می‌شود. */
@Injectable({ providedIn: 'root' })
export class OfflineService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private memory: QueuedRequest[] = [];
  private db: Promise<IDBDatabase | null>;
  private flushing = false;

  readonly online = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
  readonly items = signal<QueuedRequest[]>([]);
  readonly syncing = signal(false);
  /** فقط صف کاربر فعلی */
  readonly mine = computed(() => this.items().filter((i) => i.userId === (this.auth.user()?.id ?? null)));
  readonly pending = computed(() => this.mine().filter((i) => i.status === 'pending').length);
  readonly failed = computed(() => this.mine().filter((i) => i.status === 'failed').length);

  constructor() {
    this.db = this.open();
    this.reload().then(() => this.flush());
    window.addEventListener('online', () => { this.online.set(true); this.flush(); });
    window.addEventListener('offline', () => this.online.set(false));
    setInterval(() => { if (this.pending() > 0) this.flush(); }, 60000);
  }

  // ---------- ذخیره‌سازی ----------
  private open(): Promise<IDBDatabase | null> {
    return new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => resolve(null);
    });
  }

  private async tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
    const db = await this.db;
    if (!db) return undefined;
    return new Promise((resolve) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(undefined);
    });
  }

  private async put(item: QueuedRequest): Promise<void> {
    if (!(await this.db)) this.memory = [...this.memory.filter((m) => m.id !== item.id), item];
    else await this.tx('readwrite', (s) => s.put(item));
  }

  async reload(): Promise<void> {
    const rows = ((await this.db) ? await this.tx<QueuedRequest[]>('readonly', (s) => s.getAll()) : this.memory) ?? [];
    this.items.set([...rows].sort((a, b) => a.createdAt - b.createdAt));
  }

  // ---------- صف ----------
  async enqueue(method: string, url: string, body: unknown, label: string): Promise<void> {
    await this.put({ id: crypto.randomUUID(), userId: this.auth.user()?.id ?? null, method, url, body, label, createdAt: Date.now(), status: 'pending' });
    await this.reload();
  }

  async discard(id: string): Promise<void> {
    if (!(await this.db)) this.memory = this.memory.filter((m) => m.id !== id);
    else await this.tx('readwrite', (s) => s.delete(id));
    await this.reload();
  }

  async retry(id: string): Promise<void> {
    const it = this.items().find((i) => i.id === id);
    if (it) await this.put({ ...it, status: 'pending', error: undefined });
    await this.reload();
    this.flush();
  }

  /** ارسال به‌ترتیبِ مورد‌های در انتظار کاربر فعلی؛ با خطای شبکه/ورود/سرور متوقف می‌شود، با خطای اعتبارسنجی همان مورد «ناموفق» می‌شود. */
  async flush(): Promise<void> {
    if (this.flushing || !navigator.onLine || !this.auth.token || !this.auth.user()) return;
    const uid = this.auth.user()!.id;
    const queue = this.items().filter((i) => i.userId === uid && i.status === 'pending');
    if (!queue.length) return;

    this.flushing = true;
    this.syncing.set(true);
    let sent = 0;
    try {
      for (const it of queue) {
        try {
          await new Promise<void>((resolve, reject) =>
            this.http.request(it.method, it.url, { body: it.body, headers: { 'X-Idempotency-Key': it.id, 'X-Offline-Replay': '1' } }).subscribe({ next: () => resolve(), error: reject }),
          );
          await this.discard(it.id);
          sent++;
        } catch (e) {
          const err = e as HttpErrorResponse;
          const retryable = err.status === 0 || err.status === 401 || err.status === 409 || err.status === 423 || err.status === 429 || err.status >= 500;
          if (retryable) break;
          await this.put({ ...it, status: 'failed', error: err.error?.message ?? 'رد شد (کد ' + err.status + ')' });
          await this.reload();
        }
      }
    } finally {
      this.flushing = false;
      this.syncing.set(false);
    }
    if (sent) this.toast.success(sent + ' مورد ذخیره‌شدهٔ آفلاین ارسال شد.');
    if (this.failed()) this.toast.error('بعضی موردهای آفلاین پذیرفته نشدند؛ در «همگام‌سازی» بررسی کنید.');
  }
}
