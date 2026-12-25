export interface FeedbackRequest {
  note: number;
  commentaire: string;
  eventId: number;
  studentId: number;
}

export interface FeedbackResponse {
  idFeedback: number;
  note: number;
  commentaire: string;
  dateFeedback: string;
  eventId: number;
  studentId: number;
  eventNom?: string;
  clubId?: number;
  clubNom?: string;
  registrationStatut?: string;
}
