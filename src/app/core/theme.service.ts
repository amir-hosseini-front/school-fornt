import { Injectable, effect, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'system';

const ORDER: ThemeMode[] = ['light', 'dark', 'system'];

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly mode = signal<ThemeMode>((localStorage.getItem('theme') as ThemeMode) || 'system');

  private media = window.matchMedia('(prefers-color-scheme: dark)');

  constructor() {
    effect(() => {
      this.mode();
      this.apply();
    });
    this.media.addEventListener('change', () => this.apply());
  }

  set(mode: ThemeMode): void {
    localStorage.setItem('theme', mode);
    this.mode.set(mode);
  }

  /** روشن ← تیره ← خودکار (طبق سیستم) */
  cycle(): void {
    this.set(ORDER[(ORDER.indexOf(this.mode()) + 1) % ORDER.length]);
  }

  private apply(): void {
    const mode = this.mode();
    const dark = mode === 'dark' || (mode === 'system' && this.media.matches);
    document.documentElement.classList.toggle('dark', dark);
  }
}
