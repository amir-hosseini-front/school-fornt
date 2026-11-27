import { Component } from '@angular/core';
import { LeavesTableComponent } from './leaves-table.component';

@Component({
  selector: 'app-leaves-page',
  standalone: true,
  imports: [LeavesTableComponent],
  template: `
    <div class="mx-auto max-w-6xl">
      <h1 class="mb-4 text-xl font-bold">مرخصی، مأموریت و تأخیر</h1>
      <app-leaves-table />
    </div>
  `,
})
export class LeavesPageComponent {}
