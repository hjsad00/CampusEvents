export type ClubCategory = 'SPORT' | 'CULTURE' | 'TECH';
export type ClubStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';
export type MembershipRole = 'MANAGER' | 'MEMBER';
export type ValidationDecision = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Club {
  id?: number;
  nom: string;
  description: string;
  responsable: string;
  category: ClubCategory | string;
  status?: ClubStatus | string;
  ownerUserId?: string;
}

export interface Membership {
  id?: number;
  clubId: number;
  userId: string;
  role: MembershipRole | string;
  joinedAt?: string;
}

export interface ValidationRequest {
  id?: number;
  clubId: number;
  submittedBy: string;
  decision?: ValidationDecision | string;
  decidedBy?: string;
  comment?: string;
}
