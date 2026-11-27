import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ToastService } from '../../core/toast.service';
import { StudentFormComponent } from './student-form.component';
import { Student } from './student.models';

@Component({
  selector: 'app-student-create',
  standalone: true,
  imports: [StudentFormComponent, RouterLink],
  template: `
    <div class="mx-auto max-w-3xl">
      <a routerLink="/students" class="text-sm text-brand-700 hover:underline dark:text-brand-400">← بازگشت به فهرست</a>
      <h1 class="mb-4 mt-2 text-xl font-bold">ثبت دانش‌آموز جدید</h1>
      <div class="card p-5">
        <app-student-form (saved)="onSaved($event)" />
      </div>
      <p class="mt-3 text-xs text-slate-500">اولیا، سوابق تحصیلی و اطلاعات پزشکی را بعد از ثبت، در پرونده دانش‌آموز اضافه کنید.</p>
    </div>
  `,
})
export class StudentCreateComponent {
  private router = inject(Router);
  private toast = inject(ToastService);

  onSaved(s: Student): void {
    this.toast.success('دانش‌آموز ثبت شد.');
    this.router.navigate(['/students', s.id]);
  }
}
