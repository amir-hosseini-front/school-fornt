import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Paginated } from '../../core/models';
import { AttemptSummary, BankQuestion, Exam, ExamQuestionFull, MyExamItem, ParticipantRow, PublicQuestion } from './exams.models';

@Injectable({ providedIn: 'root' })
export class ExamsService {
  private http = inject(HttpClient);
  private bank = `${environment.apiUrl}/question-bank`;
  private base = `${environment.apiUrl}/online-exams`;

  private params(obj: Record<string, any>): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && v !== undefined && v !== '' && v !== false) p = p.set(k, String(v));
    }
    return p;
  }

  // ---------- بانک سؤال ----------
  bankMeta(): Observable<{
    is_manager: boolean;
    subjects: { id: number; name: string }[];
    all_subjects: { id: number; name: string }[];
    grades: { id: number; name: string }[];
    chapters: string[];
    topics: string[];
  }> {
    return this.http.get<any>(`${this.bank}/meta`);
  }

  bankList(params: Record<string, any>): Observable<Paginated<BankQuestion>> {
    return this.http.get<Paginated<BankQuestion>>(this.bank, { params: this.params(params) });
  }

  bankGet(id: number): Observable<BankQuestion> {
    return this.http.get<BankQuestion>(`${this.bank}/${id}`);
  }

  bankCreate(body: unknown): Observable<BankQuestion> {
    return this.http.post<BankQuestion>(this.bank, body);
  }

  bankUpdate(id: number, body: unknown): Observable<BankQuestion> {
    return this.http.put<BankQuestion>(`${this.bank}/${id}`, body);
  }

  bankDelete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.bank}/${id}`);
  }

  bankUploadMedia(id: number, file: File): Observable<BankQuestion> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<BankQuestion>(`${this.bank}/${id}/media`, form);
  }

  bankDeleteMedia(id: number): Observable<BankQuestion> {
    return this.http.delete<BankQuestion>(`${this.bank}/${id}/media`);
  }

  /** آدرس‌های فایل (با توکن و به‌صورت blob دریافت می‌شوند) */
  bankMediaUrl(id: number): string {
    return `${this.bank}/${id}/media`;
  }

  examMediaUrl(examQuestionId: number): string {
    return `${this.base}/media/${examQuestionId}`;
  }

  blob(url: string): Observable<Blob> {
    return this.http.get(url, { responseType: 'blob' });
  }

  // ---------- آزمون (معلم) ----------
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

  list(params: Record<string, any>): Observable<Paginated<Exam>> {
    return this.http.get<Paginated<Exam>>(this.base, { params: this.params(params) });
  }

  get(id: number): Observable<{
    exam: Exam;
    student_ids: number[];
    questions: ExamQuestionFull[];
    locked: boolean;
    target_count: number;
    participants: number;
    pending_manual: number;
  }> {
    return this.http.get<any>(`${this.base}/${id}`);
  }

  create(body: unknown): Observable<Exam> {
    return this.http.post<Exam>(this.base, body);
  }

  update(id: number, body: unknown): Observable<Exam> {
    return this.http.put<Exam>(`${this.base}/${id}`, body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  duplicate(id: number, body: unknown): Observable<Exam> {
    return this.http.post<Exam>(`${this.base}/${id}/duplicate`, body);
  }

  publish(id: number, published: boolean): Observable<{ is_published: boolean }> {
    return this.http.post<{ is_published: boolean }>(`${this.base}/${id}/publish`, { published });
  }

  release(id: number, release: boolean): Observable<{ updated: number }> {
    return this.http.post<{ updated: number }>(`${this.base}/${id}/release`, { release });
  }

  addQuestions(id: number, questionIds: number[], points?: number | null): Observable<{ added: number; total_points: number }> {
    return this.http.post<any>(`${this.base}/${id}/questions`, { question_ids: questionIds, points: points ?? null });
  }

  randomQuestions(id: number, body: unknown): Observable<{ requested: number; added: number; total_points: number }> {
    return this.http.post<any>(`${this.base}/${id}/questions/random`, body);
  }

  updateQuestions(id: number, items: { id: number; points?: number; sort_order?: number }[]): Observable<{ total_points: number }> {
    return this.http.put<any>(`${this.base}/${id}/questions`, { items });
  }

  removeQuestion(id: number, questionId: number): Observable<{ total_points: number }> {
    return this.http.delete<any>(`${this.base}/${id}/questions/${questionId}`);
  }

  attempts(id: number): Observable<{ total_points: number; rows: ParticipantRow[] }> {
    return this.http.get<any>(`${this.base}/${id}/attempts`);
  }

  attempt(attemptId: number): Observable<{
    attempt: AttemptSummary & { student: { id: number; full_name: string; student_code: string }; feedback: string | null; exam_id: number; score: number | null; total_points: number | null; started_at: string };
    exam: { id: number; title: string; total_points: number; show_result: string };
    items: { question: ExamQuestionFull; answer: { id: number; response: any; is_blank: boolean; is_correct: boolean | null; score: number | null; needs_manual: boolean; feedback: string | null } | null }[];
  }> {
    return this.http.get<any>(`${this.base}/attempts/${attemptId}`);
  }

  grade(attemptId: number, body: unknown): Observable<any> {
    return this.http.put(`${this.base}/attempts/${attemptId}/grade`, body);
  }

  analysis(id: number): Observable<{ stats: any; questions: any[] }> {
    return this.http.get<any>(`${this.base}/${id}/analysis`);
  }

  // ---------- پنل دانش‌آموز ----------
  myList(): Observable<{ data: MyExamItem[] }> {
    return this.http.get<any>(`${this.base}/my`);
  }

  myGet(id: number): Observable<MyExamItem & { description: string | null; negative_ratio: number; shuffle_questions: boolean; track_activity: boolean; show_result: string; attempts: any[] }> {
    return this.http.get<any>(`${this.base}/my/${id}`);
  }

  start(id: number): Observable<RunPayload> {
    return this.http.post<RunPayload>(`${this.base}/my/${id}/start`, {});
  }

  myAttempt(attemptId: number): Observable<RunPayload | { finished: true; attempt_id: number }> {
    return this.http.get<any>(`${this.base}/my/attempts/${attemptId}`);
  }

  saveAnswers(attemptId: number, answers: Record<number, unknown>, events: unknown[]): Observable<{ saved_at: string; deadline_at: string | null }> {
    return this.http.put<any>(`${this.base}/my/attempts/${attemptId}/answers`, { answers, events });
  }

  submit(attemptId: number, answers: Record<number, unknown>, events: unknown[]): Observable<any> {
    return this.http.post<any>(`${this.base}/my/attempts/${attemptId}/submit`, { answers, events });
  }

  result(attemptId: number): Observable<any> {
    return this.http.get<any>(`${this.base}/my/attempts/${attemptId}/result`);
  }
}

export interface RunPayload {
  exam: { id: number; title: string; description: string | null; mode: string; duration_minutes: number | null; total_points: number; negative_ratio: number; track_activity: boolean };
  attempt: { id: number; attempt_no: number; started_at: string; deadline_at: string | null; server_now: string };
  questions: PublicQuestion[];
  answers: Record<string, unknown>;
}
