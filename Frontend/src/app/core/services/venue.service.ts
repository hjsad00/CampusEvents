import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { GatewayFallbackResponse } from '../models/gateway.model';
import { Building, Venue, VenueBooking } from '../models/venue.model';
import { API_BASE_URL } from './api-base';

@Injectable({ providedIn: 'root' })
export class VenueService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/api/venues`;

  // --- Venues ---
  getAllVenues(): Observable<Venue[]> {
    return this.http
      .get<Venue[] | GatewayFallbackResponse>(this.baseUrl)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  getVenueById(id: number): Observable<Venue> {
    return this.http.get<Venue>(`${this.baseUrl}/${id}`);
  }

  createVenue(venue: Venue): Observable<Venue> {
    return this.http.post<Venue>(this.baseUrl, venue);
  }

  updateVenue(id: number, venue: Venue): Observable<Venue> {
    return this.http.put<Venue>(`${this.baseUrl}/${id}`, venue);
  }

  deleteVenue(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  // --- Buildings ---
  getAllBuildings(): Observable<Building[]> {
    return this.http
      .get<Building[] | GatewayFallbackResponse>(`${this.baseUrl}/buildings`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  createBuilding(building: Building): Observable<Building> {
    return this.http.post<Building>(`${this.baseUrl}/buildings`, building);
  }

  updateBuilding(id: number, building: Building): Observable<Building> {
    return this.http.put<Building>(`${this.baseUrl}/buildings/${id}`, building);
  }

  deleteBuilding(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/buildings/${id}`);
  }

  // --- Bookings ---
  getAllBookings(): Observable<VenueBooking[]> {
    return this.http
      .get<VenueBooking[] | GatewayFallbackResponse>(`${this.baseUrl}/bookings`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  createBooking(booking: VenueBooking): Observable<VenueBooking> {
    return this.http.post<VenueBooking>(`${this.baseUrl}/bookings`, booking);
  }

  updateBooking(id: number, booking: VenueBooking): Observable<VenueBooking> {
    return this.http.put<VenueBooking>(`${this.baseUrl}/bookings/${id}`, booking);
  }

  releaseBooking(id: number): Observable<VenueBooking> {
    return this.http.put<VenueBooking>(`${this.baseUrl}/bookings/${id}/release`, {});
  }

  deleteBooking(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/bookings/${id}`);
  }
}
