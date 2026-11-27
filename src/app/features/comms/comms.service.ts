import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Paginated } from '../../core/models';

@Injectable({ providedIn: 'root' })
export class CommsService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/comms`;

  private params(obj: Record<string, any>): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && v !== undefined && v !== '' && v !== false) p = p.set(k, v === true ? '1' : String(v));
    }
    return p;
  }

  // ---- صندوق پیام
  summary(): Observable<{ unread_broadcasts: number; needs_ack: number; unread_threads: number; open_tickets: number; open_surveys: number }> {
    return this.http.get<any>(`${this.base}/summary`);
  }
  inbox(params: Record<string, any>): Observable<Paginated<any>> {
    return this.http.get<Paginated<any>>(`${this.base}/inbox`, { params: this.params(params) });
  }
  markRead(id: number): Observable<any> {
    return this.http.post(`${this.base}/inbox/${id}/read`, {});
  }
  ack(id: number): Observable<any> {
    return this.http.post(`${this.base}/inbox/${id}/ack`, {});
  }

  // ---- گفتگو
  contacts(q: string): Observable<{ data: any[] }> {
    return this.http.get<any>(`${this.base}/contacts`, { params: this.params({ q }) });
  }
  threads(params: Record<string, any>): Observable<Paginated<any>> {
    return this.http.get<Paginated<any>>(`${this.base}/threads`, { params: this.params(params) });
  }
  thread(id: number): Observable<any> {
    return this.http.get<any>(`${this.base}/threads/${id}`);
  }
  createThread(body: unknown): Observable<{ thread: any; warning: string | null }> {
    return this.http.post<any>(`${this.base}/threads`, body);
  }
  reply(id: number, body: string): Observable<any> {
    return this.http.post<any>(`${this.base}/threads/${id}/messages`, { body });
  }

  // ---- ارسال و تاریخچه
  meta(): Observable<any> {
    return this.http.get<any>(`${this.base}/meta`);
  }
  roster(classroomId: number): Observable<{ data: { id: number; full_name: string }[] }> {
    return this.http.get<any>(`${this.base}/classrooms/${classroomId}/students`);
  }
  preview(audience: unknown): Observable<any> {
    return this.http.post<any>(`${this.base}/audience/preview`, { audience });
  }
  broadcasts(params: Record<string, any>): Observable<Paginated<any>> {
    return this.http.get<Paginated<any>>(`${this.base}/broadcasts`, { params: this.params(params) });
  }
  broadcast(id: number): Observable<any> {
    return this.http.get<any>(`${this.base}/broadcasts/${id}`);
  }
  createBroadcast(body: unknown): Observable<{ broadcast: any; recipients: number }> {
    return this.http.post<any>(`${this.base}/broadcasts`, body);
  }
  sendBroadcast(id: number): Observable<any> {
    return this.http.post<any>(`${this.base}/broadcasts/${id}/send`, {});
  }
  cancelBroadcast(id: number): Observable<any> {
    return this.http.post<any>(`${this.base}/broadcasts/${id}/cancel`, {});
  }

  // ---- قالب و تنظیمات
  templates(): Observable<{ data: any[]; placeholders: string[] }> {
    return this.http.get<any>(`${this.base}/templates`);
  }
  saveTemplate(id: number | null, body: unknown): Observable<any> {
    return id ? this.http.put(`${this.base}/templates/${id}`, body) : this.http.post(`${this.base}/templates`, body);
  }
  deleteTemplate(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/templates/${id}`);
  }
  settings(): Observable<any> {
    return this.http.get<any>(`${this.base}/settings`);
  }
  saveSettings(body: unknown): Observable<any> {
    return this.http.put<any>(`${this.base}/settings`, body);
  }

  // ---- تیکت
  tickets(params: Record<string, any>): Observable<Paginated<any>> {
    return this.http.get<Paginated<any>>(`${this.base}/tickets`, { params: this.params(params) });
  }
  ticket(id: number): Observable<any> {
    return this.http.get<any>(`${this.base}/tickets/${id}`);
  }
  createTicket(body: unknown): Observable<any> {
    return this.http.post<any>(`${this.base}/tickets`, body);
  }
  replyTicket(id: number, body: unknown): Observable<any> {
    return this.http.post<any>(`${this.base}/tickets/${id}/messages`, body);
  }
  updateTicket(id: number, body: unknown): Observable<any> {
    return this.http.put<any>(`${this.base}/tickets/${id}`, body);
  }

  // ---- نظرسنجی
  surveys(): Observable<{ data: any[] }> {
    return this.http.get<any>(`${this.base}/surveys`);
  }
  mySurveys(): Observable<{ data: any[] }> {
    return this.http.get<any>(`${this.base}/surveys/my`);
  }
  survey(id: number): Observable<any> {
    return this.http.get<any>(`${this.base}/surveys/${id}`);
  }
  createSurvey(body: unknown): Observable<any> {
    return this.http.post<any>(`${this.base}/surveys`, body);
  }
  openSurvey(id: number): Observable<any> {
    return this.http.post<any>(`${this.base}/surveys/${id}/open`, {});
  }
  closeSurvey(id: number): Observable<any> {
    return this.http.post<any>(`${this.base}/surveys/${id}/close`, {});
  }
  deleteSurvey(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/surveys/${id}`);
  }
  surveyResults(id: number): Observable<any> {
    return this.http.get<any>(`${this.base}/surveys/${id}/results`);
  }
  respond(id: number, answers: Record<string, unknown>): Observable<any> {
    return this.http.post<any>(`${this.base}/surveys/${id}/respond`, { answers });
  }

  // ---- جلسات ملاقات
  meetings(params: Record<string, any> = {}): Observable<{ data: any[]; available: any[] }> {
    return this.http.get<any>(`${this.base}/meetings`, { params: this.params(params) });
  }
  createSlots(body: unknown): Observable<{ created: number }> {
    return this.http.post<any>(`${this.base}/meetings/slots`, body);
  }
  bookMeeting(id: number, body: unknown): Observable<any> {
    return this.http.post<any>(`${this.base}/meetings/${id}/book`, body);
  }
  cancelMeeting(id: number): Observable<any> {
    return this.http.post<any>(`${this.base}/meetings/${id}/cancel`, {});
  }
  saveMinutes(id: number, body: unknown): Observable<any> {
    return this.http.post<any>(`${this.base}/meetings/${id}/minutes`, body);
  }
  deleteMeeting(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/meetings/${id}`);
  }
}
