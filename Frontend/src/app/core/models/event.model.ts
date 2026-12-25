export type EventStatut = 'OUVERT' | 'PUBLISHED' | 'CANCELLED';

export interface EventModel {
  id?: number;
  nom: string;
  description: string;
  date: string;
  lieu: string;
  statut?: EventStatut | string;
  clubId?: number | null;
  venueId?: number | null;
  maxParticipants?: number | null;
  categoryId?: number | null;
}

export interface Category {
  id?: number;
  label: string;
}
