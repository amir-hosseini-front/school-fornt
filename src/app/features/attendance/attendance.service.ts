import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Paginated } from '../../core/models';
import { AbsenceRequest, AttAttachment, AttendanceRecord } from './attendance.models';

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/attendance`;

  private params(obj: Record<string, any>): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    }
    return p;
  }

  classrooms(): Observable<{ data: { id: number; name: string; grade?: { name: string }; academic_year?: { title: string; is_current: boolean } }[] }> {
    return this.http.get<any>(`${this.base}/students/classrooms`);
  }

  studentSheet(classroomId: number, date: string): Observable<any> {
    return this.http.get(`${this.base}/students/sheet`, { params: { classroom_id: classroomId, date } });
  }

  saveStudentSheet(body: unknown): Observable<{ saved: number; notifications: number }> {
    return this.http.put<{ saved: number; notifications: number }>(`${this.base}/students/sheet`, body);
  }

  staffSheet(date: string): Observable<any> {
    return this.http.get(`${this.base}/staff/sheet`, { params: { date } });
  }

  saveStaffSheet(body: unknown): Observable<{ saved: number }> {
    return this.http.put<{ saved: number }>(`${this.base}/staff/sheet`, body);
  }

  history(studentId: number): Observable<{
    summary: { days: number; present: number; late: number; excused: number; unexcused: number; early_leave: number; percent: number | null };
    records: AttendanceRecord[];
    requests: AbsenceRequest[];
  }> {
    return this.http.get<any>(`${this.base}/students/${studentId}/history`);
  }

  // درخواست‌های موجه‌سازی
  requests(params: Record<string, any>): Observable<Paginated<AbsenceRequest>> {
    return this.http.get<Paginated<AbsenceRequest>>(`${this.base}/requests`, { params: this.params(params) });
  }

  createRequest(body: unknown): Observable<AbsenceRequest> {
    return this.http.post<AbsenceRequest>(`${this.base}/requests`, body);
  }

  deleteRequest(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/requests/${id}`);
  }

  // مدارک
  attachments(type: 'record' | 'request', id: number): Observable<{ data: AttAttachment[] }> {
    return this.http.get<{ data: AttAttachment[] }>(`${this.base}/attachments`, { params: { type, id } });
  }

  upload(type: 'record' | 'request', id: number, file: File): Observable<AttAttachment> {
    const form = new FormData();
    form.append('attachable_type', type);
    form.append('attachable_id', String(id));
    form.append('file', file);
    return this.http.post<AttAttachment>(`${this.base}/attachments`, form);
  }

  download(id: number): Observable<Blob> {
    return this.http.get(`${this.base}/attachments/${id}/download`, { responseType: 'blob' });
  }

  deleteAttachment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/attachments/${id}`);
  }

  // گزارش‌ها
  report(kind: 'students' | 'classes' | 'staff' | 'periods', params: Record<string, any>): Observable<{ data: any[] }> {
    return this.http.get<{ data: any[] }>(`${this.base}/reports/${kind}`, { params: this.params(params) });
  }

  alerts(params: Record<string, any>): Observable<{ params: Record<string, number>; data: any[] }> {
    return this.http.get<any>(`${this.base}/alerts`, { params: this.params(params) });
  }

  // کلاس‌های فوق‌برنامه
  extracurricular(): Observable<{ data: any[] }> {
    return this.http.get<{ data: any[] }>(`${this.base}/extracurricular`);
  }

  members(classroomId: number): Observable<{ data: any[] }> {
    return this.http.get<{ data: any[] }>(`${this.base}/extracurricular/${classroomId}/members`);
  }

  syncMembers(classroomId: number, studentIds: number[]): Observable<{ data: any[] }> {
    return this.http.put<{ data: any[] }>(`${this.base}/extracurricular/${classroomId}/members`, { student_ids: studentIds });
  }

  notifications(params: Record<string, any>): Observable<Paginated<any>> {
    return this.http.get<Paginated<any>>(`${this.base}/notifications`, { params: this.params(params) });
  }
}
