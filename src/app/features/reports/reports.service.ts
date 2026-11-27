import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Row } from './reports.models';

type List = Observable<{ data: Row[] } & Row>;

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/reports`;

  private params(key: string, filters: Row, extra: Row = {}): HttpParams {
    let p = new HttpParams().set('key', key);
    for (const [k, v] of Object.entries({ ...filters, ...extra })) {
      if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    }
    return p;
  }

  dashboard(fresh = false): Observable<Row> {
    return this.http.get<Row>(`${this.base}/dashboard`, { params: fresh ? { fresh: 1 } : {} });
  }
  catalog(): Observable<Row> { return this.http.get<Row>(`${this.base}/catalog`); }
  run(key: string, filters: Row): Observable<Row> { return this.http.get<Row>(`${this.base}/run`, { params: this.params(key, filters) }); }
  export(key: string, filters: Row, format: 'csv' | 'xlsx'): Observable<Blob> {
    return this.http.get(`${this.base}/export`, { params: this.params(key, filters, { format }), responseType: 'blob' });
  }

  kpis(): Observable<Row> { return this.http.get<Row>(`${this.base}/kpis`); }
  createKpi(b: unknown): Observable<Row> { return this.http.post<Row>(`${this.base}/kpis`, b); }
  updateKpi(id: number, b: unknown): Observable<Row> { return this.http.put<Row>(`${this.base}/kpis/${id}`, b); }
  deleteKpi(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/kpis/${id}`); }

  schedules(): List { return this.http.get<any>(`${this.base}/schedules`); }
  createSchedule(b: unknown): Observable<Row> { return this.http.post<Row>(`${this.base}/schedules`, b); }
  updateSchedule(id: number, b: unknown): Observable<Row> { return this.http.put<Row>(`${this.base}/schedules/${id}`, b); }
  deleteSchedule(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/schedules/${id}`); }
  runSchedule(id: number): Observable<Row> { return this.http.post<Row>(`${this.base}/schedules/${id}/run`, {}); }

  runs(): List { return this.http.get<any>(`${this.base}/runs`); }
  downloadRun(id: number): Observable<Blob> { return this.http.get(`${this.base}/runs/${id}/download`, { responseType: 'blob' }); }
}
