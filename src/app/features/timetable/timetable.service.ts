import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DaySummary, DayView, Period, Slot, ViewPayload } from './timetable.models';

@Injectable({ providedIn: 'root' })
export class TimetableService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/timetable`;

  private params(obj: Record<string, any>): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && v !== undefined && v !== '' && v !== false) p = p.set(k, v === true ? '1' : String(v));
    }
    return p;
  }

  meta(): Observable<{
    is_manager: boolean;
    academic_year: { id: number; title: string } | null;
    periods: Period[];
    classrooms: { id: number; name: string; grade_id: number; type: string }[];
    staff: { id: number; full_name: string }[];
    own_staff_id: number | null;
  }> {
    return this.http.get<any>(`${this.base}/meta`);
  }

  // ---- زنگ‌ها
  periods(): Observable<{ data: Period[] }> {
    return this.http.get<any>(`${this.base}/periods`);
  }
  createPeriod(body: unknown): Observable<Period> {
    return this.http.post<Period>(`${this.base}/periods`, body);
  }
  updatePeriod(id: number, body: unknown): Observable<Period> {
    return this.http.put<Period>(`${this.base}/periods/${id}`, body);
  }
  deletePeriod(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/periods/${id}`);
  }

  // ---- برنامه هفتگی
  classroom(id: number): Observable<{
    classroom: { id: number; name: string };
    periods: Period[];
    slots: Slot[];
    assignments: { subject_id: number; subject: string | null; staff_id: number; staff: string | null; weekly_hours: number; placed: number }[];
  }> {
    return this.http.get<any>(`${this.base}/classrooms/${id}`);
  }
  createSlot(body: unknown): Observable<{ slot: Slot; warnings: string[] }> {
    return this.http.post<any>(`${this.base}/slots`, body);
  }
  updateSlot(id: number, body: unknown): Observable<{ slot: Slot; warnings: string[] }> {
    return this.http.put<any>(`${this.base}/slots/${id}`, body);
  }
  deleteSlot(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/slots/${id}`);
  }
  copyClassroom(id: number, targetIds: number[]): Observable<{ copied: number; skipped_classrooms: string[] }> {
    return this.http.post<any>(`${this.base}/classrooms/${id}/copy`, { target_ids: targetIds });
  }

  // ---- نمایش برنامه واقعی
  view(scope: 'classroom' | 'staff' | 'school', id: number | null, from: string, to: string): Observable<ViewPayload> {
    return this.http.get<ViewPayload>(`${this.base}/view`, { params: this.params({ scope, id, from, to }) });
  }
  viewSummary(scope: 'classroom' | 'staff' | 'school', id: number | null, from: string, to: string): Observable<ViewPayload<DaySummary>> {
    return this.http.get<ViewPayload<DaySummary>>(`${this.base}/view`, { params: this.params({ scope, id, from, to, summary: true }) });
  }
  my(from: string, to: string): Observable<ViewPayload> {
    return this.http.get<ViewPayload>(`${this.base}/my`, { params: this.params({ from, to }) });
  }
  mySummary(from: string, to: string): Observable<ViewPayload<DaySummary>> {
    return this.http.get<ViewPayload<DaySummary>>(`${this.base}/my`, { params: this.params({ from, to, summary: true }) });
  }

  // ---- تغییرات اضطراری
  changes(from: string, to: string): Observable<{ data: any[] }> {
    return this.http.get<any>(`${this.base}/changes`, { params: this.params({ from, to }) });
  }
  saveChange(body: unknown): Observable<{ change: any; queued_notifications: number }> {
    return this.http.post<any>(`${this.base}/changes`, body);
  }
  deleteChange(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/changes/${id}`);
  }

  // ---- تعطیلات
  holidays(from?: string, to?: string): Observable<{ data: any[] }> {
    return this.http.get<any>(`${this.base}/holidays`, { params: this.params({ from, to }) });
  }
  createHoliday(body: unknown): Observable<any> {
    return this.http.post<any>(`${this.base}/holidays`, body);
  }
  bulkHolidays(items: unknown[]): Observable<{ added: number }> {
    return this.http.post<any>(`${this.base}/holidays/bulk`, { items });
  }
  deleteHoliday(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/holidays/${id}`);
  }

  // ---- رویدادها
  events(from: string, to: string, type?: string): Observable<{ data: any[] }> {
    return this.http.get<any>(`${this.base}/events`, { params: this.params({ from, to, type }) });
  }
  createEvent(body: unknown): Observable<{ event: any; warnings: string[]; queued_notifications: number }> {
    return this.http.post<any>(`${this.base}/events`, body);
  }
  updateEvent(id: number, body: unknown): Observable<{ event: any; warnings: string[]; queued_notifications: number }> {
    return this.http.put<any>(`${this.base}/events/${id}`, body);
  }
  deleteEvent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/events/${id}`);
  }

  // ---- برنامه مطالعه
  studyItems(from: string, to: string): Observable<{ data: any[] }> {
    return this.http.get<any>(`${this.base}/study`, { params: this.params({ from, to }) });
  }
  createStudy(body: unknown): Observable<any> {
    return this.http.post<any>(`${this.base}/study`, body);
  }
  updateStudy(id: number, body: unknown): Observable<any> {
    return this.http.put<any>(`${this.base}/study/${id}`, body);
  }
  deleteStudy(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/study/${id}`);
  }
  suggestions(): Observable<{ suggestions: any[]; unplaced: { title: string; reason: string; missing_blocks: number }[]; block_minutes: number }> {
    return this.http.get<any>(`${this.base}/study/suggestions`);
  }
}

export type { DayView };
