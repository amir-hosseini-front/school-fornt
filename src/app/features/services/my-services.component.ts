import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';
import { faMoney } from '../../shared/jalali';
import { JalaliPipe } from '../../shared/jalali.pipe';
import { Row, ServicesApi, msg } from './services.api';

/** سرویس و خدمات جانبی در پنل ولی/دانش‌آموز */
@Component({
  selector: 'app-my-services',
  standalone: true,
  imports: [FormsModule, JalaliPipe],
  template: `
    <div class="mx-auto max-w-4xl">
      <h1 class="mb-3 text-xl font-bold">سرویس و خدمات جانبی</h1>
      <div class="mb-3 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700">
        @for (t of tabs; track t.key) { <button type="button" class="whitespace-nowrap px-4 py-2 text-sm" [class]="tab() === t.key ? 'border-b-2 border-sky-600 font-bold text-sky-700' : 'text-slate-500'" (click)="setTab(t.key)">{{ t.label }}</button> }
      </div>
      @if (students().length > 1) {
        <div class="mb-3 flex items-center gap-2 text-sm"><span>دانش‌آموز:</span>
          <select class="input w-auto" [ngModel]="sid()" (ngModelChange)="sid.set(+$event)" name="mySid">@for (s of students(); track s['id']) { <option [value]="s['id']">{{ s['name'] }}</option> }</select></div>
      }
      @if (note()) { <p class="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{{ note() }}</p> }

      @switch (tab()) {
        @case ('transport') {
          @for (a of forStudent(data()); track a['student_id']) {
            <div class="card p-4 text-sm leading-7">
              <div class="font-bold">{{ a['route'] }} — {{ a['stop'] || 'ایستگاه نامشخص' }}</div>
              <div>ساعت صبح: {{ a['morning_time'] || '—' }} · ساعت بازگشت: {{ a['afternoon_time'] || '—' }}</div>
              @if (a['vehicle']) { <div>خودرو: {{ a['vehicle']['model'] }} {{ a['vehicle']['plate'] }}</div> }
              @if (a['driver']) { <div>راننده: {{ a['driver']['name'] }} <span dir="ltr">{{ a['driver']['mobile'] }}</span></div> }
              <div class="mt-2">امروز: @for (l of a['today']; track $index) { <span class="badge me-1">{{ l['event'] === 'board' ? 'سوار' : 'پیاده' }}</span> } @empty { <span class="text-slate-500">هنوز ثبتی نیست</span> }</div>
            </div>
          } @empty { <div class="card p-10 text-center text-slate-500">برای این دانش‌آموز سرویسی ثبت نشده است.</div> }
        }
        @case ('food') {
          @for (m of data(); track m['id']) {
            <div class="card mb-2 flex flex-wrap items-center gap-3 p-4 text-sm">
              <div class="min-w-48 flex-1"><div class="font-bold">{{ m['title'] }} <span class="text-xs font-normal text-slate-500">{{ m['menu_date'] | jalali }}</span></div>
                <div class="text-xs text-slate-500">{{ m['items'] }} · {{ money(m['price']) }}</div>
                @if (m['allergens']) { <div class="text-xs text-amber-700">حاوی: {{ m['allergens'] }}</div> }
                @if (m['conflicts'][sid()]) { <div class="text-xs font-bold text-red-600">هشدار حساسیت: {{ m['conflicts'][sid()].join('، ') }}</div> }</div>
              @if (orderOf(m); as o) { <span class="badge badge-ok">سفارش داده شد</span> @if (o['status'] === 'ordered' && m['open']) { <button type="button" class="btn btn-ghost text-red-600" (click)="cancelFood(o)">لغو</button> } }
              @else if (m['open'] && !m['conflicts'][sid()]) { <button type="button" class="btn btn-primary" (click)="orderFood(m)">سفارش</button> }
              @else { <span class="badge">{{ m['conflicts'][sid()] ? 'غیرمجاز (حساسیت)' : 'مهلت تمام شده' }}</span> }
            </div>
          } @empty { <div class="card p-10 text-center text-slate-500">منویی برای روزهای آینده ثبت نشده است.</div> }
        }
        @case ('allergies') {
          <div class="card mb-3 p-4"><h2 class="mb-2 text-sm font-bold">ثبت حساسیت جدید</h2>
            <div class="grid gap-2 sm:grid-cols-[1fr_8rem_auto]"><input class="input" placeholder="ماده (مثلاً گلوتن)" [(ngModel)]="al['allergen']" name="myAl" /><select class="input" [(ngModel)]="al['severity']" name="mySev"><option value="mild">خفیف</option><option value="moderate">متوسط</option><option value="severe">شدید</option></select><button type="button" class="btn btn-primary" [disabled]="!al['allergen']" (click)="addAllergy()">ثبت</button></div></div>
          @for (a of forStudent(data()); track a['id']) { <div class="card mb-2 flex items-center justify-between p-3 text-sm"><span>{{ a['allergen'] }} <span class="badge" [class.badge-danger]="a['severity'] === 'severe'">{{ a['severity'] === 'severe' ? 'شدید' : a['severity'] === 'moderate' ? 'متوسط' : 'خفیف' }}</span></span><button type="button" class="text-xs text-red-600" (click)="delAllergy(a)">حذف</button></div> } @empty { <div class="card p-10 text-center text-slate-500">حساسیتی ثبت نشده است.</div> }
        }
        @case ('buffet') {
          <div class="grid gap-2 sm:grid-cols-2">
            @for (i of items(); track i['id']) { <div class="card flex items-center justify-between p-3 text-sm"><div><div class="font-medium">{{ i['name'] }}</div><div class="text-xs text-slate-500">{{ money(i['price']) }} · موجودی {{ i['stock'] }}</div></div><button type="button" class="btn btn-primary px-3 py-1" (click)="orderBuffet(i)">سفارش</button></div> }
          </div>
          <h2 class="mb-1 mt-4 text-sm font-bold">سفارش‌های اخیر</h2>
          @for (o of buffetOrders(); track o['id']) { <div class="py-1 text-sm">{{ o['item']?.name }} × {{ o['qty'] }} — {{ money(o['amount']) }}</div> }
        }
        @case ('classes') {
          @for (c of data(); track c['id']) {
            <div class="card mb-2 flex flex-wrap items-center gap-3 p-4 text-sm">
              <div class="min-w-48 flex-1"><div class="font-bold">{{ c['title'] }}</div><div class="text-xs text-slate-500">{{ c['schedule'] }} · {{ money(c['fee']) }} · {{ c['enrolled'] }}/{{ c['capacity'] ?? '∞' }} نفر</div></div>
              @if (mine(c); as e) { <span class="badge" [class.badge-ok]="e['status'] === 'enrolled'" [class.badge-warn]="e['status'] === 'waitlist'">{{ e['status'] === 'enrolled' ? 'ثبت‌نام‌شده' : 'لیست انتظار' }}</span><button type="button" class="btn btn-ghost text-red-600" (click)="leave(e)">انصراف</button> }
              @else { <button type="button" class="btn btn-primary" (click)="enroll(c)">ثبت‌نام</button> }
            </div>
          } @empty { <div class="card p-10 text-center text-slate-500">کلاسی فعال نیست.</div> }
        }
        @case ('camps') {
          @for (c of data(); track c['id']) {
            <div class="card mb-2 p-4 text-sm">
              <div class="flex flex-wrap items-center gap-3">
                <div class="min-w-48 flex-1"><div class="font-bold">{{ c['title'] }}</div><div class="text-xs text-slate-500">{{ c['starts_at'] | jalali }} · {{ c['location'] }} · {{ money(c['cost']) }}</div></div>
                @if (mine(c); as e) { <span class="badge" [class.badge-ok]="e['status'] === 'registered'" [class.badge-warn]="e['status'] === 'waitlist'">{{ e['status'] === 'registered' ? 'ثبت‌نام‌شده' : 'لیست انتظار' }}</span><button type="button" class="btn btn-ghost text-red-600" (click)="cancelCamp(e)">انصراف</button> }
                @else if (consentOf(c) === 'approved') { <button type="button" class="btn btn-primary" (click)="registerCamp(c)">ثبت‌نام</button> }
                @else { <span class="badge badge-warn">ابتدا رضایت‌نامه را در «اردو» تأیید کنید</span> }
              </div>
            </div>
          } @empty { <div class="card p-10 text-center text-slate-500">برنامه‌ای در پیش نیست.</div> }
        }
      }
    </div>
  `,
})
export class MyServicesComponent {
  private api = inject(ServicesApi);
  private toast = inject(ToastService);
  money = (v: any) => faMoney(v);

