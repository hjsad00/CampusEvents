import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Club, Membership, ValidationRequest } from '../models/club.model';
import { GatewayFallbackResponse } from '../models/gateway.model';
import { API_BASE_URL } from './api-base';

@Injectable({ providedIn: 'root' })
export class ClubService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/api/clubs`;

  getAllClubs(): Observable<Club[]> {
    return this.http
      .get<Club[] | GatewayFallbackResponse>(this.baseUrl)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  getClubById(id: number): Observable<Club> {
    return this.http.get<Club>(`${this.baseUrl}/${id}`);
  }

  createClub(club: Club): Observable<Club> {
    return this.http.post<Club>(this.baseUrl, club);
  }

  updateClub(id: number, club: Club): Observable<Club> {
    return this.http.put<Club>(`${this.baseUrl}/${id}`, club);
  }

  validateClub(id: number): Observable<Club> {
    return this.http.put<Club>(`${this.baseUrl}/${id}/validate`, {});
  }

  suspendClub(id: number): Observable<Club> {
    return this.http.put<Club>(`${this.baseUrl}/${id}/suspend`, {});
  }

  deleteClub(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  // --- Memberships ---
  getAllMemberships(): Observable<Membership[]> {
    return this.http
      .get<Membership[] | GatewayFallbackResponse>(`${this.baseUrl}/memberships`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  getMembershipsByClub(clubId: number): Observable<Membership[]> {
    return this.http
      .get<Membership[] | GatewayFallbackResponse>(`${this.baseUrl}/memberships/club/${clubId}`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  createMembership(membership: Membership): Observable<Membership> {
    return this.http.post<Membership>(`${this.baseUrl}/memberships`, membership);
  }

  updateMembership(id: number, membership: Membership): Observable<Membership> {
    return this.http.put<Membership>(`${this.baseUrl}/memberships/${id}`, membership);
  }

  deleteMembership(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/memberships/${id}`);
  }

  // --- Validation Requests ---
  getAllValidations(): Observable<ValidationRequest[]> {
    return this.http
      .get<ValidationRequest[] | GatewayFallbackResponse>(`${this.baseUrl}/validations`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  createValidation(req: ValidationRequest): Observable<ValidationRequest> {
    return this.http.post<ValidationRequest>(`${this.baseUrl}/validations`, req);
  }

  approveValidation(id: number, adminId = 'admin'): Observable<ValidationRequest> {
    const params = new HttpParams().set('adminId', adminId);
    return this.http.put<ValidationRequest>(`${this.baseUrl}/validations/${id}/approve`, {}, { params });
  }

  rejectValidation(id: number, adminId = 'admin', comment = 'Rejetée'): Observable<ValidationRequest> {
    const params = new HttpParams().set('adminId', adminId).set('comment', comment);
    return this.http.put<ValidationRequest>(`${this.baseUrl}/validations/${id}/reject`, {}, { params });
  }

  deleteValidation(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/validations/${id}`);
  }
}
