import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { Club, Membership } from '../../../core/models/club.model';
import { EventModel } from '../../../core/models/event.model';
import { FeedbackResponse } from '../../../core/models/feedback.model';
import { Registration } from '../../../core/models/registration.model';
import { ClubService } from '../../../core/services/club.service';
import { EventService } from '../../../core/services/event.service';
import { FeedbackService } from '../../../core/services/feedback.service';
import { RegistrationService } from '../../../core/services/registration.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

interface RoleBadge {
  label: string;
  icon: string;
  tone: 'admin' | 'manager' | 'student';
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatDividerModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-container profile-page">
      <section class="ce-card profile-hero">
        <div class="hero-glow" aria-hidden="true"></div>

        <div class="profile-identity">
          <div class="avatar-ring">
            <span>{{ initials() }}</span>
            <span class="status-dot" title="Session active"></span>
          </div>

          <div class="identity-meta">
            <div class="eyebrow">
              <i class="fa-solid fa-id-card"></i>
              Profil utilisateur CampusEvents
            </div>
            <h1>{{ auth.displayName() }}</h1>
            <div class="handle-row">
              <span><i class="fa-solid fa-at"></i> {{ user()?.username || 'utilisateur' }}</span>
              @if (user()?.email) {
                <span><i class="fa-regular fa-envelope"></i> {{ user()?.email }}</span>
              }
              <span><i class="fa-solid fa-hashtag"></i> ID {{ user()?.numericStudentId }}</span>
            </div>

            <div class="roles-row">
              @for (badge of displayRoles(); track badge.label) {
                <span class="role-pill" [class]="'tone-' + badge.tone">
                  <i [class]="badge.icon"></i>
                  {{ badge.label }}
                </span>
              }
            </div>
          </div>
        </div>

        <div class="hero-actions">
          @if (auth.isAdmin()) {
            <a mat-flat-button class="ce-btn-gradient" routerLink="/admin">
              <i class="fa-solid fa-shield-halved"></i>
              Contrôle Admin
            </a>
          } @else if (auth.isClubManager()) {
            <a mat-flat-button class="ce-btn-gradient" routerLink="/club">
              <i class="fa-solid fa-people-group"></i>
              Espace Club
            </a>
          }
          <button mat-stroked-button class="logout-pill-btn" (click)="auth.logout()">
            <i class="fa-solid fa-right-from-bracket"></i>
            Déconnexion
          </button>
        </div>
      </section>

