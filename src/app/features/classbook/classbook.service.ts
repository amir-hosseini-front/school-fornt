import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Paginated } from '../../core/models';
import { Activity, Attachment, ClassSession, MyContext, Roster, StudentNote } from './classbook.models';

@Injectable({ providedIn: 'root' })
export class ClassbookService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/classbook`;

  private params(obj: Record<string, any>): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    }
    return p;
  }

  me(): Observable<MyContext> {
    return this.http.get<MyContext>(`${this.base}/me`);
  }

  roster(classroomId: number): Observable<{ data: Roster[] }> {
    return this.http.get<{ data: Roster[] }>(`${this.base}/classrooms/${classroomId}/students`);
  }

  // جلسات
  sessions(params: Record<string, any>): Observable<Paginated<ClassSession>> {
    return this.http.get<Paginated<ClassSession>>(`${this.base}/sessions`, { params: this.params(params) });
  }

  session(id: number): Observable<ClassSession> {
    return this.http.get<ClassSession>(`${this.base}/sessions/${id}`);
  }

  createSession(body: unknown): Observable<ClassSession> {
    return this.http.post<ClassSession>(`${this.base}/sessions`, body);
  }

  updateSession(id: number, body: unknown): Observable<ClassSession> {
    return this.http.put<ClassSession>(`${this.base}/sessions/${id}`, body);
  }

  deleteSession(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/sessions/${id}`);
  }

  // سرفصل‌های برنامه مصوب
  curriculum(params: Record<string, any>): Observable<{ data: { id: number; title: string }[] }> {
    return this.http.get<{ data: { id: number; title: string }[] }>(`${this.base}/curriculum`, { params: this.params({ ...params, all: 1 }) });
  }

  // یادداشت‌ها
  notes(studentId: number): Observable<{ data: StudentNote[] }> {
    return this.http.get<{ data: StudentNote[] }>(`${this.base}/students/${studentId}/notes`);
  }

  addNote(studentId: number, body: unknown): Observable<StudentNote> {
    return this.http.post<StudentNote>(`${this.base}/students/${studentId}/notes`, body);
  }

  deleteNote(studentId: number, noteId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/students/${studentId}/notes/${noteId}`);
  }

  // فعالیت‌ها
  addActivity(body: unknown): Observable<Activity> {
    return this.http.post<Activity>(`${this.base}/activities`, body);
  }

  deleteActivity(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/activities/${id}`);
  }

  // پیوست‌ها
  attachments(type: 'session' | 'activity', id: number): Observable<{ data: Attachment[] }> {
    return this.http.get<{ data: Attachment[] }>(`${this.base}/attachments`, { params: this.params({ type, id }) });
  }

  upload(type: 'session' | 'activity', id: number, file: File): Observable<Attachment> {
    const form = new FormData();
    form.append('attachable_type', type);
    form.append('attachable_id', String(id));
    form.append('file', file);
    return this.http.post<Attachment>(`${this.base}/attachments`, form);
  }

  download(id: number): Observable<Blob> {
    return this.http.get(`${this.base}/attachments/${id}/download`, { responseType: 'blob' });
  }

  deleteAttachment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/attachments/${id}`);
  }

  // گزارش‌ها
  sessionsReport(params: Record<string, any>): Observable<{
    totals: { held: number; not_held: number };
    by_staff: { staff_id: number; staff_name: string; held: number; not_held: number }[];
    not_held: { id: number; date: string; classroom: string; subject: string; staff_name: string; reason: string }[];
  }> {
    return this.http.get<any>(`${this.base}/reports/sessions`, { params: this.params(params) });
  }

  progress(classroomId: number, subjectId: number): Observable<{
    items: { id: number; title: string; covered: boolean; covered_on: string | null }[];
    planned: number;
    covered: number;
    sessions_held: number;
    sessions_not_held: number;
    off_plan: number;
  }> {
    return this.http.get<any>(`${this.base}/reports/progress`, { params: { classroom_id: classroomId, subject_id: subjectId } });
  }
}
