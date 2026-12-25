export type VenueType = 'AMPHI' | 'SALLE' | 'LABO' | 'TERRAIN';
export type VenueStatus = 'ACTIVE' | 'MAINTENANCE' | 'CLOSED';
export type BookingStatus = 'CONFIRMED' | 'RELEASED';

export interface Building {
  id?: number;
  name: string;
  address: string;
  floors: number;
}

export interface Venue {
  id?: number;
  name: string;
  type: VenueType | string;
  capacity: number;
  status?: VenueStatus | string;
  buildingId: number;
}

export interface VenueBooking {
  id?: number;
  venueId: number;
  eventId: number;
  clubId: number;
  requestedBy?: string;
  startDate: string;
  endDate: string;
  status?: BookingStatus | string;
}
