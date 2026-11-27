import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Paginated } from '../../core/models';
import { Exam, ReportCardData, Scheme } from './grades.models';

@Injectable({ providedIn: 'root' })
export class GradesService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/grades`;

  private params(obj: Record<string, any>): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    }
    return p;
  }

  // تنظیمات
  assessmentTypes(): Observable<{ data: any[] }> {
    return this.http.get<{ data: any[] }>(`${this.base}/assessment-types`, { params: { all: 1 } });
  }

  createDefaultTypes(): Observable<{ data: any[] }> {
    return this.http.post<{ data: any[] }>(`${this.base}/assessment-types/defaults`, {});
  }

  schemes(): Observable<{ data: any[] }> {
    return this.http.get<{ data: any[] }>(`${this.base}/schemes`);
  }

  saveScheme(id: number | null, body: unknown): Observable<any> {
    return id ? this.http.put(`${this.base}/schemes/${id}`, body) : this.http.post(`${this.base}/schemes`, body);
  }

  deleteScheme(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/schemes/${id}`);
  }

  template(): Observable<ReportCardData['template']> {
    return this.http.get<ReportCardData['template']>(`${this.base}/template`);
  }

  saveTemplate(body: unknown): Observable<ReportCardData['template']> {
    return this.http.put<ReportCardData['template']>(`${this.base}/template`, body);
  }

  // آزمون‌ها
  meta(): Observable<{
    is_manager: boolean;
    academic_year: { id: number; title: string } | null;
    types: any[];
    terms: { id: number; title: string; academic_year?: { title: string; is_current: boolean } }[];
    assignments: { classroom_id: number; subject_id: number; classroom?: { id: number; name: string }; subject?: { id: number; name: string } }[];
  }> {
    return this.http.get<any>(`${this.base}/exams/meta`);
  }

  exams(params: Record<string, any>): Observable<Paginated<Exam>> {
    return this.http.get<Paginated<Exam>>(`${this.base}/exams`, { params: this.params(params) });
  }

  exam(id: number): Observable<{ exam: Exam; scheme: Scheme; rows: any[]; changes: any[] }> {
    return this.http.get<any>(`${this.base}/exams/${id}`);
  }

  createExam(body: unknown): Observable<Exam> {
    return this.http.post<Exam>(`${this.base}/exams`, body);
  }

  updateExam(id: number, body: unknown): Observable<Exam> {
    return this.http.put<Exam>(`${this.base}/exams/${id}`, body);
  }

  deleteExam(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/exams/${id}`);
  }

  saveScores(id: number, rows: unknown[], reason: string | null): Observable<{ saved: number }> {
    return this.http.put<{ saved: number }>(`${this.base}/exams/${id}/scores`, { rows, reason });
  }

  examAction(id: number, action: 'submit' | 'approve', body: unknown = {}): Observable<Exam> {
    return this.http.post<Exam>(`${this.base}/exams/${id}/${action}`, body);
  }

  returnExam(id: number, note: string): Observable<Exam> {
    return this.http.post<Exam>(`${this.base}/exams/${id}/return`, { note });
  }

  // تحلیل‌ها
  progress(studentId: number): Observable<any> {
    return this.http.get(`${this.base}/students/${studentId}/progress`);
  }

  classStats(params: Record<string, any>): Observable<any> {
    return this.http.get(`${this.base}/class-stats`, { params: this.params(params) });
  }

  alerts(classroomId: number, dropPercent: number): Observable<{ decline: any[]; makeups: any[] }> {
    return this.http.get<any>(`${this.base}/alerts`, { params: { classroom_id: classroomId, drop_percent: dropPercent } });
  }

  // تشویق
  rewards(studentId: number): Observable<{ data: any[]; total_points: number }> {
    return this.http.get<any>(`${this.base}/students/${studentId}/rewards`);
  }

  addReward(studentId: number, body: unknown): Observable<any> {
    return this.http.post(`${this.base}/students/${studentId}/rewards`, body);
  }

  deleteReward(studentId: number, id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/students/${studentId}/rewards/${id}`);
  }

  // اعتراض
  objections(status = ''): Observable<{ data: any[] }> {
    return this.http.get<{ data: any[] }>(`${this.base}/objections`, { params: this.params({ status }) });
  }

  createObjection(body: unknown): Observable<any> {
    return this.http.post(`${this.base}/objections`, body);
  }

  decideObjection(id: number, body: unknown): Observable<any> {
    return this.http.post(`${this.base}/objections/${id}/decide`, body);
  }

  // کارنامه
  previewCard(studentId: number, termId: number, kind: string): Observable<ReportCardData> {
    return this.http.get<ReportCardData>(`${this.base}/report-cards/preview`, { params: { student_id: studentId, term_id: termId, kind } });
  }

  issueCard(studentId: number, termId: number, kind: string): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.base}/report-cards`, { student_id: studentId, term_id: termId, kind });
  }

  issueClass(classroomId: number, termId: number, kind: string): Observable<{ issued: number }> {
    return this.http.post<{ issued: number }>(`${this.base}/report-cards/issue-class`, { classroom_id: classroomId, term_id: termId, kind });
  }

  cards(params: Record<string, any>): Observable<{ data: any[] }> {
    return this.http.get<{ data: any[] }>(`${this.base}/report-cards`, { params: this.params(params) });
  }

  card(id: number): Observable<{ id: number; version: number; issued_at: string; data: ReportCardData }> {
    return this.http.get<any>(`${this.base}/report-cards/${id}`);
  }

  shares(id: number): Observable<{ data: any[] }> {
    return this.http.get<{ data: any[] }>(`${this.base}/report-cards/${id}/shares`);
  }

  share(id: number, days: number): Observable<{ id: number; token: string; expires_at: string }> {
    return this.http.post<any>(`${this.base}/report-cards/${id}/share`, { days });
  }

  revokeShare(id: number, shareId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/report-cards/${id}/shares/${shareId}`);
  }

  publicCard(token: string): Observable<{ data: ReportCardData; expires_at: string }> {
    return this.http.get<any>(`${environment.apiUrl}/public/report-cards/${token}`);
  }
}
