import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type Row = Record<string, any>;

@Injectable({ providedIn: 'root' })
export class PlatformService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/platform`;

  private p(o: Row = {}): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(o)) if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    return p;
  }

  search(q: string): Observable<Row> { return this.http.get<Row>(`${this.base}/search`, { params: this.p({ q }) }); }
  notifications(q: Row = {}): Observable<Row> { return this.http.get<Row>(`${this.base}/notifications`, { params: this.p(q) }); }
  unread(): Observable<Row> { return this.http.get<Row>(`${this.base}/notifications/unread`); }
  markRead(id: number): Observable<void> { return this.http.post<void>(`${this.base}/notifications/${id}/read`, {}); }
  markAllRead(): Observable<Row> { return this.http.post<Row>(`${this.base}/notifications/read-all`, {}); }
  deleteNotification(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/notifications/${id}`); }
  prefs(): Observable<Row> { return this.http.get<Row>(`${this.base}/notification-prefs`); }
  savePrefs(b: Row): Observable<Row> { return this.http.put<Row>(`${this.base}/notification-prefs`, b); }

  health(): Observable<Row> { return this.http.get<Row>(`${this.base}/health`); }
  errors(q: Row): Observable<Row> { return this.http.get<Row>(`${this.base}/errors`, { params: this.p(q) }); }
  deleteError(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/errors/${id}`); }
  clearErrors(): Observable<Row> { return this.http.delete<Row>(`${this.base}/errors`); }

  display(): Observable<Row> { return this.http.get<Row>(`${this.base}/display`); }

  savedFilters(scope: string): Observable<Row> { return this.http.get<Row>(`${this.base}/saved-filters`, { params: this.p({ scope }) }); }
  saveFilter(b: Row): Observable<Row> { return this.http.post<Row>(`${this.base}/saved-filters`, b); }
  toggleDefaultFilter(id: number): Observable<Row> { return this.http.post<Row>(`${this.base}/saved-filters/${id}/default`, {}); }
  deleteFilter(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/saved-filters/${id}`); }

  importTypes(): Observable<Row> { return this.http.get<Row>(`${this.base}/import/types`); }
  importTemplate(type: string): Observable<Blob> { return this.http.get(`${this.base}/import/${type}/template`, { responseType: 'blob' }); }
  importRun(type: string, file: File, dryRun: boolean): Observable<Row> {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('dry_run', dryRun ? '1' : '0');
    return this.http.post<Row>(`${this.base}/import/${type}`, fd);
  }

  settings(): Observable<Row> { return this.http.get<Row>(`${this.base}/settings`); }
  saveSettings(b: Row): Observable<Row> { return this.http.put<Row>(`${this.base}/settings`, b); }
}
