import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { Row, errMsg, fmtDateTime } from './security.models';
import { SecurityService } from './security.service';

/** رضایت‌نامه‌ها و حریم خصوصی من */
@Component({
  selector: 'app-privacy-page',
  standalone: true,
  template: `
    <div class="mx-auto max-w-3xl space-y-4">
      <h1 class="text-xl font-bold">حریم خصوصی و رضایت‌نامه‌ها</h1>
      @if (need()) { <div class="card border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">برای ادامهٔ کار، متن‌های الزامی را بخوانید و بپذیرید.</div> }
      @for (c of rows(); track c['id']) {
        <div class="card p-5">
          <div class="mb-2 flex flex-wrap items-center gap-2">
            <h2 class="font-bold">{{ c['title'] }}</h2>
            @if (c['is_required']) { <span class="badge badge-warn">الزامی</span> }
            @if (c['accepted']) { <span class="badge badge-ok">پذیرفته‌شده — {{ dt(c['accepted_at']) }}</span> }
          </div>
          <div class="max-h-64 overflow-auto whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm leading-7 dark:bg-slate-900/50">{{ c['body'] }}</div>
          @if (!c['accepted']) { <button type="button" class="btn btn-primary mt-3" (click)="accept(c)">می‌پذیرم</button> }
        </div>
      } @empty { <div class="card p-10 text-center text-slate-500">متنی برای پذیرش تعریف نشده است.</div> }
    </div>
  `,
})
export class PrivacyPageComponent {
  private api = inject(SecurityService);
  private toast = inject(ToastService);
  private router = inject(Router);
  need = signal(inject(ActivatedRoute).snapshot.queryParamMap.get('need') === 'consent');
  rows = signal<Row[]>([]);
  dt = fmtDateTime;

  constructor() { this.load(); }

  load(): void { this.api.privacy().subscribe({ next: (r) => this.rows.set(r['data']) }); }

  accept(c: Row): void {
    this.api.acceptConsent(c['id']).subscribe({
      next: () => {
        this.toast.success('ثبت شد.');
        this.api.privacy().subscribe({ next: (r) => {
          this.rows.set(r['data']);
          if (this.need() && !r['data'].some((x: Row) => x['is_required'] && !x['accepted'])) this.router.navigateByUrl('/');
        } });
      },
      error: (e) => this.toast.error(errMsg(e)),
    });
  }
}
