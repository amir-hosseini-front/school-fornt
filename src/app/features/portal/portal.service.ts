import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AttendancePayload,
  CampRow,
  ConsentRow,
  GradesPayload,
  HistoryPayload,
  Overview,
  PortalRequestRow,
  PortalStudent,
  PrefsPayload,
  TasksPayload,
} from './portal.models';

/** ارتباط با API ماژول پنل (دانش‌آموز، والدین و مدیر) */
@Injectable({ providedIn: 'root' })
export class PortalService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/portal`;

  private get<T>(path: string, params: Record<string, string | number> = {}): Observable<T> {
    return this.http.get<T>(`${this.base}/${path}`, { params: new HttpParams({ fromObject: params as any }) });
  }

  students(): Observable<{ data: PortalStudent[] }> {
    return this.get('students');
  }

  overview(studentId?: number | null): Observable<Overview> {
    return this.get('overview', studentId ? { student_id: studentId } : {});
  }

  grades(studentId: number): Observable<GradesPayload> {
    return this.get(`students/${studentId}/grades`);
  }

  attendance(studentId: number, from?: string, to?: string): Observable<AttendancePayload> {
    const params: Record<string, string> = {};
    if (from) params['from'] = from;
    if (to) params['to'] = to;

    return this.get(`students/${studentId}/attendance`, params);
  }

  tasks(studentId: number): Observable<TasksPayload> {
    return this.get(`students/${studentId}/tasks`);
  }

  extracurricular(studentId: number): Observable<{ student: PortalStudent; classrooms: any[]; main_classroom: string | null }> {
    return this.get(`students/${studentId}/extracurricular`);
  }

  absenceRequest(studentId: number, body: { from_date: string; to_date: string; reason: string }): Observable<any> {
    return this.http.post(`${this.base}/students/${studentId}/absence-requests`, body);
  }

  // ---------- درخواست‌ها ----------
  requests(): Observable<PortalRequestRow[]> {
    return this.get('requests');
  }

  createRequest(body: Record<string, unknown>): Observable<PortalRequestRow> {
    return this.http.post<PortalRequestRow>(`${this.base}/requests`, body);
  }

  cancelRequest(id: number): Observable<any> {
    return this.http.post(`${this.base}/requests/${id}/cancel`, {});
  }

  allRequests(params: Record<string, string> = {}): Observable<{ data: PortalRequestRow[]; total: number; last_page: number }> {
    return this.get('requests/all', params);
  }

  decideRequest(id: number, body: { decision: 'approved' | 'rejected'; note?: string | null }): Observable<PortalRequestRow> {
    return this.http.post<PortalRequestRow>(`${this.base}/requests/${id}/decide`, body);
  }

  // ---------- اردوها ----------
  camps(): Observable<{ data: CampRow[] }> {
    return this.get('camps');
  }

  createCamp(body: Record<string, unknown>): Observable<CampRow> {
    return this.http.post<CampRow>(`${this.base}/camps`, body);
  }

  updateCamp(id: number, body: Record<string, unknown>): Observable<CampRow> {
    return this.http.put<CampRow>(`${this.base}/camps/${id}`, body);
  }

  deleteCamp(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/camps/${id}`);
  }

  publishCamp(id: number): Observable<any> {
    return this.http.post(`${this.base}/camps/${id}/publish`, {});
  }

  closeCamp(id: number): Observable<any> {
    return this.http.post(`${this.base}/camps/${id}/close`, {});
  }

  campConsents(id: number): Observable<{ camp: CampRow; students: ConsentRow[]; summary: { total: number; approved: number; rejected: number } }> {
    return this.get(`camps/${id}/consents`);
  }

  consent(campId: number, body: { student_id: number; decision: 'approved' | 'rejected'; signed_name: string; note?: string; agree: boolean }): Observable<any> {
    return this.http.post(`${this.base}/camps/${campId}/consent`, body);
  }

  // ---------- تنظیمات اعلان و سوابق ----------
  prefs(studentId?: number | null): Observable<PrefsPayload> {
    return this.get('notification-settings', studentId ? { student_id: studentId } : {});
  }

  savePrefs(items: Record<string, { inapp: boolean; sms: boolean; email: boolean }>, studentId?: number | null): Observable<any> {
    return this.http.put(`${this.base}/notification-settings`, { items, student_id: studentId ?? null });
  }

  history(params: Record<string, string> = {}): Observable<HistoryPayload> {
    return this.get('history', params);
  }

  classrooms(): Observable<{ data: { id: number; name: string }[] }> {
    return this.http.get<{ data: { id: number; name: string }[] }>(`${environment.apiUrl}/structure/classrooms`, { params: { all: 1 } });
  }

  gradesList(): Observable<{ data: { id: number; name: string }[] }> {
    return this.http.get<{ data: { id: number; name: string }[] }>(`${environment.apiUrl}/structure/grades`, { params: { all: 1 } });
  }
}
