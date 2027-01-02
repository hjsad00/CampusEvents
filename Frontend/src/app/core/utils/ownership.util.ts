import { AuthUser } from '../auth/auth.service';
import { Club, Membership } from '../models/club.model';
import { EventModel } from '../models/event.model';

function userIdentifiers(user: AuthUser | null): string[] {
  if (!user) return [];
  return [user.id, user.username, user.fullName]
    .filter((v): v is string => !!v && v.trim().length > 0)
    .map((v) => v.trim().toLowerCase());
}

/**
 * Returns true if the given club is owned or managed by the current user.
 */
export function isClubOwnedByUser(
  club: Club | null | undefined,
  user: AuthUser | null,
  memberships: Membership[] = []
): boolean {
  if (!club || !user) return false;
  const ids = userIdentifiers(user);
  if (ids.length === 0) return false;

  if (club.ownerUserId && ids.includes(club.ownerUserId.trim().toLowerCase())) {
    return true;
  }
  if (club.responsable && ids.includes(club.responsable.trim().toLowerCase())) {
    return true;
  }
  if (club.id !== undefined) {
    return memberships.some(
      (m) =>
        m.clubId === club.id &&
        ids.includes((m.userId ?? '').trim().toLowerCase()) &&
        (m.role ?? '').toUpperCase() === 'MANAGER'
    );
  }
  return false;
}

/**
 * Returns true if the given event belongs to a club owned/managed by the current user.
 */
export function isEventOwnedByUser(
  event: EventModel | null | undefined,
  clubs: Club[],
  user: AuthUser | null,
  memberships: Membership[] = []
): boolean {
  if (!event || !event.clubId || !user) return false;
  const club = clubs.find((c) => c.id === event.clubId);
  return isClubOwnedByUser(club, user, memberships);
}
