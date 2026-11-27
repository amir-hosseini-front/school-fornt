import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Contract, Payslip } from './payroll.models';

@Injectable({ providedIn: 'root' })
export class PayrollService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/payroll`;

  // قراردادها
  contracts(staffId?: number): Observable<{ data: Contract[] }> {
    let params = new HttpParams();
    if (staffId) params = params.set('staff_id', String(staffId));
    return this.http.get<{ data: Contract[] }>(`${this.base}/contracts`, { params });
  }

  createContract(body: unknown): Observable<Contract> {
    return this.http.post<Contract>(`${this.base}/contracts`, body);
  }

  updateContract(id: number, body: unknown): Observable<Contract> {
    return this.http.put<Contract>(`${this.base}/contracts/${id}`, body);
  }

  deleteContract(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/contracts/${id}`);
  }

  addItem(id: number, body: unknown): Observable<Contract> {
    return this.http.post<Contract>(`${this.base}/contracts/${id}/items`, body);
  }

  deleteItem(id: number, itemId: number): Observable<Contract> {
    return this.http.delete<Contract>(`${this.base}/contracts/${id}/items/${itemId}`);
  }

  // فیش‌ها
  payslips(year: number, month: number): Observable<{ data: Payslip[]; totals: { count: number; gross: number; net: number } }> {
    return this.http.get<{ data: Payslip[]; totals: { count: number; gross: number; net: number } }>(`${this.base}/payslips`, {
      params: { year, month },
    });
  }

  payslip(id: number): Observable<Payslip> {
    return this.http.get<Payslip>(`${this.base}/payslips/${id}`);
  }

  generate(year: number, month: number): Observable<{ created: number; skipped: { no_contract: number; exists: number } }> {
    return this.http.post<{ created: number; skipped: { no_contract: number; exists: number } }>(`${this.base}/payslips/generate`, { year, month });
  }

  updatePayslip(id: number, body: unknown): Observable<Payslip> {
    return this.http.put<Payslip>(`${this.base}/payslips/${id}`, body);
  }

  finalize(id: number): Observable<Payslip> {
    return this.http.post<Payslip>(`${this.base}/payslips/${id}/finalize`, {});
  }

  markPaid(id: number): Observable<Payslip> {
    return this.http.post<Payslip>(`${this.base}/payslips/${id}/pay`, {});
  }

  deletePayslip(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/payslips/${id}`);
  }
}
