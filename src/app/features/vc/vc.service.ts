import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Paginated } from '../../core/models';

export const STATUS_LABELS: Record<string, string> = { scheduled: 'برنامه‌ریزی‌شده', live: 'در حال برگزاری', ended: 'پایان‌یافته', cancelled: 'لغو شده' };
export const ACCESS_LABELS: Record<string, string> = { class: 'همه دانش‌آموزان کلاس', absent: 'فقط دانش‌آموزان غایب', teacher: 'فقط معلم' };

export function extractError(e: any, fallback: string): string {
  const errors = e?.error?.errors;
  if (errors) {
    const first = Object.values(errors)[0] as string[];
    if (first?.[0]) return first[0];
  }
  return e?.error?.message || fallback;
}

@Injectable({ providedIn: 'root' })
export class VcService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/vc`;

  private params(o: Record<string, any>): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(o)) if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    return p;
  }

  meta(): Observable<any> { return this.http.get<any>(`${this.base}/meta`); }
  sessions(params: Record<string, any>): Observable<Paginated<any>> { return this.http.get<Paginated<any>>(`${this.base}/sessions`, { params: this.params(params) }); }
  session(id: number): Observable<any> { return this.http.get<any>(`${this.base}/sessions/${id}`); }
  createSession(body: unknown): Observable<any> { return this.http.post<any>(`${this.base}/sessions`, body); }
  updateSession(id: number, body: unknown): Observable<any> { return this.http.put<any>(`${this.base}/sessions/${id}`, body); }
  deleteSession(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/sessions/${id}`); }
  action(id: number, name: 'start' | 'end' | 'cancel' | 'notify'): Observable<any> { return this.http.post<any>(`${this.base}/sessions/${id}/${name}`, {}); }
  join(id: number): Observable<{ provider: string; url: string; url_low: string; status: string }> { return this.http.post<any>(`${this.base}/sessions/${id}/join`, {}); }
  ping(id: number): Observable<{ ok: boolean; status: string }> { return this.http.post<any>(`${this.base}/sessions/${id}/ping`, {}); }
  participants(id: number): Observable<any> { return this.http.get<any>(`${this.base}/sessions/${id}/participants`); }

  messages(id: number, after: number): Observable<any> { return this.http.get<any>(`${this.base}/sessions/${id}/messages`, { params: this.params({ after }) }); }
  postMessage(id: number, kind: 'chat' | 'question', body: string): Observable<any> { return this.http.post<any>(`${this.base}/sessions/${id}/messages`, { kind, body }); }
  answer(messageId: number, answer: string): Observable<any> { return this.http.post<any>(`${this.base}/messages/${messageId}/answer`, { answer }); }

  polls(id: number): Observable<{ data: any[] }> { return this.http.get<any>(`${this.base}/sessions/${id}/polls`); }
  createPoll(id: number, body: unknown): Observable<any> { return this.http.post<any>(`${this.base}/sessions/${id}/polls`, body); }
  vote(pollId: number, option: number): Observable<any> { return this.http.post<any>(`${this.base}/polls/${pollId}/vote`, { option }); }
  closePoll(pollId: number): Observable<any> { return this.http.post<any>(`${this.base}/polls/${pollId}/close`, {}); }

  board(id: number, version: number, after: number): Observable<any> { return this.http.get<any>(`${this.base}/sessions/${id}/board`, { params: this.params({ version, after }) }); }
  stroke(id: number, data: unknown): Observable<any> { return this.http.post<any>(`${this.base}/sessions/${id}/board/strokes`, { data }); }
  clearBoard(id: number): Observable<any> { return this.http.post<any>(`${this.base}/sessions/${id}/board/clear`, {}); }

  files(id: number): Observable<{ data: any[] }> { return this.http.get<any>(`${this.base}/sessions/${id}/files`); }
  uploadFile(id: number, file: File): Observable<any> { const f = new FormData(); f.append('file', file); return this.http.post<any>(`${this.base}/sessions/${id}/files`, f); }
  fileBlob(fileId: number): Observable<Blob> { return this.http.get(`${this.base}/files/${fileId}/download`, { responseType: 'blob' }); }
  deleteFile(fileId: number): Observable<void> { return this.http.delete<void>(`${this.base}/files/${fileId}`); }

  recordings(params: Record<string, any> = {}): Observable<{ is_host: boolean; data: any[] }> { return this.http.get<any>(`${this.base}/recordings`, { params: this.params(params) }); }
  createRecording(sessionId: number, form: FormData): Observable<any> { return this.http.post<any>(`${this.base}/sessions/${sessionId}/recordings`, form); }
  updateRecording(id: number, body: unknown): Observable<any> { return this.http.put<any>(`${this.base}/recordings/${id}`, body); }
  deleteRecording(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/recordings/${id}`); }
  play(id: number): Observable<{ kind: 'file' | 'link'; url: string; mime?: string }> { return this.http.post<any>(`${this.base}/recordings/${id}/play`, {}); }
}
