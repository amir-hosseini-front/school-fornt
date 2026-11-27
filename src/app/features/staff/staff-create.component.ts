import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { StaffFormComponent } from './staff-form.component';
import { Staff } from './staff.models';

@Component({
  selector: 'app-staff-create',
  standalone: true,
  imports: [StaffFormComponent, RouterLink],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/staff" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← بازگشت به فهرست</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">ثبت کارمند جدید</h1>
      <div class="card p-5"><app-staff-form (saved)="onSaved($event)" /></div>
      <p class="mt-3 text-xs text-slate-500">مدارک تحصیلی، تخصیص کلاس و درس و حساب کاربری را بعد از ثبت، در پرونده کارمند اضافه کنید.</p>
    </div>
  `,
})
export class StaffCreateComponent {
  private router = inject(Router);
  private toast = inject(ToastService);

  onSaved(s: Staff): void {
    this.toast.success('کارمند ثبت شد.');
    this.router.navigate(['/staff', s.id]);
  }
}
