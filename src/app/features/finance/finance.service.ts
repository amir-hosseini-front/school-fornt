import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ExpenseRow,
  FeeRow,
  FinancePlan,
  MyFinance,
  PaymentRow,
  ReceiptPayload,
  ReportOverview,
} from './finance.models';

/** ارتباط با API ماژول مالی (شهریه، پرداخت، هزینه و گزارش) */
@Injectable({ providedIn: 'root' })
export class FinanceService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/finance`;

  private get<T>(path: string, params: Record<string, string | number> = {}): Observable<T> {
    return this.http.get<T>(`${this.base}/${path}`, { params: new HttpParams({ fromObject: params }) });
  }

  // ---------- تعرفه‌ها ----------
  plans(search = ''): Observable<{ data: FinancePlan[] }> {
    return this.get('plans', search ? { search } : {});
  }

  createPlan(body: unknown): Observable<FinancePlan> {
    return this.http.post<FinancePlan>(`${this.base}/plans`, body);
  }

  updatePlan(id: number, body: unknown): Observable<FinancePlan> {
    return this.http.put<FinancePlan>(`${this.base}/plans/${id}`, body);
  }

  deletePlan(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/plans/${id}`);
  }

  assignPlan(id: number, body: unknown): Observable<{ created: number; skipped: number; students: number }> {
    return this.http.post<{ created: number; skipped: number; students: number }>(`${this.base}/plans/${id}/assign`, body);
  }

  // ---------- شهریه‌ها ----------
  fees(params: Record<string, string | number> = {}): Observable<{ data: FeeRow[]; total: number; last_page: number; current_page: number }> {
    return this.get('fees', params);
  }

  fee(id: number): Observable<FeeRow> {
    return this.get(`fees/${id}`);
  }

  discount(id: number, amount: number, reason: string | null): Observable<FeeRow> {
    return this.http.post<FeeRow>(`${this.base}/fees/${id}/discount`, { discount_amount: amount, discount_reason: reason });
  }

  cancelFee(id: number): Observable<any> {
    return this.http.post(`${this.base}/fees/${id}/cancel`, {});
  }

  // ---------- پرداخت‌ها ----------
  payments(params: Record<string, string | number> = {}): Observable<{ data: PaymentRow[]; total: number; last_page: number; current_page: number }> {
    return this.get('payments', params);
  }

  createPayment(body: unknown): Observable<{ payment: PaymentRow; fee: FeeRow }> {
    return this.http.post<{ payment: PaymentRow; fee: FeeRow }>(`${this.base}/payments`, body);
  }

  refundPayment(id: number, note: string | null): Observable<any> {
    return this.http.post(`${this.base}/payments/${id}/refund`, { note });
  }

  receipt(id: number): Observable<ReceiptPayload> {
    return this.get(`payments/${id}/receipt`);
  }

  // ---------- هزینه‌ها ----------
  expenses(params: Record<string, string | number> = {}): Observable<{ data: ExpenseRow[]; total: number; last_page: number }> {
    return this.get('expenses', params);
  }

  createExpense(body: unknown): Observable<ExpenseRow> {
    return this.http.post<ExpenseRow>(`${this.base}/expenses`, body);
  }

  updateExpense(id: number, body: unknown): Observable<ExpenseRow> {
    return this.http.put<ExpenseRow>(`${this.base}/expenses/${id}`, body);
  }

  deleteExpense(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/expenses/${id}`);
  }

  // ---------- گزارش ----------
  overview(from?: string, to?: string): Observable<ReportOverview> {
    const params: Record<string, string> = {};
    if (from) params['from'] = from;
    if (to) params['to'] = to;

    return this.get('reports/overview', params);
  }

  outstanding(): Observable<{ data: { fee_id: number; student: { id: number; full_name: string; student_code: string }; title: string; payable: number; paid: number; balance: number }[] }> {
    return this.get('reports/outstanding');
  }

  // ---------- پنل والدین ----------
  mySummary(studentId?: number | null): Observable<MyFinance> {
    return this.get('my/summary', studentId ? { student_id: studentId } : {});
  }

  /** پرداخت مستقیم (بدون درگاه) — برای تست/پشتیبانی */
  myPay(feeId: number, amount: number): Observable<{ payment: PaymentRow; fee: FeeRow }> {
    return this.http.post<{ payment: PaymentRow; fee: FeeRow }>(`${this.base}/my/pay`, { student_fee_id: feeId, amount, gateway: 'simulated' });
  }

  /** شروع پرداخت از طریق درگاه (driver با PAYMENT_DRIVER تعیین می‌شود) */
  initPayment(feeId: number, amount: number): Observable<{ payment_id: number; authority: string; redirect_url: string; driver: string }> {
    return this.http.post<{ payment_id: number; authority: string; redirect_url: string; driver: string }>(`${this.base}/my/pay/init`, { student_fee_id: feeId, amount });
  }

  /** دانلود خروجی CSV (Excel) */
  download(path: string, params: Record<string, string | number> = {}): Observable<Blob> {
    return this.http.get(`${this.base}/${path}`, {
      params: new HttpParams({ fromObject: params as any }),
      responseType: 'blob',
    });
  }

  myReceipt(id: number): Observable<ReceiptPayload> {
    return this.get(`my/receipts/${id}`);
  }
  // ---------- فهرست‌های کمکی (ساختار مدرسه) ----------
  years(): Observable<{ data: { id: number; title: string }[] }> {
    return this.http.get<{ data: { id: number; title: string }[] }>(`${environment.apiUrl}/structure/academic-years`, { params: { all: 1 } });
  }

  gradesList(): Observable<{ data: { id: number; name: string }[] }> {
    return this.http.get<{ data: { id: number; name: string }[] }>(`${environment.apiUrl}/structure/grades`, { params: { all: 1 } });
  }

  classroomsList(): Observable<{ data: { id: number; name: string }[] }> {
    return this.http.get<{ data: { id: number; name: string }[] }>(`${environment.apiUrl}/structure/classrooms`, { params: { all: 1 } });
  }
}