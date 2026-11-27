import { Component, effect, inject, input, signal } from '@angular/core';
import * as QRCode from 'qrcode';
import { AuthService } from '../../../core/auth.service';
import { IconComponent } from '../../../shared/icon.component';
import { StudentAvatarComponent } from '../student-avatar.component';
import { Student } from '../student.models';

@Component({
  selector: 'app-card-tab',
  standalone: true,
  imports: [IconComponent, StudentAvatarComponent],
  template: `
    <div class="flex flex-col items-center gap-5">
      <!-- کارت با ابعاد استاندارد کارت اعتباری (۸۶×۵۴ میلی‌متر) -->
      <div class="print-area">
        <div
          class="flex h-[54mm] w-[86mm] flex-col overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900 shadow-sm"
          style="print-color-adjust: exact; -webkit-print-color-adjust: exact"
        >
          <div class="bg-brand-700 px-3 py-1.5 text-center text-[11px] font-bold text-white" style="print-color-adjust: exact; -webkit-print-color-adjust: exact">
            {{ schoolName() }} — کارت دانش‌آموزی
          </div>
          <div class="flex flex-1 items-center gap-3 px-3">
            <app-student-avatar [photo]="student().photo_url" [name]="student().full_name" [size]="64" />
            <div class="min-w-0 flex-1 text-[11px] leading-5">
              <div class="truncate text-sm font-bold">{{ student().full_name }}</div>
              <div>کد دانش‌آموزی: {{ student().student_code }}</div>
              @if (student().grade) { <div>پایه: {{ student().grade?.name }}{{ student().classroom ? ' / ' + student().classroom?.name : '' }}</div> }
              @if (student().national_id) { <div>کد ملی: {{ student().national_id }}</div> }
            </div>
            @if (qr()) { <img [src]="qr()" alt="کد QR دانش‌آموز" class="size-[20mm]" /> }
          </div>
        </div>
      </div>

      <button type="button" class="btn btn-primary" (click)="print()">
        <app-icon name="print" [size]="18" /> چاپ کارت
      </button>
      <p class="max-w-md text-center text-xs text-slate-500">
        کد QR شناسه یکتای دانش‌آموز است و در ماژول حضور و غیاب برای ثبت ورود و خروج استفاده خواهد شد.
      </p>
    </div>
  `,
})
export class CardTabComponent {
  private auth = inject(AuthService);

  student = input.required<Student>();
  qr = signal('');

  constructor() {
    effect(() => {
      const token = this.student().qr_token;
      QRCode.toDataURL(`STU:${token}`, { margin: 1, width: 240 })
        .then((url) => this.qr.set(url))
        .catch(() => this.qr.set(''));
    });
  }

  schoolName(): string {
    return this.auth.user()?.school?.name ?? 'مدرسه';
  }

  print(): void {
    window.print();
  }
}
