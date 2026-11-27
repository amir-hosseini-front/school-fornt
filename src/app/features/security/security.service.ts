import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Row } from './security.models';

@Injectable({ providedIn: 'root' })
export class SecurityService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/security`;

  private p(o: Row = {}): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(o)) if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    return p;
  }

  // حساب خود کاربر
  me(): Observable<Row> { return this.http.get<Row>(`${this.base}/me`); }
  changePassword(b: unknown): Observable<Row> { return this.http.post<Row>(`${this.base}/password`, b); }
  sessions(): Observable<Row> { return this.http.get<Row>(`${this.base}/sessions`); }
  revokeSession(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/sessions/${id}`); }
  revokeOthers(): Observable<Row> { return this.http.post<Row>(`${this.base}/sessions/revoke-others`, {}); }
  loginHistory(): Observable<Row> { return this.http.get<Row>(`${this.base}/login-history`); }
  twoFactor(): Observable<Row> { return this.http.get<Row>(`${this.base}/2fa`); }
  twoFactorSetup(): Observable<Row> { return this.http.post<Row>(`${this.base}/2fa/setup`, {}); }
  twoFactorEnable(code: string): Observable<Row> { return this.http.post<Row>(`${this.base}/2fa/enable`, { code }); }
  twoFactorVerify(b: Row): Observable<Row> { return this.http.post<Row>(`${this.base}/2fa/verify`, b); }
  twoFactorDisable(b: Row): Observable<Row> { return this.http.post<Row>(`${this.base}/2fa/disable`, b); }
  recoveryCodes(password: string): Observable<Row> { return this.http.post<Row>(`${this.base}/2fa/recovery-codes`, { password }); }
  privacy(): Observable<Row> { return this.http.get<Row>(`${this.base}/privacy`); }
  acceptConsent(id: number): Observable<Row> { return this.http.post<Row>(`${this.base}/privacy/accept`, { consent_id: id }); }

  // فراموشی رمز (بدون ورود)
  recoveryRequest(login: string): Observable<Row> { return this.http.post<Row>(`${this.base}/recovery/request`, { login }); }
  recoveryReset(b: Row): Observable<Row> { return this.http.post<Row>(`${this.base}/recovery/reset`, b); }

  // نسخه‌های قبلی رکوردها
  versionTypes(): Observable<Row> { return this.http.get<Row>(`${this.base}/versions/types`); }
  versionSearch(type: string, q: string): Observable<Row> { return this.http.get<Row>(`${this.base}/versions/search`, { params: this.p({ type, q }) }); }
  versionHistory(type: string, id: number): Observable<Row> { return this.http.get<Row>(`${this.base}/versions/history`, { params: this.p({ type, id }) }); }
  versionRevert(logId: number): Observable<Row> { return this.http.post<Row>(`${this.base}/versions/${logId}/revert`, {}); }

  // مدیریت
  dashboard(): Observable<Row> { return this.http.get<Row>(`${this.base}/dashboard`); }

  roles(): Observable<Row> { return this.http.get<Row>(`${this.base}/roles`); }
  role(id: number): Observable<Row> { return this.http.get<Row>(`${this.base}/roles/${id}`); }
  permissions(): Observable<Row> { return this.http.get<Row>(`${this.base}/permissions`); }
  createRole(b: unknown): Observable<Row> { return this.http.post<Row>(`${this.base}/roles`, b); }
  updateRole(id: number, b: unknown): Observable<Row> { return this.http.put<Row>(`${this.base}/roles/${id}`, b); }
  deleteRole(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/roles/${id}`); }
  resetRole(id: number): Observable<Row> { return this.http.post<Row>(`${this.base}/roles/${id}/reset`, {}); }

  users(q: Row): Observable<Row> { return this.http.get<Row>(`${this.base}/users`, { params: this.p(q) }); }
  setUserRoles(id: number, roles: string[]): Observable<Row> { return this.http.put<Row>(`${this.base}/users/${id}/roles`, { roles }); }
  unlockUser(id: number): Observable<Row> { return this.http.post<Row>(`${this.base}/users/${id}/unlock`, {}); }
  resetUserPassword(id: number): Observable<Row> { return this.http.post<Row>(`${this.base}/users/${id}/reset-password`, {}); }
  revokeUserSessions(id: number): Observable<Row> { return this.http.post<Row>(`${this.base}/users/${id}/revoke-sessions`, {}); }
  disableUser2fa(id: number): Observable<Row> { return this.http.post<Row>(`${this.base}/users/${id}/disable-2fa`, {}); }
  scopes(id: number): Observable<Row> { return this.http.get<Row>(`${this.base}/users/${id}/scopes`); }
  setScopes(id: number, b: unknown): Observable<Row> { return this.http.put<Row>(`${this.base}/users/${id}/scopes`, b); }
  structureList(kind: 'classrooms' | 'subjects' | 'grades'): Observable<any> { return this.http.get<any>(`${environment.apiUrl}/structure/${kind}`, { params: { all: 1 } }); }

  logins(q: Row): Observable<Row> { return this.http.get<Row>(`${this.base}/logins`, { params: this.p(q) }); }
  events(q: Row): Observable<Row> { return this.http.get<Row>(`${this.base}/events`, { params: this.p(q) }); }
  activity(q: Row): Observable<Row> { return this.http.get<Row>(`${this.base}/activity`, { params: this.p(q) }); }

  settings(): Observable<Row> { return this.http.get<Row>(`${this.base}/settings`); }
  saveSettings(b: unknown): Observable<Row> { return this.http.put<Row>(`${this.base}/settings`, b); }
  consents(): Observable<Row> { return this.http.get<Row>(`${this.base}/consents`); }
  createConsent(b: unknown): Observable<Row> { return this.http.post<Row>(`${this.base}/consents`, b); }
  updateConsent(id: number, b: unknown): Observable<Row> { return this.http.put<Row>(`${this.base}/consents/${id}`, b); }
  deleteConsent(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/consents/${id}`); }
  consentReport(id: number): Observable<Row> { return this.http.get<Row>(`${this.base}/consents/${id}/report`); }
  supportGrants(): Observable<Row> { return this.http.get<Row>(`${this.base}/support-grants`); }
  createSupportGrant(b: unknown): Observable<Row> { return this.http.post<Row>(`${this.base}/support-grants`, b); }
  revokeSupportGrant(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/support-grants/${id}`); }

  confidentialGrants(): Observable<Row> { return this.http.get<Row>(`${this.base}/confidential/grants`); }
  createConfidentialGrant(b: unknown): Observable<Row> { return this.http.post<Row>(`${this.base}/confidential/grants`, b); }
  revokeConfidentialGrant(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/confidential/grants/${id}`); }
  confidentialLog(page = 1): Observable<Row> { return this.http.get<Row>(`${this.base}/confidential/log`, { params: this.p({ page }) }); }

  backups(): Observable<Row> { return this.http.get<Row>(`${this.base}/backups`); }
  createBackup(kind: 'manual' | 'pre_update' = 'manual'): Observable<Row> { return this.http.post<Row>(`${this.base}/backups`, { kind }); }
  downloadBackup(id: number): Observable<Blob> { return this.http.get(`${this.base}/backups/${id}/download`, { responseType: 'blob' }); }
  deleteBackup(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/backups/${id}`); }
  restoreBackup(id: number, b: unknown): Observable<Row> { return this.http.post<Row>(`${this.base}/backups/${id}/restore`, b); }
}
