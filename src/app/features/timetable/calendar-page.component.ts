import { Component } from '@angular/core';
import { CalendarComponent } from './calendar.component';

@Component({
  selector: 'app-calendar-page',
  standalone: true,
  imports: [CalendarComponent],
  template: `
    <div class="mx-auto max-w-5xl">
      <h1 class="mb-4 text-xl font-bold print:hidden">تقویم آموزشی</h1>
      <app-calendar mode="view" />
    </div>
  `,
})
export class CalendarPageComponent {}