  tabs = [{ key: 'transport', label: 'سرویس مدرسه' }, { key: 'food', label: 'غذا' }, { key: 'allergies', label: 'حساسیت‌ها' }, { key: 'buffet', label: 'بوفه' }, { key: 'classes', label: 'کلاس‌های جانبی' }, { key: 'camps', label: 'اردو و بازدید' }];
  tab = signal('transport');
  students = signal<Row[]>([]);
  sid = signal(0);
  data = signal<Row[]>([]);
  items = signal<Row[]>([]);
  buffetOrders = signal<Row[]>([]);
  note = signal('');
  al: Row = { allergen: '', severity: 'moderate' };

  constructor() { this.setTab('transport'); }

  forStudent = (rows: Row[]): Row[] => rows.filter((r) => !this.sid() || r['student_id'] === this.sid());
  orderOf = (m: Row): Row | undefined => (m['orders'] as Row[]).find((o) => o['student_id'] === this.sid());
  mine = (c: Row): Row | undefined => (c['mine'] as Row[]).find((e) => e['student_id'] === this.sid());

  setTab(k: string): void {
    this.tab.set(k);
    this.note.set('');
    this.api.get('my/' + k).subscribe({
      next: (r) => {
        this.students.set(r.students);
        if (!this.sid() || !r.students.some((s: Row) => s['id'] === this.sid())) this.sid.set(r.students[0]?.['id'] ?? 0);
        this.data.set(r.data ?? []);
        if (k === 'buffet') { this.items.set(r.items); this.buffetOrders.set(r.orders); }
      },
      error: (e) => this.note.set(msg(e)),
    });
  }

