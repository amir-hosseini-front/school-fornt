import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, inject, input, signal } from '@angular/core';
import { VcService } from './vc.service';

const W = 1280;
const H = 720;

/** تخته سفید مشترک: ضربه‌ها پس از رها شدن قلم ارسال و هر ~۲٫۵ ثانیه برای بقیه دریافت می‌شوند */
@Component({
  selector: 'app-vc-board',
  standalone: true,
  template: `
    <div class="mb-2 flex flex-wrap items-center gap-2 text-sm">
      @if (canDraw()) {
        <label class="flex items-center gap-1">رنگ <input type="color" class="h-8 w-10 rounded" [value]="color()" (input)="color.set($any($event.target).value); eraser.set(false)" aria-label="رنگ قلم" /></label>
        <label class="flex items-center gap-1">ضخامت <input type="range" min="2" max="30" [value]="width()" (input)="width.set(+$any($event.target).value)" aria-label="ضخامت قلم" /></label>
        <button type="button" class="btn px-3 py-1" [class]="eraser() ? 'btn-primary' : 'btn-secondary'" (click)="eraser.set(!eraser())">پاک‌کن</button>
        @if (isHost()) { <button type="button" class="btn btn-secondary px-3 py-1" (click)="clear()">پاک‌کردن کل تخته</button> }
      } @else {
        <span class="text-slate-500">فقط مشاهده — معلم اجازه نوشتن نداده است.</span>
      }
    </div>
    <canvas #cv [width]="W" [height]="H" class="w-full rounded-lg border border-slate-300 bg-white dark:border-slate-700"
      style="touch-action: none; aspect-ratio: 16 / 9" role="img" aria-label="تخته سفید کلاس"
      (pointerdown)="down($event)" (pointermove)="move($event)" (pointerup)="up()" (pointerleave)="up()" (pointercancel)="up()"></canvas>
  `,
})
export class VcBoardComponent implements AfterViewInit, OnDestroy {
  private api = inject(VcService);

  sessionId = input.required<number>();
  isHost = input(false);
  @ViewChild('cv') cv!: ElementRef<HTMLCanvasElement>;

  W = W;
  H = H;
  color = signal('#1d4ed8');
  width = signal(4);
  eraser = signal(false);
  canDraw = signal(false);

  private ctx!: CanvasRenderingContext2D;
  private lastId = 0;
  private version = -1;
  private drawing: number[][] | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private busy = false;

  ngAfterViewInit(): void {
    this.ctx = this.cv.nativeElement.getContext('2d')!;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.fill();
    this.poll();
    this.timer = setInterval(() => !document.hidden && this.poll(), 2500);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private fill(): void {
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, W, H);
  }

  private poll(): void {
    if (this.busy) return;
    this.busy = true;
    this.api.board(this.sessionId(), this.version, this.lastId).subscribe({
      next: (r) => {
        this.busy = false;
        this.canDraw.set(r.can_draw);
        if (r.version !== this.version) {
          this.fill();
          this.version = r.version;
          this.lastId = 0;
        }
        for (const s of r.strokes) {
          this.render(s.data);
          this.lastId = Math.max(this.lastId, s.id);
        }
      },
      error: () => (this.busy = false),
    });
  }

  private render(d: { c: string; w: number; p: number[][] }): void {
    const ctx = this.ctx;
    ctx.strokeStyle = d.c;
    ctx.fillStyle = d.c;
    ctx.lineWidth = d.w;
    if (d.p.length === 1) {
      ctx.beginPath();
      ctx.arc(d.p[0][0] * W, d.p[0][1] * H, d.w / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(d.p[0][0] * W, d.p[0][1] * H);
    for (let i = 1; i < d.p.length; i++) ctx.lineTo(d.p[i][0] * W, d.p[i][1] * H);
    ctx.stroke();
  }

  private pos(ev: PointerEvent): number[] {
    const r = this.cv.nativeElement.getBoundingClientRect();
    return [Math.round(((ev.clientX - r.left) / r.width) * 10000) / 10000, Math.round(((ev.clientY - r.top) / r.height) * 10000) / 10000];
  }

  private current(): { c: string; w: number } {
    return { c: this.eraser() ? '#ffffff' : this.color(), w: this.eraser() ? this.width() * 3 : this.width() };
  }

  down(ev: PointerEvent): void {
    if (!this.canDraw()) return;
    (ev.target as HTMLElement).setPointerCapture?.(ev.pointerId);
    this.drawing = [this.pos(ev)];
    this.render({ ...this.current(), p: this.drawing });
  }

  move(ev: PointerEvent): void {
    if (!this.drawing) return;
    const prev = this.drawing[this.drawing.length - 1];
    const next = this.pos(ev);
    if (Math.abs(next[0] - prev[0]) + Math.abs(next[1] - prev[1]) < 0.002) return;
    this.drawing.push(next);
    this.render({ ...this.current(), p: [prev, next] });
    if (this.drawing.length >= 1500) this.up(); // ضربه خیلی بلند را تکه‌تکه ارسال می‌کند
  }

  up(): void {
    if (!this.drawing) return;
    const p = this.drawing;
    this.drawing = null;
    this.api.stroke(this.sessionId(), { ...this.current(), p }).subscribe({ next: () => {}, error: () => {} });
  }

  clear(): void {
    if (!confirm('همه نوشته‌های تخته برای همه حاضرین پاک شود؟')) return;
    this.api.clearBoard(this.sessionId()).subscribe({ next: () => this.poll(), error: () => {} });
  }
}
