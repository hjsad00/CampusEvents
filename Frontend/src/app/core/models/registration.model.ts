export type RegistrationStatus = 'CONFIRMED' | 'WAITLISTED' | 'CANCELLED';
export type TicketStatus = 'VALID' | 'USED' | 'CANCELLED';

export interface Registration {
  id?: number;
  eventId: number;
  userId: string;
  status?: RegistrationStatus | string;
  position?: number | null;
  registeredAt?: string;
}

export interface Ticket {
  id?: number;
  registrationId: number;
  code?: string;
  qrPayload?: string;
  status?: TicketStatus | string;
  issuedAt?: string;
  checkedInAt?: string | null;
  checkedInBy?: string | null;
}
