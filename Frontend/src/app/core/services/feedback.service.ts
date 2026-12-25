import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Club } from '../models/club.model';
import { EventModel } from '../models/event.model';
import { FeedbackRequest, FeedbackResponse } from '../models/feedback.model';
import { GatewayFallbackResponse } from '../models/gateway.model';
import { API_BASE_URL } from './api-base';

@Injectable({ providedIn: 'root' })
export class FeedbackService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/api/feedbacks`;

  getAllFeedbacks(): Observable<FeedbackResponse[]> {
    return this.http
      .get<FeedbackResponse[] | GatewayFallbackResponse>(this.baseUrl)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  getFeedbacksByEvent(eventId: number): Observable<FeedbackResponse[]> {
    return this.http
      .get<FeedbackResponse[] | GatewayFallbackResponse>(`${this.baseUrl}/event/${eventId}`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  addFeedback(payload: FeedbackRequest): Observable<FeedbackResponse> {
    return this.http.post<FeedbackResponse>(this.baseUrl, payload);
  }

  updateFeedback(id: number, payload: FeedbackRequest): Observable<FeedbackResponse> {
    return this.http.put<FeedbackResponse>(`${this.baseUrl}/${id}`, payload);
  }

  deleteFeedback(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getEventInfo(eventId: number): Observable<EventModel> {
    return this.http.get<EventModel>(`${this.baseUrl}/event-info/${eventId}`);
  }

  getClubInfo(clubId: number): Observable<Club> {
    return this.http.get<Club>(`${this.baseUrl}/club-info/${clubId}`);
  }
}