      @if (loading()) {
        <app-page-loader label="Chargement de votre activité CampusEvents..." />
      } @else {
        <div class="stats-grid kpi-grid">
          <div class="stat-card">
            <div class="stat-label">Mes inscriptions</div>
            <div class="stat-value">{{ registrations().length }}</div>
            <div class="stat-trend">{{ confirmedCount() }} confirmée(s)</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Mes clubs &amp; adhésions</div>
            <div class="stat-value">{{ relatedClubs().length }}</div>
            <div class="stat-trend">{{ managedClubsCount() }} géré(s)</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Avis publiés</div>
            <div class="stat-value">{{ myFeedbacks().length }}</div>
            <div class="stat-trend">Note moy. {{ avgRating() }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Accès actif</div>
            <div class="stat-value role-kpi">{{ primaryRoleLabel() }}</div>
            <div class="stat-trend">Session vérifiée</div>
          </div>
        </div>

        <div class="profile-grid">
          <!-- LEFT COLUMN: ACCOUNT DETAILS & SHORTCUTS -->
          <div class="col-stack">
            <section class="ce-card panel">
              <div class="panel-title">
                <i class="fa-solid fa-circle-user"></i>
                <h2>Informations personnelles</h2>
              </div>

              <div class="info-list">
                <div class="info-row">
                  <span class="info-key">Nom complet</span>
                  <strong>{{ user()?.fullName || '—' }}</strong>
                </div>
                <mat-divider />
                <div class="info-row">
                  <span class="info-key">Nom d'utilisateur</span>
                  <code>{{ user()?.username || '—' }}</code>
                </div>
                <mat-divider />
                <div class="info-row">
                  <span class="info-key">Adresse e-mail</span>
                  <strong>{{ user()?.email || 'Non renseignée' }}</strong>
                </div>
                <mat-divider />
                <div class="info-row">
                  <span class="info-key">Identifiant campus</span>
                  <code>#{{ user()?.numericStudentId }}</code>
                </div>
                <mat-divider />
                <div class="info-row">
                  <span class="info-key">Rôles attribués</span>
                  <div class="inline-badges">
                    @for (badge of displayRoles(); track badge.label) {
                      <span class="mini-role">{{ badge.label }}</span>
                    }
                  </div>
                </div>
              </div>
            </section>

            <section class="ce-card panel">
              <div class="panel-title">
                <i class="fa-solid fa-compass"></i>
                <h2>Accès rapides</h2>
              </div>

              <div class="shortcut-grid">
                @if (auth.isClubManager() && !auth.isAdmin()) {
                  <a routerLink="/club" class="shortcut-tile accent-tile">
                    <i class="fa-solid fa-people-group"></i>
                    <div>
                      <strong>Espace Club</strong>
                      <small>Gérer événements, membres &amp; salles</small>
                    </div>
                  </a>
                }
                @if (auth.isAdmin()) {
                  <a routerLink="/admin" class="shortcut-tile accent-tile">
                    <i class="fa-solid fa-shield-halved"></i>
                    <div>
                      <strong>Interface Admin</strong>
                      <small>Supervision globale du campus</small>
                    </div>
                  </a>
                }
                <a routerLink="/student/registrations" class="shortcut-tile">
                  <i class="fa-solid fa-clipboard-check"></i>
                  <div>
                    <strong>Mes inscriptions</strong>
                    <small>Suivre vos réservations</small>
                  </div>
                </a>
                <a routerLink="/student/tickets" class="shortcut-tile">
                  <i class="fa-solid fa-ticket"></i>
                  <div>
                    <strong>Mes billets QR</strong>
                    <small>Accéder aux pass d'entrée</small>
                  </div>
                </a>
                <a routerLink="/events" class="shortcut-tile">
                  <i class="fa-solid fa-calendar-days"></i>
                  <div>
                    <strong>Événements</strong>
                    <small>Explorer le catalogue</small>
                  </div>
                </a>
                <a routerLink="/clubs" class="shortcut-tile">
                  <i class="fa-solid fa-users"></i>
                  <div>
                    <strong>Clubs</strong>
                    <small>Associations étudiantes</small>
                  </div>
                </a>
              </div>
            </section>
          </div>

          <!-- RIGHT COLUMN: MY CLUBS + RECENT REGISTRATIONS + FEEDBACKS -->
          <div class="col-stack">
            <section class="ce-card panel">
              <div class="panel-head">
                <div class="panel-title">
                  <i class="fa-solid fa-users"></i>
                  <h2>Mes clubs associés</h2>
                </div>
                @if (auth.isClubManager() && !auth.isAdmin()) {
                  <a routerLink="/club" class="panel-link">Gérer dans Espace Club →</a>
                }
              </div>

              @if (relatedClubs().length === 0) {
                <p class="empty-msg">
                  Aucun club rattaché à votre compte pour le moment.
                  <a routerLink="/clubs">Découvrir les clubs</a>
                </p>
              } @else {
                <div class="activity-list">
                  @for (club of relatedClubs(); track club.id) {
                    <a [routerLink]="['/clubs', club.id]" class="activity-row">
                      <div>
                        <strong>{{ club.nom }}</strong>
                        <small>{{ club.category }} • Resp. {{ club.responsable }}</small>
                      </div>
                      <app-status-badge [status]="club.status || 'ACTIVE'" />
                    </a>
                  }
                </div>
              }
            </section>

            <section class="ce-card panel">
              <div class="panel-head">
                <div class="panel-title">
                  <i class="fa-solid fa-calendar-check"></i>
                  <h2>Inscriptions récentes</h2>
                </div>
                <a routerLink="/student/registrations" class="panel-link">Voir tout →</a>
              </div>

              @if (registrations().length === 0) {
                <p class="empty-msg">
                  Aucune inscription enregistrée.
                  <a routerLink="/events">Parcourir les événements</a>
                </p>
              } @else {
                <div class="activity-list">
                  @for (reg of registrations().slice(0, 5); track reg.id) {
                    <a [routerLink]="['/events', reg.eventId]" class="activity-row">
                      <div>
                        <strong>{{ eventTitle(reg.eventId) }}</strong>
                        <small>
                          {{ eventDate(reg.eventId) || (reg.registeredAt ? (reg.registeredAt | date: 'mediumDate') : 'Événement #' + reg.eventId) }}
                        </small>
                      </div>
                      <app-status-badge [status]="reg.status || 'CONFIRMED'" />
                    </a>
                  }
                </div>
              }
            </section>

            <section class="ce-card panel">
              <div class="panel-head">
                <div class="panel-title">
                  <i class="fa-solid fa-star"></i>
                  <h2>Mes derniers avis</h2>
                </div>
              </div>

              @if (myFeedbacks().length === 0) {
                <p class="empty-msg">Vous n'avez pas encore publié d'avis sur un événement.</p>
              } @else {
                <div class="activity-list">
                  @for (fb of myFeedbacks().slice(0, 4); track fb.idFeedback) {
                    <a [routerLink]="['/events', fb.eventId]" class="activity-row">
                      <div>
                        <strong>{{ fb.eventNom || eventTitle(fb.eventId) }}</strong>
                        <small>{{ fb.commentaire }}</small>
                      </div>
                      <span class="rating-pill">
                        <i class="fa-solid fa-star"></i> {{ fb.note }}/5
                      </span>
                    </a>
                  }
                </div>
              }
            </section>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .profile-page { display: flex; flex-direction: column; gap: 22px; }
      .profile-hero {
        position: relative; overflow: hidden; padding: 28px;
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 22px;
      }
      .hero-glow {
        position: absolute; inset: -40% auto auto -10%; width: 420px; height: 420px;
        background: radial-gradient(circle, rgba(168, 85, 247, 0.24), transparent 70%);
        pointer-events: none;
      }
      .profile-identity { position: relative; display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
      .avatar-ring {
        position: relative; width: 84px; height: 84px; border-radius: 50%; flex-shrink: 0;
        display: flex; align-items: center; justify-content: center;
        background: var(--ce-gradient); color: #ffffff;
        font-size: 1.75rem; font-weight: 800; letter-spacing: 0.04em;
        box-shadow: 0 12px 30px rgba(168, 85, 247, 0.42);
        border: 2px solid rgba(255, 255, 255, 0.28);
      }
      .status-dot {
        position: absolute; right: 4px; bottom: 4px; width: 14px; height: 14px; border-radius: 50%;
        background: #22c55e; border: 3px solid #131a2e;
      }
      .eyebrow {
        display: inline-flex; align-items: center; gap: 6px;
        font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em;
        color: #c084fc; margin-bottom: 4px;
      }
      .identity-meta h1 { margin: 0 0 6px; font-size: 1.85rem; font-weight: 800; color: #ffffff; }
      .handle-row {
        display: flex; flex-wrap: wrap; gap: 14px; color: var(--ce-muted); font-size: 0.88rem;
        margin-bottom: 12px;
      }
      .handle-row span { display: inline-flex; align-items: center; gap: 6px; }
      .handle-row i { color: #c084fc; font-size: 0.82rem; }
      .roles-row { display: flex; flex-wrap: wrap; gap: 8px; }
      .role-pill {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 4px 12px; border-radius: 999px; font-size: 0.76rem; font-weight: 700;
        border: 1px solid rgba(255, 255, 255, 0.14);
      }
      .tone-admin { background: rgba(244, 63, 94, 0.18); color: #fda4af; border-color: rgba(244, 63, 94, 0.35); }
      .tone-manager { background: rgba(168, 85, 247, 0.2); color: #e9d5ff; border-color: rgba(168, 85, 247, 0.42); }
      .tone-student { background: rgba(59, 130, 246, 0.18); color: #bfdbfe; border-color: rgba(59, 130, 246, 0.35); }
      .hero-actions { position: relative; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
      .logout-pill-btn {
        border-radius: 12px !important; color: #fca5a5 !important;
        border-color: rgba(248, 113, 113, 0.32) !important;
        background: rgba(239, 68, 68, 0.08) !important;
      }
      .kpi-grid { margin-bottom: 0; }
      .role-kpi { font-size: 1.4rem; }
      .profile-grid { display: grid; grid-template-columns: 1fr 1.15fr; gap: 20px; align-items: start; }
      .col-stack { display: flex; flex-direction: column; gap: 20px; }
      .panel { padding: 22px; }
      .panel-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
      .panel-title { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
      .panel-head .panel-title { margin-bottom: 0; }
      .panel-title i { color: #c084fc; font-size: 1rem; }
      .panel-title h2 { margin: 0; font-size: 1.08rem; font-weight: 700; color: #ffffff; }
      .panel-link { font-size: 0.82rem; font-weight: 600; color: #c084fc; text-decoration: none; }
      .panel-link:hover { text-decoration: underline; }
      .info-list { display: flex; flex-direction: column; gap: 10px; }
      .info-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 4px 0; }
      .info-key { font-size: 0.86rem; color: var(--ce-muted); }
      .info-row code {
        padding: 3px 9px; border-radius: 8px; background: rgba(255, 255, 255, 0.06);
        border: 1px solid var(--ce-border); color: #e2e8f0; font-size: 0.82rem;
      }
      .inline-badges { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }
      .mini-role {
        padding: 2px 9px; border-radius: 999px; font-size: 0.74rem; font-weight: 600;
        background: rgba(168, 85, 247, 0.16); color: #e9d5ff; border: 1px solid rgba(168, 85, 247, 0.3);
      }
      .shortcut-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
      .shortcut-tile {
        display: flex; align-items: center; gap: 12px; padding: 12px 14px;
        border-radius: 14px; text-decoration: none; color: #f8fafc;
        background: rgba(255, 255, 255, 0.04); border: 1px solid var(--ce-border);
        transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;
      }
      .shortcut-tile:hover {
        transform: translateY(-2px); border-color: rgba(168, 85, 247, 0.52);
        background: rgba(168, 85, 247, 0.12);
      }
      .shortcut-tile i {
        width: 36px; height: 36px; border-radius: 10px; flex-shrink: 0;
        display: inline-flex; align-items: center; justify-content: center;
        background: rgba(168, 85, 247, 0.18); color: #c084fc; font-size: 0.95rem;
      }
      .accent-tile { background: var(--ce-gradient-soft); border-color: rgba(168, 85, 247, 0.42); }
      .accent-tile i { background: var(--ce-gradient); color: #ffffff; }
      .shortcut-tile strong, .shortcut-tile small { display: block; line-height: 1.25; }
      .shortcut-tile strong { font-size: 0.88rem; }
      .shortcut-tile small { font-size: 0.74rem; color: var(--ce-muted); margin-top: 2px; }
      .activity-list { display: flex; flex-direction: column; gap: 8px; }
      .activity-row {
        display: flex; align-items: center; justify-content: space-between; gap: 12px;
        padding: 11px 14px; border-radius: 12px; text-decoration: none; color: var(--ce-ink);
        background: rgba(255, 255, 255, 0.035); border: 1px solid var(--ce-border-soft);
        transition: background 0.15s ease, border-color 0.15s ease;
      }
      .activity-row:hover { background: rgba(255, 255, 255, 0.07); border-color: rgba(168, 85, 247, 0.35); }
      .activity-row strong, .activity-row small { display: block; }
      .activity-row small { color: var(--ce-muted); font-size: 0.78rem; margin-top: 2px; }
      .rating-pill {
        display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0;
        padding: 4px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 700;
        background: rgba(251, 191, 36, 0.16); color: #fbbf24; border: 1px solid rgba(251, 191, 36, 0.28);
      }
      .empty-msg { margin: 0; color: var(--ce-muted); font-size: 0.88rem; }
      .empty-msg a { color: #c084fc; font-weight: 600; text-decoration: none; margin-left: 4px; }
      .empty-msg a:hover { text-decoration: underline; }
      @media (max-width: 960px) {
        .profile-grid { grid-template-columns: 1fr; }
        .profile-hero { padding: 20px; }
      }
    `,
  ],
})
export class ProfileComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly clubService = inject(ClubService);
  private readonly eventService = inject(EventService);
  private readonly registrationService = inject(RegistrationService);
  private readonly feedbackService = inject(FeedbackService);

  readonly user = this.auth.currentUser;
  readonly loading = signal(true);
  readonly registrations = signal<Registration[]>([]);
  readonly events = signal<EventModel[]>([]);
  readonly clubs = signal<Club[]>([]);
  readonly memberships = signal<Membership[]>([]);
  readonly feedbacks = signal<FeedbackResponse[]>([]);

  readonly displayRoles = computed<RoleBadge[]>(() => {
    const badges: RoleBadge[] = [];
    if (this.auth.isAdmin()) {
      badges.push({ label: 'Administrateur', icon: 'fa-solid fa-shield-halved', tone: 'admin' });
    }
    if (this.auth.hasAnyRole(['club_manager', 'manager'])) {
      badges.push({ label: 'Responsable Club', icon: 'fa-solid fa-people-group', tone: 'manager' });
    }
    if (badges.length === 0 || this.auth.hasRole('user')) {
      badges.push({ label: 'Étudiant / Membre', icon: 'fa-solid fa-graduation-cap', tone: 'student' });
    }
    return badges;
  });

  readonly primaryRoleLabel = computed(() => {
    if (this.auth.isAdmin()) return 'Admin';
    if (this.auth.hasAnyRole(['club_manager', 'manager'])) return 'Club Manager';
    return 'Étudiant';
  });

  readonly confirmedCount = computed(
    () => this.registrations().filter((r) => r.status === 'CONFIRMED').length
  );

  readonly relatedClubs = computed(() => {
    const u = this.user();
    if (!u) return [];
    const uid = u.id.toLowerCase();
    const uname = u.username.toLowerCase();
    const memberClubIds = new Set(
      this.memberships()
        .filter((m) => m.userId?.toLowerCase() === uid || m.userId?.toLowerCase() === uname)
        .map((m) => m.clubId)
    );
    const matching = this.clubs().filter(
      (c) =>
        (c.id !== undefined && memberClubIds.has(c.id)) ||
        c.ownerUserId?.toLowerCase() === uid ||
        c.ownerUserId?.toLowerCase() === uname ||
        c.responsable?.toLowerCase() === uname
    );
    return matching.length > 0 || !this.auth.isClubManager() ? matching : this.clubs();
  });

  readonly managedClubsCount = computed(() => {
    const u = this.user();
    if (!u) return 0;
    const uid = u.id.toLowerCase();
    const uname = u.username.toLowerCase();
    return this.clubs().filter(
      (c) =>
        c.ownerUserId?.toLowerCase() === uid ||
        c.ownerUserId?.toLowerCase() === uname ||
        c.responsable?.toLowerCase() === uname
    ).length;
  });

  readonly myFeedbacks = computed(() => {
    const sid = this.user()?.numericStudentId;
    if (!sid) return [];
    return this.feedbacks().filter((f) => f.studentId === sid);
  });

  readonly avgRating = computed(() => {
    const list = this.myFeedbacks();
    if (list.length === 0) return '—';
    const avg = list.reduce((sum, item) => sum + item.note, 0) / list.length;
    return `${(Math.round(avg * 10) / 10).toFixed(1)}/5`;
  });

  ngOnInit(): void {
    const u = this.user();
    const userId = u?.id ?? '';
    forkJoin({
      registrations: userId
        ? this.registrationService.getRegistrationsByUser(userId).pipe(catchError(() => of([])))
        : of([]),
      events: this.eventService.getAllEvents().pipe(catchError(() => of([]))),
      clubs: this.clubService.getAllClubs().pipe(catchError(() => of([]))),
      memberships: this.clubService.getAllMemberships().pipe(catchError(() => of([]))),
      feedbacks: this.feedbackService.getAllFeedbacks().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ registrations, events, clubs, memberships, feedbacks }) => {
        this.registrations.set(registrations);
        this.events.set(events);
        this.clubs.set(clubs);
        this.memberships.set(memberships);
        this.feedbacks.set(feedbacks);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  initials(): string {
    const name = this.auth.displayName().trim();
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name ? name.slice(0, 2).toUpperCase() : 'CE';
  }

  eventTitle(eventId?: number): string {
    if (!eventId) return 'Événement';
    return this.events().find((e) => e.id === eventId)?.nom ?? `Événement #${eventId}`;
  }

  eventDate(eventId?: number): string {
    if (!eventId) return '';
    return this.events().find((e) => e.id === eventId)?.date ?? '';
  }
}
