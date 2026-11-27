import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type Row = Record<string, any>;

@Injectable({ providedIn: 'root' })
export class WorkflowApi {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/workflow`;

  private p(o: Row = {}): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(o)) if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    return p;
  }
  get(path: string, q: Row = {}): Observable<any> { return this.http.get<any>(`${this.base}/${path}`, { params: this.p(q) }); }
  post(path: string, body: Row = {}): Observable<any> { return this.http.post<any>(`${this.base}/${path}`, body); }
  put(path: string, body: Row = {}): Observable<any> { return this.http.put<any>(`${this.base}/${path}`, body); }
  del(path: string): Observable<any> { return this.http.delete<any>(`${this.base}/${path}`); }
}

export function msg(e: any, fallback = 'خطایی رخ داد.'): string {
  const first = e?.error?.errors ? (Object.values(e.error.errors)[0] as string[])?.[0] : null;
  return first ?? e?.error?.message ?? fallback;
}

export const SUBMISSION_STATUS: Record<string, string> = { pending: 'در انتظار', approved: 'تأییدشده', rejected: 'ردشده', cancelled: 'لغوشده' };
export const STEP_STATUS: Record<string, string> = { pending: 'در انتظار', approved: 'تأیید', rejected: 'رد', skipped: 'ردشده/بدون نیاز' };
