import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ContentItemRow, ContentPathRow, LibraryBookRow, LoanRow, MyLoans, ReservationRow,
  StudentItem, StudentItemDetail, StudentPath,
} from './content.models';

@Injectable({ providedIn: 'root' })
export class ContentService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/content`;

  private get<T>(path: string, params: Record<string, string | number> = {}): Observable<T> {
    return this.http.get<T>(`${this.base}/${path}`, { params: new HttpParams({ fromObject: params as any }) });
  }

  // ---------- محتوا (کارکنان) ----------
  items(params: Record<string, string | number> = {}): Observable<{ data: ContentItemRow[]; total: number; last_page: number; current_page: number }> {
    return this.get('items', params);
  }

  item(id: number): Observable<ContentItemRow> {
    return this.get(`items/${id}`);
  }

  createItem(body: unknown): Observable<ContentItemRow> {
    return this.http.post<ContentItemRow>(`${this.base}/items`, body);
  }

  updateItem(id: number, body: unknown): Observable<ContentItemRow> {
    return this.http.put<ContentItemRow>(`${this.base}/items/${id}`, body);
  }

  deleteItem(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/items/${id}`);
  }

  publishItem(id: number): Observable<{ is_published: boolean }> {
    return this.http.post<{ is_published: boolean }>(`${this.base}/items/${id}/publish`, {});
  }

  uploadFile(itemId: number, file: File): Observable<any> {
    const fd = new FormData();
    fd.append('file', file);

    return this.http.post(`${this.base}/items/${itemId}/files`, fd);
  }

  addLink(itemId: number, url: string, title: string | null): Observable<any> {
    return this.http.post(`${this.base}/items/${itemId}/links`, { url, title });
  }

  deleteFile(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/files/${id}`);
  }

  progressReport(itemId: number): Observable<any> {
    return this.get(`items/${itemId}/progress`);
  }

  // ---------- مسیرها ----------
  paths(): Observable<{ data: ContentPathRow[] }> {
    return this.get('paths');
  }

  createPath(body: unknown): Observable<ContentPathRow> {
    return this.http.post<ContentPathRow>(`${this.base}/paths`, body);
  }

  updatePath(id: number, body: unknown): Observable<ContentPathRow> {
    return this.http.put<ContentPathRow>(`${this.base}/paths/${id}`, body);
  }

  deletePath(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/paths/${id}`);
  }

  publishPath(id: number): Observable<{ is_published: boolean }> {
    return this.http.post<{ is_published: boolean }>(`${this.base}/paths/${id}/publish`, {});
  }

  // ---------- کتابخانه ----------
  books(params: Record<string, string | number> = {}): Observable<{ data: LibraryBookRow[]; total: number; last_page: number }> {
    return this.get('library-books', params);
  }

  createBook(body: unknown): Observable<LibraryBookRow> {
    return this.http.post<LibraryBookRow>(`${this.base}/library-books`, body);
  }

  updateBook(id: number, body: unknown): Observable<LibraryBookRow> {
    return this.http.put<LibraryBookRow>(`${this.base}/library-books/${id}`, body);
  }

  deleteBook(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/library-books/${id}`);
  }

  loans(params: Record<string, string | number> = {}): Observable<{ data: LoanRow[]; total: number; last_page: number }> {
    return this.get('loans', params);
  }

  borrow(body: unknown): Observable<LoanRow> {
    return this.http.post<LoanRow>(`${this.base}/loans`, body);
  }

  renew(id: number): Observable<LoanRow> {
    return this.http.post<LoanRow>(`${this.base}/loans/${id}/renew`, {});
  }

  giveBack(id: number, status: 'returned' | 'lost' = 'returned'): Observable<LoanRow> {
    return this.http.post<LoanRow>(`${this.base}/loans/${id}/return`, { status });
  }

  payFine(id: number): Observable<any> {
    return this.http.post(`${this.base}/loans/${id}/fine-paid`, {});
  }

  reservations(): Observable<{ data: ReservationRow[] }> {
    return this.get('reservations');
  }

  setReservation(id: number, status: string): Observable<any> {
    return this.http.post(`${this.base}/reservations/${id}`, { status });
  }

  catalog(params: Record<string, string | number> = {}): Observable<{ data: LibraryBookRow[] }> {
    return this.get('books', params);
  }

  // ---------- دانش‌آموز / والدین ----------
  myItems(params: Record<string, string | number> = {}): Observable<{ student: any; data: StudentItem[]; summary: { total: number; completed: number; in_progress: number } }> {
    return this.get('my/items', params);
  }

  myItem(id: number, studentId?: number | null): Observable<{ student: any; item: StudentItemDetail }> {
    return this.get(`my/items/${id}`, studentId ? { student_id: studentId } : {});
  }

  markProgress(id: number, body: { student_id?: number; percent?: number; seconds?: number; completed?: boolean }): Observable<any> {
    return this.http.post(`${this.base}/my/items/${id}/progress`, body);
  }

  myPaths(studentId?: number | null): Observable<{ student: any; data: StudentPath[] }> {
    return this.get('my/paths', studentId ? { student_id: studentId } : {});
  }

  myLoans(studentId?: number | null): Observable<MyLoans> {
    return this.get('my/loans', studentId ? { student_id: studentId } : {});
  }

  reserve(bookId: number, studentId?: number | null): Observable<any> {
    return this.http.post(`${this.base}/my/books/${bookId}/reserve`, { student_id: studentId ?? null });
  }

  /** لینک دانلود فایل (توکن در هدر توسط interceptor؛ در تگ a استفاده نمی‌شود) */
  download(fileId: number): Observable<Blob> {
    return this.http.get(`${this.base}/files/${fileId}/download`, { responseType: 'blob' });
  }

  subjects(): Observable<{ data: { id: number; name: string }[] }> {
    return this.http.get<{ data: { id: number; name: string }[] }>(`${environment.apiUrl}/structure/subjects`, { params: { all: 1 } });
  }

  gradesList(): Observable<{ data: { id: number; name: string }[] }> {
    return this.http.get<{ data: { id: number; name: string }[] }>(`${environment.apiUrl}/structure/grades`, { params: { all: 1 } });
  }

  classrooms(): Observable<{ data: { id: number; name: string }[] }> {
    return this.http.get<{ data: { id: number; name: string }[] }>(`${environment.apiUrl}/structure/classrooms`, { params: { all: 1 } });
  }

  students(): Observable<{ data: { id: number; full_name: string; student_code: string }[] }> {
    return this.http.get<{ data: { id: number; full_name: string; student_code: string }[] }>(`${environment.apiUrl}/students`, { params: { all: 1 } });
  }
}
