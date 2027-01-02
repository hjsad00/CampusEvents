import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { Club, Membership } from '../../../core/models/club.model';
import { EventModel } from '../../../core/models/event.model';
import { FeedbackResponse } from '../../../core/models/feedback.model';
import { Registration } from '../../../core/models/registration.model';
import { Building, Venue } from '../../../core/models/venue.model';
import { ClubService } from '../../../core/services/club.service';
import { EventService } from '../../../core/services/event.service';
import { FeedbackService } from '../../../core/services/feedback.service';
import { NotificationService } from '../../../core/services/notification.service';
import { RegistrationService } from '../../../core/services/registration.service';
import { VenueService } from '../../../core/services/venue.service';
import { isEventOwnedByUser } from '../../../core/utils/ownership.util';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-container">
      <div class="ce-detail-nav">
        <div class="ce-breadcrumb">
          <a [routerLink]="auth.isAdmin() ? '/admin' : '/'">
            {{ auth.isAdmin() ? 'Contrôle Admin' : 'Accueil' }}
          </a>
          <span>›</span>
          <a [routerLink]="auth.isAdmin() ? '/admin' : '/events'">Événements</a>
          <span>›</span>
          <strong>{{ event()?.nom || 'Détail' }}</strong>
        </div>
        <a mat-stroked-button class="ce-btn-glass back-btn" [routerLink]="auth.isAdmin() ? '/admin' : '/events'">
          <i class="fa-solid fa-arrow-left"></i>
          {{ auth.isAdmin() ? 'Contrôle Admin' : 'Catalogue' }}
        </a>
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement de l'événement..." />
      } @else if (event(); as ev) {
        <!-- IMMERSIVE PHOTOGRAPHIC HERO HEADER + KEY SPECS STRIP -->
        <section class="ce-card ce-detail-hero">
          <div class="ce-hero-cover">
            <img [src]="eventCover(ev)" [alt]="ev.nom" />
            <div class="ce-hero-cover-scrim"></div>

            <div class="ce-hero-top">
              <div class="badge-group">
                <span class="pill-featured"><i class="fa-solid fa-bolt"></i> Événement Campus</span>
                <app-status-badge [status]="ev.statut || 'OUVERT'" />
                @if (isMyEvent()) {
                  <span class="ce-owner-badge">
                    <i class="fa-solid fa-crown"></i> Mon événement
                  </span>
                }
              </div>
              <div class="date-box">
                <span class="date-month">{{ formatMonth(ev.date) }}</span>
                <span class="date-day">{{ formatDay(ev.date) }}</span>
              </div>
            </div>

            <div class="ce-hero-bottom">
              <div>
                <h1>{{ ev.nom }}</h1>
                @if (club(); as cl) {
                  <p class="ce-hero-sub">Organisé par <strong>{{ cl.nom }}</strong></p>
                }
              </div>
              @if (avgNote() > 0) {
                <div class="hero-rating">
                  <i class="fa-solid fa-star"></i>
                  <strong>{{ avgNote() }}</strong>
                  <span>/ 5 ({{ feedbacks().length }} avis)</span>
                </div>
              }
            </div>
          </div>

          <div class="ce-strip-grid">
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i class="fa-regular fa-calendar"></i></span>
              <div><small>Date</small><strong>{{ ev.date }}</strong></div>
            </div>
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i class="fa-solid fa-location-dot"></i></span>
              <div><small>Lieu</small><strong>{{ venue()?.name || ev.lieu }}</strong></div>
            </div>
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i class="fa-solid fa-users"></i></span>
              <div><small>Participants</small><strong>{{ confirmedCount() }} / {{ ev.maxParticipants ?? '∞' }}</strong></div>
            </div>
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i class="fa-solid fa-ticket"></i></span>
              <div><small>Accès</small><strong>Gratuit • Billet QR</strong></div>
            </div>
          </div>
        </section>

        <!-- BALANCED 2-COLUMN WORKSPACE -->
        <div class="ce-detail-body">
          <div class="ce-detail-col">
            <section class="ce-card ce-panel">
              <h2><i class="fa-solid fa-align-left"></i> Présentation de l'événement</h2>
              <p class="desc-txt">
                {{ ev.description || 'Rejoignez la communauté étudiante pour cette rencontre sur le campus.' }}
              </p>
            </section>

            <!-- FEEDBACKS & INTERACTIVE STAR COMPOSER -->
            <section class="ce-card ce-panel">
              <div class="ce-panel-head">
                <h2><i class="fa-solid fa-comments"></i> Avis &amp; Retours ({{ feedbacks().length }})</h2>
                @if (avgNote() > 0) {
                  <span class="avg-score"><i class="fa-solid fa-star"></i> {{ avgNote() }} / 5</span>
                }
              </div>

              @if (feedbacks().length === 0) {
                <div class="empty-reviews">
                  <i class="fa-regular fa-comment-dots"></i>
                  <span>Aucun avis pour le moment — soyez le premier à noter cette séance.</span>
                </div>
              } @else {
                <div class="fb-list">
                  @for (fb of feedbacks(); track fb.idFeedback) {
                    <article class="fb-card">
                      <div class="fb-head">
                        <span class="fb-stars">
                          @for (s of [1, 2, 3, 4, 5]; track s) {
                            <i class="fa-star" [class.fa-solid]="s <= fb.note" [class.fa-regular]="s > fb.note"></i>
                          }
                        </span>
                        <small>{{ fb.dateFeedback | date: 'mediumDate' }}</small>
                      </div>
                      <p>{{ fb.commentaire }}</p>
                    </article>
                  }
                </div>
              }

              <div class="fb-composer">
                <h3>Partager votre avis</h3>
                <form [formGroup]="feedbackForm" (ngSubmit)="submitFeedback()" class="fb-form">
                  <div class="star-picker" role="radiogroup" aria-label="Note sur 5">
                    <span class="muted">Votre note :</span>
                    @for (s of [1, 2, 3, 4, 5]; track s) {
                      <button
                        type="button"
                        class="star-btn"
                        [class.lit]="s <= feedbackForm.controls.note.value"
                        (click)="feedbackForm.patchValue({ note: s })"
                        [attr.aria-label]="s + ' étoile(s)'"
                      >
                        <i class="fa-solid fa-star"></i>
                      </button>
                    }
                    <strong class="star-val">{{ feedbackForm.controls.note.value }}/5</strong>
                  </div>

                  <mat-form-field appearance="outline">
                    <mat-label>Commentaire</mat-label>
                    <textarea matInput rows="2" formControlName="commentaire" maxlength="1000"></textarea>
                  </mat-form-field>

                  <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="feedbackForm.invalid || submittingFb()">
                    <i class="fa-solid fa-paper-plane"></i>
                    Publier mon avis
                  </button>
                </form>
              </div>
            </section>
          </div>

          <!-- RIGHT STICKY SIDEBAR -->
          <aside class="ce-detail-sticky">
            <div class="ce-card ce-panel reg-spotlight">
              <div class="reg-head">
                <h3>Réserver votre place</h3>
                <span class="cap-badge" [class.is-full]="isFull()">
                  {{ isFull() ? 'Complet' : 'Ouvert' }}
                </span>
              </div>

              <div class="capacity-block">
                <div class="cap-labels">
                  <span><i class="fa-solid fa-fire"></i> Remplissage</span>
                  <strong>{{ confirmedCount() }} / {{ ev.maxParticipants ?? '∞' }}</strong>
                </div>
                <div class="cap-track">
                  <div class="cap-fill" [style.width.%]="fillPercent()"></div>
                </div>
                @if (remainingSpots() !== null && !isFull()) {
                  <small class="spots-left">{{ remainingSpots() }} place(s) disponible(s)</small>
                }
              </div>

              @if (myRegistration(); as reg) {
                <div class="my-reg-status">
                  <app-status-badge [status]="reg.status || 'CONFIRMED'" />
                  @if (reg.status === 'WAITLISTED') {
                    <span>Position #{{ reg.position ?? 1 }}</span>
                  }
                </div>
                <div class="action-stack">
                  @if (reg.status === 'CONFIRMED') {
                    <a mat-flat-button class="ce-btn-gradient full-width" routerLink="/student/tickets">
                      <i class="fa-solid fa-qrcode"></i>
                      Voir mon billet QR
                    </a>
                  }
                  @if (reg.status !== 'CANCELLED') {
                    <button mat-stroked-button color="warn" class="full-width" (click)="cancelMyRegistration(reg)">
                      Annuler mon inscription
                    </button>
                  }
                </div>
              }

              @if (!myRegistration() || myRegistration()?.status === 'CANCELLED') {
                <button
                  mat-flat-button
                  class="ce-btn-gradient full-width reg-cta"
                  [disabled]="ev.statut === 'CANCELLED' || submittingReg()"
                  (click)="register()"
                >
                  <i class="fa-solid fa-user-check"></i>
                  {{ isFull() ? "Rejoindre la liste d'attente" : "Confirmer mon inscription" }}
                </button>
              }

              @if (isFull()) {
                <div class="waitlist-note">
                  <i class="fa-solid fa-hourglass-half"></i> Liste d'attente auto ({{ waitlistedCount() }} en attente).
                </div>
              }
            </div>

            <!-- CROSS-LINKS TO CLUB & VENUE DETAILS -->
            <div class="ce-card ce-panel">
              <h2><i class="fa-solid fa-compass"></i> Infos associées</h2>
              <div class="cross-links">
                @if (venue(); as v) {
                  <a class="cross-card" [routerLink]="['/venues', v.id]">
                    <span class="cross-ic"><i class="fa-solid fa-location-dot"></i></span>
                    <div class="cross-info">
                      <small>Salle / Lieu</small>
                      <strong>{{ v.name }}</strong>
                      <span>{{ building()?.name || v.type }} • {{ v.capacity }} pl.</span>
                    </div>
                    <i class="fa-solid fa-chevron-right cross-arr"></i>
                  </a>
                } @else {
                  <div class="cross-card static">
                    <span class="cross-ic"><i class="fa-solid fa-location-dot"></i></span>
                    <div class="cross-info">
                      <small>Lieu</small>
                      <strong>{{ ev.lieu }}</strong>
                    </div>
                  </div>
                }

                @if (club(); as cl) {
                  <a class="cross-card" [routerLink]="['/clubs', cl.id]">
                    <span class="cross-ic alt"><i class="fa-solid fa-people-group"></i></span>
                    <div class="cross-info">
                      <small>Club organisateur</small>
                      <strong>{{ cl.nom }}</strong>
                      <span>Resp. {{ cl.responsable }}</span>
                    </div>
                    <i class="fa-solid fa-chevron-right cross-arr"></i>
                  </a>
                }
              </div>
            </div>

            @if (similarEvents().length > 0) {
              <div class="ce-card ce-panel">
                <div class="ce-panel-head">
                  <h2><i class="fa-solid fa-sparkles"></i> À découvrir</h2>
                  <a routerLink="/events" class="see-link">Voir tout →</a>
                </div>
                <div class="sim-list">
                  @for (sim of similarEvents(); track sim.id; let idx = $index) {
                    <a [routerLink]="['/events', sim.id]" class="sim-item">
                      <img [src]="eventCover(sim, idx)" [alt]="sim.nom" class="sim-thumb" />
                      <div class="sim-info">
                        <small class="sim-date">{{ sim.date }}</small>
                        <strong>{{ sim.nom }}</strong>
                        <small class="muted">{{ sim.lieu }}</small>
                      </div>
                      <i class="fa-solid fa-chevron-right cross-arr"></i>
                    </a>
                  }
                </div>
              </div>
            }
          </aside>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .back-btn { height: 34px; font-size: 0.82rem !important; }
      .badge-group { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .pill-featured { display: inline-flex; align-items: center; gap: 6px; background: rgba(12, 16, 29, 0.8); border: 1px solid rgba(168, 85, 247, 0.45); color: #f3e8ff; padding: 5px 12px; border-radius: 999px; font-size: 0.76rem; font-weight: 700; backdrop-filter: blur(8px); }
      .date-box { background: rgba(12, 16, 29, 0.86); border: 1px solid rgba(255, 255, 255, 0.22); border-radius: 12px; padding: 6px 12px; text-align: center; line-height: 1.1; min-width: 52px; backdrop-filter: blur(8px); }
      .date-month { display: block; font-size: 0.65rem; font-weight: 700; color: #f9a8d4; text-transform: uppercase; }
      .date-day { display: block; font-size: 1.15rem; font-weight: 800; color: #ffffff; }
      .hero-rating { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: rgba(12, 16, 29, 0.82); border: 1px solid rgba(251, 191, 36, 0.4); color: #fde68a; font-size: 0.84rem; }
      .hero-rating i { color: #fbbf24; }
      .desc-txt { margin: 0; color: #cbd5e1; line-height: 1.7; font-size: 0.95rem; }
      .reg-spotlight { border-color: rgba(168, 85, 247, 0.45) !important; box-shadow: 0 18px 44px rgba(2, 6, 23, 0.6), 0 0 28px rgba(168, 85, 247, 0.16); display: flex; flex-direction: column; gap: 14px; }
      .reg-head { display: flex; justify-content: space-between; align-items: center; }
      .reg-head h3 { margin: 0; font-size: 1.12rem; color: #ffffff; }
      .cap-badge { font-size: 0.72rem; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: rgba(34, 197, 94, 0.16); color: #4ade80; border: 1px solid rgba(74, 222, 128, 0.3); }
      .cap-badge.is-full { background: rgba(245, 158, 11, 0.18); color: #fbbf24; border-color: rgba(251, 191, 36, 0.35); }
      .capacity-block { display: flex; flex-direction: column; gap: 6px; }
      .cap-labels { display: flex; justify-content: space-between; font-size: 0.84rem; color: #cbd5e1; }
      .cap-labels i { color: #fb923c; margin-right: 4px; }
      .cap-track { height: 7px; border-radius: 999px; background: rgba(255, 255, 255, 0.1); overflow: hidden; }
      .cap-fill { height: 100%; border-radius: 999px; background: var(--ce-gradient); }
      .spots-left { font-size: 0.78rem; color: #4ade80; font-weight: 600; }
      .my-reg-status { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; border-radius: 10px; background: var(--ce-surface-soft); border: 1px solid var(--ce-border-soft); }
      .action-stack { display: flex; flex-direction: column; gap: 8px; }
      .reg-cta { height: 44px; font-size: 0.94rem !important; }
      .waitlist-note { padding: 10px; border-radius: 10px; background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(251, 191, 36, 0.3); font-size: 0.82rem; color: #fde68a; }
      .avg-score { font-weight: 700; color: #fbbf24; font-size: 0.92rem; }
      .muted { color: var(--ce-muted); font-size: 0.82rem; }
      .empty-reviews { display: flex; align-items: center; gap: 10px; padding: 14px; border-radius: 12px; background: rgba(255, 255, 255, 0.03); color: var(--ce-muted); font-size: 0.88rem; }
      .fb-list { display: flex; flex-direction: column; gap: 10px; }
      .fb-card { padding: 14px; border-radius: 12px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); }
      .fb-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
      .fb-stars { display: inline-flex; gap: 3px; color: #fbbf24; font-size: 0.84rem; }
      .fb-card p { margin: 0; color: #e2e8f0; font-size: 0.9rem; line-height: 1.5; }
      .fb-composer { margin-top: 20px; padding-top: 16px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
      .fb-composer h3 { margin: 0 0 10px; font-size: 1rem; color: #ffffff; }
      .fb-form { display: flex; flex-direction: column; gap: 10px; }
      .star-picker { display: flex; align-items: center; gap: 6px; }
      .star-btn { background: transparent; border: none; color: #475569; cursor: pointer; font-size: 1.15rem; padding: 2px; transition: color 0.15s ease, transform 0.15s ease; }
      .star-btn.lit, .star-btn:hover { color: #fbbf24; transform: scale(1.1); }
      .star-val { font-size: 0.84rem; color: #fbbf24; margin-left: 4px; }
      .cross-links, .sim-list { display: flex; flex-direction: column; gap: 10px; }
      .cross-card, .sim-item { display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit; padding: 11px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.04); border: 1px solid var(--ce-border); transition: border-color 0.16s ease, transform 0.16s ease; }
      .cross-card:not(.static):hover, .sim-item:hover { border-color: var(--ce-border-glow); transform: translateX(3px); }
      .cross-ic { width: 40px; height: 40px; border-radius: 11px; flex-shrink: 0; background: var(--ce-gradient-soft); color: #fb923c; display: inline-flex; align-items: center; justify-content: center; }
      .cross-ic.alt { color: #c084fc; }
      .cross-info, .sim-info { flex: 1; min-width: 0; }
      .cross-info small, .cross-info strong, .cross-info span, .sim-info strong, .sim-info small { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .cross-info small { font-size: 0.7rem; color: var(--ce-muted); text-transform: uppercase; letter-spacing: 0.04em; }
      .cross-info strong { font-size: 0.92rem; color: #ffffff; }
      .cross-info span { font-size: 0.8rem; color: var(--ce-ink-soft); }
      .cross-arr { color: var(--ce-muted); font-size: 0.8rem; }
      .see-link { text-decoration: none; color: #c084fc; font-size: 0.84rem; font-weight: 600; }
      .sim-thumb { width: 58px; height: 44px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
      .sim-date { color: #f9a8d4; font-weight: 700; font-size: 0.72rem; }
    `,
  ],
})
export class EventDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly clubService = inject(ClubService);
  private readonly eventService = inject(EventService);
  private readonly venueService = inject(VenueService);
  private readonly registrationService = inject(RegistrationService);
  private readonly feedbackService = inject(FeedbackService);
  readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  readonly loading = signal(true);
  readonly submittingReg = signal(false);
  readonly submittingFb = signal(false);

  readonly event = signal<EventModel | null>(null);
  readonly similarEvents = signal<EventModel[]>([]);
  readonly club = signal<Club | null>(null);
  readonly memberships = signal<Membership[]>([]);
  readonly venue = signal<Venue | null>(null);
  readonly building = signal<Building | null>(null);
  readonly registrations = signal<Registration[]>([]);
  readonly feedbacks = signal<FeedbackResponse[]>([]);

  readonly confirmedCount = computed(
    () => this.registrations().filter((r) => r.status === 'CONFIRMED').length
  );
  readonly waitlistedCount = computed(
    () => this.registrations().filter((r) => r.status === 'WAITLISTED').length
  );
  readonly isFull = computed(() => {
    const max = this.event()?.maxParticipants;
    return typeof max === 'number' && max > 0 && this.confirmedCount() >= max;
  });
  readonly remainingSpots = computed(() => {
    const max = this.event()?.maxParticipants;
    if (typeof max !== 'number' || max <= 0) return null;
    return Math.max(0, max - this.confirmedCount());
  });
  readonly fillPercent = computed(() => {
    const max = this.event()?.maxParticipants;
    if (!max || max <= 0) return 28;
    return Math.min(100, Math.round((this.confirmedCount() / max) * 100));
  });
  readonly avgNote = computed(() => {
    const list = this.feedbacks();
    if (list.length === 0) return 0;
    const sum = list.reduce((acc, f) => acc + f.note, 0);
    return Math.round((sum / list.length) * 10) / 10;
  });
  readonly isMyEvent = computed(() =>
    isEventOwnedByUser(
      this.event(),
      this.club() ? [this.club()!] : [],
      this.auth.currentUser(),
      this.memberships()
    )
  );
  readonly myRegistration = computed(() => {
    const uid = this.auth.currentUser()?.id;
    if (!uid) return null;
    const list = this.registrations().filter((r) => r.userId === uid);
    return list.find((r) => r.status !== 'CANCELLED') ?? list[0] ?? null;
  });

  readonly feedbackForm = this.fb.nonNullable.group({
    note: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    commentaire: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  private eventId = 0;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.eventId = Number(params.get('id'));
      this.loadAll();
    });
  }

  private loadAll(): void {
    if (!this.auth.isAuthenticated()) {
      this.event.set(null);
      this.similarEvents.set([]);
      this.club.set(null);
      this.venue.set(null);
      this.building.set(null);
      this.registrations.set([]);
      this.feedbacks.set([]);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    forkJoin({
      event: this.eventService.getEventById(this.eventId),
      allEvents: this.eventService.getAllEvents().pipe(catchError(() => of([]))),
      clubs: this.clubService.getAllClubs().pipe(catchError(() => of([]))),
      memberships: this.clubService.getAllMemberships().pipe(catchError(() => of([]))),
      venues: this.venueService.getAllVenues().pipe(catchError(() => of([]))),
      buildings: this.venueService.getAllBuildings().pipe(catchError(() => of([]))),
      registrations: this.registrationService
        .getRegistrationsByEvent(this.eventId)
        .pipe(catchError(() => of([]))),
      feedbacks: this.feedbackService
        .getFeedbacksByEvent(this.eventId)
        .pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ event, allEvents, clubs, memberships, venues, buildings, registrations, feedbacks }) => {
        this.event.set(event);
        this.similarEvents.set(allEvents.filter((e) => e.id !== event.id).slice(0, 3));
        this.club.set(clubs.find((c) => c.id === event.clubId) ?? null);
        this.memberships.set(memberships);
        const foundVenue = venues.find((v) => v.id === event.venueId) ?? null;
        this.venue.set(foundVenue);
        this.building.set(
          foundVenue ? buildings.find((b) => b.id === foundVenue.buildingId) ?? null : null
        );
        this.registrations.set(registrations);
        this.feedbacks.set(feedbacks);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  eventCover(ev: EventModel, index = 0): string {
    const text = (ev.nom ?? '').toLowerCase();
    if (text.includes('hack') || text.includes('tech') || text.includes('ia')) {
      return 'images/vibe-hackathon.jpg';
    }
    if (text.includes('forum') || text.includes('club') || text.includes('atelier')) {
      return 'images/vibe-clubs.jpg';
    }
    if (text.includes('sport') || text.includes('tournoi')) {
      return 'images/vibe-sports.jpg';
    }
    if (text.includes('gala') || text.includes('concert') || text.includes('festival')) {
      return 'images/vibe-festival.jpg';
    }
    const covers = [
      'images/vibe-hackathon.jpg',
      'images/vibe-clubs.jpg',
      'images/vibe-festival.jpg',
      'images/vibe-sports.jpg',
    ];
    return covers[index % covers.length];
  }

  formatMonth(dateStr?: string): string {
    if (!dateStr) return 'EVT';
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return 'EVT';
    return parsed.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '').toUpperCase();
  }

  formatDay(dateStr?: string): string {
    if (!dateStr) return '—';
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr.slice(0, 2);
    return String(parsed.getDate()).padStart(2, '0');
  }

  register(): void {
    const uid = this.auth.currentUser()?.id;
    if (!uid) return;
    this.submittingReg.set(true);

    const waitlist = this.isFull();
    const payload: Registration = {
      eventId: this.eventId,
      userId: uid,
      status: waitlist ? 'WAITLISTED' : 'CONFIRMED',
      position: waitlist ? this.waitlistedCount() + 1 : null,
    };

    this.registrationService.createRegistration(payload).subscribe({
      next: (created) => {
        this.submittingReg.set(false);
        if (created.status === 'WAITLISTED') {
          this.notifications.warning(
            `Événement complet : ajouté en liste d'attente (position #${created.position ?? 1}).`
          );
        } else {
          this.notifications.success('Inscription confirmée ! Votre billet QR a été généré.');
        }
        this.loadAll();
      },
      error: () => this.submittingReg.set(false),
    });
  }

  cancelMyRegistration(reg: Registration): void {
    if (!reg.id) return;
    this.registrationService.cancelRegistration(reg.id).subscribe(() => {
      this.notifications.success('Inscription annulée.');
      this.loadAll();
    });
  }

  submitFeedback(): void {
    if (this.feedbackForm.invalid) return;
    const studentId = this.auth.currentUser()?.numericStudentId ?? 1;
    const val = this.feedbackForm.getRawValue();
    this.submittingFb.set(true);

    this.feedbackService
      .addFeedback({
        note: val.note,
        commentaire: val.commentaire.trim(),
        eventId: this.eventId,
        studentId,
      })
      .subscribe({
        next: () => {
          this.submittingFb.set(false);
          this.feedbackForm.reset({ note: 5, commentaire: '' });
          this.notifications.success('Merci ! Votre feedback a été enregistré.');
          this.loadAll();
        },
        error: () => this.submittingFb.set(false),
      });
  }
}
