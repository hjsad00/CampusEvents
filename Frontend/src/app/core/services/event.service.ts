import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Club } from '../models/club.model';
import { Category, EventModel } from '../models/event.model';
import { GatewayFallbackResponse } from '../models/gateway.model';
import { API_BASE_URL } from './api-base';

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/api/events`;

  getAllEvents(): Observable<EventModel[]> {
    return this.http
      .get<EventModel[] | GatewayFallbackResponse>(this.baseUrl)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  getEventById(id: number): Observable<EventModel> {
    return this.http.get<EventModel>(`${this.baseUrl}/${id}`);
  }

  createEvent(event: EventModel): Observable<EventModel> {
    return this.http.post<EventModel>(this.baseUrl, event);
  }

  updateEvent(id: number, event: EventModel): Observable<EventModel> {
    return this.http.put<EventModel>(`${this.baseUrl}/${id}`, event);
  }

  publishEvent(id: number): Observable<EventModel> {
    return this.http.put<EventModel>(`${this.baseUrl}/${id}/publish`, {});
  }

  cancelEvent(id: number): Observable<EventModel> {
    return this.http.put<EventModel>(`${this.baseUrl}/${id}/cancel`, {});
  }

  deleteEvent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getEventClub(id: number): Observable<Club> {
    return this.http.get<Club>(`${this.baseUrl}/${id}/club`);
  }

  // --- Categories ---
  getAllCategories(): Observable<Category[]> {
    return this.http
      .get<Category[] | GatewayFallbackResponse>(`${this.baseUrl}/categories`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  createCategory(category: Category): Observable<Category> {
    return this.http.post<Category>(`${this.baseUrl}/categories`, category);
  }

  updateCategory(id: number, category: Category): Observable<Category> {
    return this.http.put<Category>(`${this.baseUrl}/categories/${id}`, category);
  }

  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/categories/${id}`);
  }
}
