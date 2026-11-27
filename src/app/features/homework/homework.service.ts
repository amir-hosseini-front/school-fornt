import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Paginated } from '../../core/models';
import { Homework, HwFile, MyItem } from './homework.models';

@Injectable({ providedIn: 'root' })
export class HomeworkService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/homework`;

  private params(obj: Record<string, any>): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    }
    return p;
  }

  // معلم
  meta(): Observable<{
    is_manager: boolean;
    academic_year: { id: number; title: string } | null;
    assignments: { classroom_id: number; subject_id: number; classroom?: { id: number; name: string }; subject?: { id: number; name: string } }[];
  }> {
    return this.http.get<any>(`${this.base}/meta`);
  }

  roster(classroomId: number): Observable<{ data: { id: number; full_name: string; student_code: string }[] }> {
    return this.http.get<any>(`${this.base}/classrooms/${classroomId}/students`);
  }

  list(params: Record<string, any>): Observable<Paginated<Homework>> {
    return this.http.get<Paginated<Homework>>(this.base, { params: this.params(params) });
  }

  get(id: number): Observable<{ homework: Homework; files: HwFile[]; rows: any[] }> {
    return this.http.get<any>(`${this.base}/${id}`);
  }

  create(body: unknown): Observable<{ id: number; count: number }> {
    return this.http.post<{ id: number; count: number }>(this.base, body);
  }

  update(id: number, body: unknown): Observable<Homework> {
    return this.http.put<Homework>(`${this.base}/${id}`, body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  grade(submissionId: number, body: unknown): Observable<any> {
    return this.http.put(`${this.base}/submissions/${submissionId}`, body);
  }

  submissionFiles(submissionId: number): Observable<{ data: HwFile[] }> {
    return this.http.get<{ data: HwFile[] }>(`${this.base}/submissions/${submissionId}/files`);
  }

  extend(id: number, body: unknown): Observable<any> {
    return this.http.post(`${this.base}/${id}/extensions`, body);
  }

  similarity(id: number, threshold: number): Observable<{ checked: number; pairs: { a: string; b: string; score: number }[] }> {
    return this.http.get<any>(`${this.base}/${id}/similarity`, { params: { threshold } });
  }

  completion(params: Record<string, any>): Observable<{ homework_count: number; data: any[] }> {
    return this.http.get<any>(`${this.base}/reports/completion`, { params: this.params(params) });
  }

  // فایل‌ها
  uploadHomeworkFile(id: number, file: File): Observable<HwFile> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<HwFile>(`${this.base}/${id}/files`, form);
  }

  download(fileId: number): Observable<Blob> {
    return this.http.get(`${this.base}/files/${fileId}/download`, { responseType: 'blob' });
  }

  deleteFile(fileId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/files/${fileId}`);
  }

  // دانش‌آموز
  myList(params: Record<string, any> = {}): Observable<{ data: MyItem[]; summary: { pending: number; total: number } }> {
    return this.http.get<any>(`${this.base}/my`, { params: this.params(params) });
  }

  myGet(id: number): Observable<any> {
    return this.http.get<any>(`${this.base}/my/${id}`);
  }

  mySubmit(id: number, body: unknown): Observable<any> {
    return this.http.post<any>(`${this.base}/my/${id}/submit`, body);
  }

  myUpload(id: number, file: File): Observable<HwFile> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<HwFile>(`${this.base}/my/${id}/files`, form);
  }

  /** ذخیره Blob به‌صورت فایل دانلودی */
  static save(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }
}
