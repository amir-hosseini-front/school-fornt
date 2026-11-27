import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-student-avatar',
  standalone: true,
  template: `
    @if (photo()) {
      <img [src]="photo()" [alt]="name()" class="rounded-full object-cover" [style.width.px]="size()" [style.height.px]="size()" />
    } @else {
      <span
        class="inline-flex items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800 dark:bg-brand-900/50 dark:text-brand-300"
        [style.width.px]="size()" [style.height.px]="size()" [style.font-size.px]="size() / 2.6" aria-hidden="true"
      >{{ initial() }}</span>
    }
  `,
})
export class StudentAvatarComponent {
  photo = input<string | null | undefined>(null);
  name = input('');
  size = input(36);
  initial = computed(() => (this.name().trim()[0] ?? '؟'));
}
