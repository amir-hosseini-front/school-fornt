import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Paginated } from '../../core/models';
import { AuditEntry } from '../students/student.models';
import { Account, Assignment, Evaluation, Meeting, Staff } from './staff.models';

@Injectable({ providedIn: 'root' })
export class StaffService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/staff`;
  private leavesBase = `${environment.apiUrl}/staff-leaves`;

  private params(obj: Record<string, any>): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    }
    return p;
  }

  list(params: Record<string, any>): Observable<Paginated<Staff>> {
    return this.http.get<Paginated<Staff>>(this.base, { params: this.params(params) });
  }

  get(id: number): Observable<Staff> {
    return this.http.get<Staff>(`${this.base}/${id}`);
  }

  create(body: unknown): Observable<Staff> {
    return this.http.post<Staff>(this.base, body);
  }

  update(id: number, body: unknown): Observable<Staff> {
    return this.http.put<Staff>(`${this.base}/${id}`, body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  uploadPhoto(id: number, file: File): Observable<Staff> {
    const form = new FormData();
    form.append('photo', file);
    return this.http.post<Staff>(`${this.base}/${id}/photo`, form);
  }

  history(id: number): Observable<{ data: AuditEntry[] }> {
    return this.http.get<{ data: AuditEntry[] }>(`${this.base}/${id}/history`);
  }

  // مدارک / مسئولیت‌ها / آموزش‌ها
  addChild(id: number, relation: string, body: unknown): Observable<any[]> {
    return this.http.post<any[]>(`${this.base}/${id}/${relation}`, body);
  }

  updateChild(id: number, relation: string, childId: number, body: unknown): Observable<any[]> {
    return this.http.put<any[]>(`${this.base}/${id}/${relation}/${childId}`, body);
  }

  deleteChild(id: number, relation: string, childId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}/${relation}/${childId}`);
  }

  // تخصیص تدریس
  addAssignment(id: number, body: unknown): Observable<Assignment> {
    return this.http.post<Assignment>(`${this.base}/${id}/assignments`, body);
  }

  deleteAssignment(id: number, assignmentId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}/assignments/${assignmentId}`);
  }

  // حساب کاربری
  createAccount(id: number, body: unknown): Observable<Account> {
    return this.http.post<Account>(`${this.base}/${id}/account`, body);
  }

  updateAccount(id: number, body: unknown): Observable<Account> {
    return this.http.put<Account>(`${this.base}/${id}/account`, body);
  }

  // مرخصی و مأموریت
  leaves(params: Record<string, any>): Observable<Paginated<any>> {
    return this.http.get<Paginated<any>>(this.leavesBase, { params: this.params(params) });
  }

  createLeave(body: unknown): Observable<any> {
    return this.http.post(this.leavesBase, body);
  }

  deleteLeave(id: number): Observable<void> {
    return this.http.delete<void>(`${this.leavesBase}/${id}`);
  }

  decideLeave(id: number, decision: 'approved' | 'rejected', note: string | null): Observable<any> {
    return this.http.post(`${this.leavesBase}/${id}/decide`, { decision, note });
  }

  // جلسات معلمان
  private meetingsBase = `${environment.apiUrl}/meetings`;

  meetings(params: Record<string, any>): Observable<Paginated<Meeting>> {
    return this.http.get<Paginated<Meeting>>(this.meetingsBase, { params: this.params(params) });
  }

  meeting(id: number): Observable<Meeting> {
    return this.http.get<Meeting>(`${this.meetingsBase}/${id}`);
  }

  createMeeting(body: unknown): Observable<Meeting> {
    return this.http.post<Meeting>(this.meetingsBase, body);
  }

  updateMeeting(id: number, body: unknown): Observable<Meeting> {
    return this.http.put<Meeting>(`${this.meetingsBase}/${id}`, body);
  }

  deleteMeeting(id: number): Observable<void> {
    return this.http.delete<void>(`${this.meetingsBase}/${id}`);
  }

  syncAttendees(id: number, attendees: { staff_id: number; attended: boolean }[]): Observable<Meeting> {
    return this.http.put<Meeting>(`${this.meetingsBase}/${id}/attendees`, { attendees });
  }

  // ارزیابی عملکرد
  evaluations(staffId: number): Observable<{ data: Evaluation[]; criteria: Record<string, string> }> {
    return this.http.get<{ data: Evaluation[]; criteria: Record<string, string> }>(`${this.base}/${staffId}/evaluations`);
  }

  addEvaluation(staffId: number, body: unknown): Observable<Evaluation> {
    return this.http.post<Evaluation>(`${this.base}/${staffId}/evaluations`, body);
  }

  deleteEvaluation(staffId: number, evaluationId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${staffId}/evaluations/${evaluationId}`);
  }
}
