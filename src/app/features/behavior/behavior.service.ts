import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BehaviorRecordRow, BehaviorSummary, BehaviorTypeRow, CaseRow, ContactRow, MyBehavior, PlanRow,
  ReferralRow, RiskRow, SessionRow, SupportActionRow,
} from './behavior.models';

@Injectable({ providedIn: 'root' })
export class BehaviorService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/behavior`;

  private get<T>(path: string, params: Record<string, string | number> = {}): Observable<T> {
    return this.http.get<T>(`${this.base}/${path}`, { params: new HttpParams({ fromObject: params as any }) });
  }

  // ---------- انواع و ثبت‌ها ----------
  types(): Observable<{ data: BehaviorTypeRow[] }> {
    return this.get('types');
  }

  createType(body: unknown): Observable<BehaviorTypeRow> {
    return this.http.post<BehaviorTypeRow>(`${this.base}/types`, body);
  }

  updateType(id: number, body: unknown): Observable<BehaviorTypeRow> {
    return this.http.put<BehaviorTypeRow>(`${this.base}/types/${id}`, body);
  }

  deleteType(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/types/${id}`);
  }

  records(params: Record<string, string | number> = {}): Observable<{ data: BehaviorRecordRow[]; total: number; last_page: number }> {
    return this.get('records', params);
  }

  createRecord(body: unknown): Observable<BehaviorRecordRow> {
    return this.http.post<BehaviorRecordRow>(`${this.base}/records`, body);
  }

  updateRecord(id: number, body: unknown): Observable<BehaviorRecordRow> {
    return this.http.put<BehaviorRecordRow>(`${this.base}/records/${id}`, body);
  }

  deleteRecord(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/records/${id}`);
  }

  summary(studentId: number): Observable<BehaviorSummary> {
    return this.get(`students/${studentId}/summary`);
  }

  my(studentId?: number | null): Observable<MyBehavior> {
    return this.get('my', studentId ? { student_id: studentId } : {});
  }

  // ---------- پرونده‌ها ----------
  cases(params: Record<string, string | number> = {}): Observable<{ data: CaseRow[]; total: number }> {
    return this.get('cases', params);
  }

  case(id: number): Observable<{ case: CaseRow & { sessions: SessionRow[]; referrals: ReferralRow[]; plans: PlanRow[] }; support_actions: SupportActionRow[] }> {
    return this.get(`cases/${id}`);
  }

  createCase(body: unknown): Observable<CaseRow> {
    return this.http.post<CaseRow>(`${this.base}/cases`, body);
  }

  updateCase(id: number, body: unknown): Observable<CaseRow> {
    return this.http.put<CaseRow>(`${this.base}/cases/${id}`, body);
  }

  deleteCase(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/cases/${id}`);
  }

  addSession(caseId: number, body: unknown): Observable<SessionRow> {
    return this.http.post<SessionRow>(`${this.base}/cases/${caseId}/sessions`, body);
  }

  addReferral(body: unknown): Observable<ReferralRow> {
    return this.http.post<ReferralRow>(`${this.base}/referrals`, body);
  }

  updateReferral(id: number, body: unknown): Observable<ReferralRow> {
    return this.http.put<ReferralRow>(`${this.base}/referrals/${id}`, body);
  }

  // ---------- برنامه‌ها ----------
  plans(params: Record<string, string | number> = {}): Observable<{ data: PlanRow[] }> {
    return this.get('plans', params);
  }

  createPlan(body: unknown): Observable<PlanRow> {
    return this.http.post<PlanRow>(`${this.base}/plans`, body);
  }

  updatePlan(id: number, body: unknown): Observable<PlanRow> {
    return this.http.put<PlanRow>(`${this.base}/plans/${id}`, body);
  }

  deletePlan(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/plans/${id}`);
  }

  addGoal(planId: number, body: unknown): Observable<any> {
    return this.http.post(`${this.base}/plans/${planId}/goals`, body);
  }

  updateGoal(id: number, body: unknown): Observable<any> {
    return this.http.put(`${this.base}/goals/${id}`, body);
  }

  deleteGoal(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/goals/${id}`);
  }

  // ---------- اقدامات حمایتی و ارتباط با والدین ----------
  supportActions(params: Record<string, string | number> = {}): Observable<{ data: SupportActionRow[] }> {
    return this.get('support-actions', params);
  }

  addSupportAction(body: unknown): Observable<SupportActionRow> {
    return this.http.post<SupportActionRow>(`${this.base}/support-actions`, body);
  }

  deleteSupportAction(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/support-actions/${id}`);
  }

  contacts(params: Record<string, string | number> = {}): Observable<{ data: ContactRow[] }> {
    return this.get('contacts', params);
  }

  addContact(body: unknown): Observable<ContactRow> {
    return this.http.post<ContactRow>(`${this.base}/contacts`, body);
  }

  deleteContact(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/contacts/${id}`);
  }

  // ---------- ریسک ----------
  risk(params: Record<string, string | number> = {}): Observable<{ window_days: number; summary: { total: number; high: number; medium: number; low: number }; data: RiskRow[] }> {
    return this.get('risk', params);
  }

  // ---------- فهرست‌های کمکی ----------
  students(): Observable<{ data: { id: number; full_name: string; student_code: string }[] }> {
    return this.http.get<{ data: { id: number; full_name: string; student_code: string }[] }>(`${environment.apiUrl}/students`, { params: { all: 1 } });
  }

  staff(): Observable<{ data: { id: number; full_name: string }[] }> {
    return this.http.get<{ data: { id: number; full_name: string }[] }>(`${environment.apiUrl}/staff`, { params: { all: 1 } });
  }
}
