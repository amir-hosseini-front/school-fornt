import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Paginated } from './models';

/** لایه ارتباط با API؛ همه منابع CRUD از همین سرویس استفاده می‌کنند. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  list<T = any>(endpoint: string, params: Record<string, string | number> = {}): Observable<Paginated<T>> {
    return this.http.get<Paginated<T>>(`${this.base}/${endpoint}`, { params: new HttpParams({ fromObject: params as any }) });
  }

  /** همه رکوردها بدون صفحه‌بندی (برای لیست‌های انتخابی) */
  all<T = any>(endpoint: string): Observable<{ data: T[] }> {
    return this.http.get<{ data: T[] }>(`${this.base}/${endpoint}`, { params: { all: 1 } });
  }

  create<T = any>(endpoint: string, body: unknown): Observable<T> {
    return this.http.post<T>(`${this.base}/${endpoint}`, body);
  }

  update<T = any>(endpoint: string, id: number, body: unknown): Observable<T> {
    return this.http.put<T>(`${this.base}/${endpoint}/${id}`, body);
  }

  remove(endpoint: string, id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${endpoint}/${id}`);
  }
}