  private act(req: any, ok = 'انجام شد.'): void { req.subscribe({ next: () => { this.toast.success(ok); this.setTab(this.tab()); }, error: (e: any) => this.note.set(msg(e)) }); }

  orderFood(m: Row): void { this.act(this.api.post('my/food/orders', { menu_id: m['id'], student_id: this.sid(), qty: 1 }), 'سفارش ثبت شد.'); }
  cancelFood(o: Row): void { this.act(this.api.del('my/food/orders/' + o['id']), 'سفارش لغو شد.'); }
  addAllergy(): void { this.act(this.api.post('my/allergies', { ...this.al, student_id: this.sid() }), 'ثبت شد.'); this.al = { allergen: '', severity: 'moderate' }; }
  delAllergy(a: Row): void { this.act(this.api.del('my/allergies/' + a['id'])); }
  orderBuffet(i: Row): void { this.act(this.api.post('my/buffet/orders', { item_id: i['id'], student_id: this.sid(), qty: 1 }), 'سفارش ثبت شد.'); }
  enroll(c: Row): void { this.act(this.api.post(`my/classes/${c['id']}/enroll`, { student_id: this.sid() }), 'ثبت‌نام انجام شد.'); }
  leave(e: Row): void { if (confirm('ثبت‌نام لغو شود؟')) this.act(this.api.del('my/class-enrollments/' + e['id'])); }
  registerCamp(c: Row): void { this.act(this.api.post(`my/camps/${c['id']}/register`, { student_id: this.sid() }), 'ثبت‌نام انجام شد.'); }
  consentOf = (c: Row): string | undefined => (c['consents'] as Row[]).find((k) => k['student_id'] === this.sid())?.['decision'];
  cancelCamp(e: Row): void { if (confirm('ثبت‌نام لغو شود؟')) this.act(this.api.del('my/camp-participants/' + e['id'])); }
}
