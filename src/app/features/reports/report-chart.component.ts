import { Component, computed, input } from '@angular/core';
import { ChartSpec } from './reports.models';

const COLORS = ['#2563eb', '#ea580c', '#16a34a', '#9333ea'];

/** نمودار چندسری (خطی/میله‌ای) با SVG برای گزارش‌ها و داشبورد */
@Component({
  selector: 'app-report-chart',
  standalone: true,
  template: `
    @if (spec(); as s) {
      <div>
        @if (s.series.length > 1) {
          <div class="mb-2 flex flex-wrap gap-3 text-xs">
            @for (se of s.series; track se.name; let i = $index) {
              <span class="flex items-center gap-1"><span class="inline-block h-2.5 w-2.5 rounded-sm" [style.background]="color(i)"></span>{{ se.name }}</span>
            }
          </div>
        }
        <svg dir="ltr" [attr.viewBox]="'0 0 ' + W + ' ' + H" class="h-auto w-full" role="img" [attr.aria-label]="aria()">
          @for (g of grid(); track g.y) {
            <line [attr.x1]="PL" [attr.x2]="W - PR" [attr.y1]="g.y" [attr.y2]="g.y" class="stroke-slate-200 dark:stroke-slate-800" stroke-width="1" />
            <text [attr.x]="PL - 6" [attr.y]="g.y + 4" text-anchor="end" class="fill-slate-500 text-[10px]">{{ g.label }}</text>
          }
          @if (s.type === 'bar') {
            @for (b of bars(); track $index) {
              <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" rx="3" [attr.fill]="b.color" />
            }
          } @else {
            @for (p of paths(); track $index) {
              <path [attr.d]="p.d" fill="none" [attr.stroke]="p.color" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
              @for (dot of p.dots; track $index) { <circle [attr.cx]="dot.x" [attr.cy]="dot.y" r="3.5" [attr.fill]="p.color" /> }
            }
          }
          @for (l of xLabels(); track $index) {
            <text [attr.x]="l.x" [attr.y]="H - 10" text-anchor="middle" class="fill-slate-500 text-[10px]">{{ l.text }}</text>
          }
        </svg>
      </div>
    }
  `,
})
export class ReportChartComponent {
  spec = input<ChartSpec | null>(null);

  readonly W = 640;
  readonly H = 260;
  readonly PL = 52;
  readonly PR = 12;
  private readonly PT = 14;
  private readonly PB = 36;

  private compact = new Intl.NumberFormat('fa-IR', { notation: 'compact', maximumFractionDigits: 1 });

  color(i: number): string { return COLORS[i % COLORS.length]; }

  private top = computed(() => {
    const s = this.spec();
    if (!s) return 1;
    if (s.max) return s.max;
    const vals = s.series.flatMap((x) => x.values).filter((v): v is number => v !== null && v !== undefined);
    const m = Math.max(1, ...vals);
    const pow = Math.pow(10, Math.floor(Math.log10(m)));
    return Math.ceil(m / pow) * pow;
  });

  private y(v: number): number {
    const inner = this.H - this.PT - this.PB;
    return this.PT + inner - (Math.max(0, v) / this.top()) * inner;
  }

  private x(i: number, n: number): number {
    const inner = this.W - this.PL - this.PR;
    return n <= 1 ? this.PL + inner / 2 : this.PL + (inner * i) / (n - 1);
  }

  grid = computed(() => Array.from({ length: 5 }, (_, i) => {
    const v = (this.top() / 4) * i;
    return { y: this.y(v), label: this.compact.format(v) };
  }));

  bars = computed(() => {
    const s = this.spec();
    if (!s) return [];
    const n = s.labels.length || 1;
    const inner = this.W - this.PL - this.PR;
    const slot = inner / n;
    const groupW = slot * 0.7;
    const bw = groupW / s.series.length;
    const base = this.y(0);
    const out: { x: number; y: number; w: number; h: number; color: string }[] = [];
    s.series.forEach((se, si) => {
      se.values.forEach((v, i) => {
        if (v === null || v === undefined) return;
        const yy = this.y(v);
        out.push({ x: this.PL + i * slot + (slot - groupW) / 2 + si * bw, y: yy, w: Math.max(2, bw - 2), h: Math.max(1, base - yy), color: this.color(si) });
      });
    });
    return out;
  });

  paths = computed(() => {
    const s = this.spec();
    if (!s) return [];
    const n = s.labels.length;
    return s.series.map((se, si) => {
      let d = '';
      let pen = false;
      const dots: { x: number; y: number }[] = [];
      se.values.forEach((v, i) => {
        if (v === null || v === undefined) { pen = false; return; }
        const px = this.x(i, n);
        const py = this.y(v);
        d += `${pen ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)} `;
        pen = true;
        dots.push({ x: px, y: py });
      });
      return { d: d.trim(), color: this.color(si), dots };
    });
  });

  xLabels = computed(() => {
    const s = this.spec();
    if (!s) return [];
    const n = s.labels.length;
    const step = Math.max(1, Math.ceil(n / 10));
    const inner = this.W - this.PL - this.PR;
    return s.labels.map((t, i) => ({ t, i })).filter(({ i }) => i % step === 0).map(({ t, i }) => ({
      x: s.type === 'bar' ? this.PL + (inner / (n || 1)) * (i + 0.5) : this.x(i, n),
      text: t.length > 12 ? t.slice(0, 11) + '…' : t,
    }));
  });

  aria = computed(() => {
    const s = this.spec();
    return s ? 'نمودار: ' + s.series.map((x) => x.name).join('، ') : '';
  });
}
