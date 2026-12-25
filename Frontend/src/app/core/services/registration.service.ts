import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { GatewayFallbackResponse } from '../models/gateway.model';
import { Registration, Ticket } from '../models/registration.model';
import { API_BASE_URL } from './api-base';

@Injectable({ providedIn: 'root' })
export class RegistrationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/api/registrations`;

  // --- Registrations ---
  getAllRegistrations(): Observable<Registration[]> {
    return this.http
      .get<Registration[] | GatewayFallbackResponse>(this.baseUrl)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  getRegistrationById(id: number): Observable<Registration> {
    return this.http.get<Registration>(`${this.baseUrl}/${id}`);
  }

  getRegistrationsByEvent(eventId: number): Observable<Registration[]> {
    return this.http
      .get<Registration[] | GatewayFallbackResponse>(`${this.baseUrl}/event/${eventId}`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  getRegistrationsByUser(userId: string): Observable<Registration[]> {
    return this.http
      .get<Registration[] | GatewayFallbackResponse>(`${this.baseUrl}/user/${encodeURIComponent(userId)}`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  createRegistration(registration: Registration): Observable<Registration> {
    return this.http.post<Registration>(this.baseUrl, registration);
  }

  cancelRegistration(id: number): Observable<Registration> {
    return this.http.put<Registration>(`${this.baseUrl}/${id}/cancel`, {});
  }

  promoteRegistration(id: number): Observable<Registration> {
    return this.http.put<Registration>(`${this.baseUrl}/${id}/promote`, {});
  }

  deleteRegistration(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  // --- Tickets ---
  getAllTickets(): Observable<Ticket[]> {
    return this.http
      .get<Ticket[] | GatewayFallbackResponse>(`${this.baseUrl}/tickets`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  getTicketById(id: number): Observable<Ticket> {
    return this.http.get<Ticket>(`${this.baseUrl}/tickets/${id}`);
  }

  getTicketByRegistration(registrationId: number): Observable<Ticket> {
    return this.http.get<Ticket>(`${this.baseUrl}/tickets/registration/${registrationId}`);
  }

  checkInTicket(id: number, managerId = 'manager-1'): Observable<Ticket> {
    const params = new HttpParams().set('managerId', managerId);
    return this.http.put<Ticket>(`${this.baseUrl}/tickets/${id}/checkin`, {}, { params });
  }
}
