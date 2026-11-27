import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Paginated } from '../../core/models';
import { AuditEntry, Guardian, Enrollment, Student } from './student.models';

export interface ImportResult {
  created: number;
  failed: { line: number; errors: string[] }[];
}

@Injectable({ providedIn: 'root' })
export class StudentService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/students`;

  private params(obj: Record<string, any>): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    }
    return p;
  }

  list(params: Record<string, any>): Observable<Paginated<Student>> {
    return this.http.get<Paginated<Student>>(this.base, { params: this.params(params) });
  }

  get(id: number): Observable<Student> {
    return this.http.get<Student>(`${this.base}/${id}`);
  }

  create(body: unknown): Observable<Student> {
    return this.http.post<Student>(this.base, body);
  }

  update(id: number, body: unknown): Observable<Student> {
    return this.http.put<Student>(`${this.base}/${id}`, body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  uploadPhoto(id: number, file: File): Observable<Student> {
    const form = new FormData();
    form.append('photo', file);
    return this.http.post<Student>(`${this.base}/${id}/photo`, form);
  }

  bulk(body: { ids: number[]; action: 'set_status' | 'set_classroom'; status?: string; classroom_id?: number }) {
    return this.http.post<{ updated: number }>(`${this.base}/bulk`, body);
  }

  history(id: number): Observable<{ data: AuditEntry[] }> {
    return this.http.get<{ data: AuditEntry[] }>(`${this.base}/${id}/history`);
  }

  attachGuardian(id: number, body: unknown): Observable<Guardian[]> {
    return this.http.post<Guardian[]>(`${this.base}/${id}/guardians`, body);
  }

  updateGuardian(id: number, guardianId: number, body: unknown): Observable<Guardian[]> {
    return this.http.put<Guardian[]>(`${this.base}/${id}/guardians/${guardianId}`, body);
  }

  detachGuardian(id: number, guardianId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}/guardians/${guardianId}`);
  }

  addEnrollment(id: number, body: unknown): Observable<Enrollment[]> {
    return this.http.post<Enrollment[]>(`${this.base}/${id}/enrollments`, body);
  }

  deleteEnrollment(id: number, enrollmentId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}/enrollments/${enrollmentId}`);
  }

  syncSubjects(id: number, academicYearId: number, subjectIds: number[]) {
    return this.http.put<{ subject_ids: number[] }>(`${this.base}/${id}/subjects`, {
      academic_year_id: academicYearId,
      subject_ids: subjectIds,
    });
  }

  medical(id: number): Observable<Record<string, any>> {
    return this.http.get<Record<string, any>>(`${this.base}/${id}/medical`);
  }

  saveMedical(id: number, body: unknown): Observable<Record<string, any>> {
    return this.http.put<Record<string, any>>(`${this.base}/${id}/medical`, body);
  }

  importCsv(file: File): Observable<ImportResult> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<ImportResult>(`${this.base}/import`, form);
  }

  template(): Observable<Blob> {
    return this.http.get(`${this.base}/import-template`, { responseType: 'blob' });
  }

  exportCsv(params: Record<string, any>): Observable<Blob> {
    return this.http.get(`${this.base}/export`, { params: this.params(params), responseType: 'blob' });
  }

  /** ذخیره Blob به‌صورت فایل دانلودی */
  static download(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
