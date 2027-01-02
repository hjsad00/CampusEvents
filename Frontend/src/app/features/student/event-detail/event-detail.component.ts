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
import { Club } from '../../../core/models/club.model';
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
      <div class="top-nav-row">
        <div class="breadcrumb">
          <a routerLink="/">Accueil</a><span>›</span>
          <a routerLink="/events">Événements</a><span>›</span>
          <strong>{{ event()?.nom || 'Détail' }}</strong>
        </div>
        <a mat-stroked-button class="ce-btn-glass back-btn" routerLink="/events">
          <i class="fa-solid fa-arrow-left"></i>
          Tous les événements
        </a>
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement de l'événement..." />
      } @else if (event(); as ev) {
        <!-- PHOTOGRAPHIC EVENT SHOWCASE HERO -->
        <section class="ce-card detail-hero">
          <div class="hero-media">
            <img [src]="eventCover(ev)" [alt]="ev.nom" />
            <div class="hero-media-scrim"></div>
            <div class="hero-media-top">
              <div class="hero-badges">
                <span class="pill-featured"><i class="fa-solid fa-bolt"></i> CampusEvents</span>
                <app-status-badge [status]="ev.statut || 'OUVERT'" />
              </div>
              <div class="date-box">
                <span class="date-month">{{ formatMonth(ev.date) }}</span>
                <span class="date-day">{{ formatDay(ev.date) }}</span>
              </div>
            </div>
          </div>

          <div class="detail-grid">
            <div class="detail-main">
              <h1>{{ ev.nom }}</h1>

              <div class="quick-meta">
                <span><i class="fa-regular fa-calendar"></i> {{ ev.date }}</span>
                <span><i class="fa-solid fa-location-dot"></i> {{ ev.lieu }}</span>
                @if (club(); as cl) {
                  <span><i class="fa-solid fa-users"></i> {{ cl.nom }}</span>
                }
                @if (avgNote() > 0) {
                  <span class="rating-chip"><i class="fa-solid fa-star"></i> {{ avgNote() }} / 5</span>
                }
              </div>

              <div class="about-event-box">
                <h3>À propos de cet événement</h3>
                <p class="hero-desc">{{ ev.description || 'Rejoignez la communauté étudiante pour cet événement sur le campus.' }}</p>
              </div>
            </div>

            <!-- STICKY REGISTRATION CARD -->
            <aside class="reg-glass-card">
              <div class="reg-head">
                <h3>Votre place</h3>
                <span class="cap-badge" [class.is-full]="isFull()">
                  {{ isFull() ? 'Complet' : 'Disponible' }}
                </span>
              </div>

              <div class="capacity-block">
                <div class="cap-labels">
                  <span><i class="fa-solid fa-fire"></i> {{ confirmedCount() }} inscrits</span>
                  <strong>{{ ev.maxParticipants ? confirmedCount() + ' / ' + ev.maxParticipants : 'Illimité' }}</strong>
                </div>
                <div class="cap-track">
                  <div class="cap-fill" [style.width.%]="fillPercent()"></div>
                </div>
                @if (remainingSpots() !== null && !isFull()) {
                  <small class="spots-left">{{ remainingSpots() }} place(s) restante(s)</small>
                }
              </div>

              <div class="summary-rows">
                <div><span>Date</span><strong>{{ ev.date }}</strong></div>
                <div><span>Lieu</span><strong>{{ ev.lieu }}</strong></div>
                <div><span>Tarif</span><strong>Gratuit • Étudiants</strong></div>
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
                  <i class="fa-solid fa-hourglass-half"></i> Liste d'attente automatique ({{ waitlistedCount() }} en attente).
                </div>
              }
            </aside>
          </div>
        </section>

        <div class="lower-grid">
          <!-- REVIEWS & INTERACTIVE STAR FORM -->
          <div class="ce-card panel">
            <div class="panel-head">
              <h2>Avis &amp; Retours ({{ feedbacks().length }})</h2>
              @if (avgNote() > 0) {
                <span class="avg-score"><i class="fa-solid fa-star"></i> {{ avgNote() }} / 5</span>
              }
            </div>

            @if (feedbacks().length === 0) {
              <div class="empty-reviews">
                <i class="fa-regular fa-comment-dots"></i>
                <span>Soyez le premier à partager votre avis sur cette séance.</span>
              </div>
            } @else {
              <div class="fb-list">
                @for (fb of feedbacks(); track fb.idFeedback) {
                  <div class="fb-card">
                    <div class="fb-head">
                      <span class="fb-stars">
                        @for (s of [1, 2, 3, 4, 5]; track s) {
                          <i class="fa-star" [class.fa-solid]="s <= fb.note" [class.fa-regular]="s > fb.note"></i>
                        }
                      </span>
                      <small>{{ fb.dateFeedback | date: 'mediumDate' }}</small>
                    </div>
                    <p>{{ fb.commentaire }}</p>
                  </div>
                }
              </div>
            }

            <div class="fb-composer">
              <h3>Laisser un avis</h3>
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
                  <mat-label>Votre commentaire</mat-label>
                  <textarea matInput rows="2" formControlName="commentaire" maxlength="1000"></textarea>
                </mat-form-field>

                <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="feedbackForm.invalid || submittingFb()">
                  <i class="fa-solid fa-paper-plane"></i>
                  Publier mon avis
                </button>
              </form>
            </div>
          </div>

          <div class="right-col-stack">
            <div class="ce-card panel">
              <h2>Lieu &amp; Accès</h2>
              <div class="venue-box">
                <div class="venue-pin"><i class="fa-solid fa-location-dot"></i></div>
                <div>
                  <strong>{{ venue()?.name || ev.lieu }}</strong>
                  @if (building(); as b) {
                    <div class="muted">{{ b.name }} • {{ b.address }}</div>
                  } @else {
                    <div class="muted">Campus Universitaire</div>
                  }
                  @if (venue(); as v) {
                    <div class="venue-tags">
                      <span>{{ v.type }}</span>
                      <span>{{ v.capacity }} places</span>
                    </div>
                  }
                </div>
              </div>

              @if (club(); as cl) {
                <div class="club-box">
                  <div class="venue-pin club"><i class="fa-solid fa-people-group"></i></div>
                  <div>
                    <strong>{{ cl.nom }}</strong>
                    <div class="muted">Resp. {{ cl.responsable }}</div>
                  </div>
                </div>
              }
            </div>

            @if (similarEvents().length > 0) {
              <div class="ce-card panel">
                <div class="panel-head">
                  <h2>À découvrir aussi</h2>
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
                      <i class="fa-solid fa-chevron-right sim-arrow"></i>
                    </a>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .top-nav-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
      .breadcrumb { display: flex; align-items: center; gap: 8px; font-size: 0.88rem; color: var(--ce-muted); }
      .breadcrumb a { text-decoration: none; color: #c084fc; }
      .back-btn { height: 34px; font-size: 0.82rem !important; }
      .detail-hero { overflow: hidden; margin-bottom: 24px; border-color: rgba(255, 255, 255, 0.14); }
      .hero-media { position: relative; height: 220px; overflow: hidden; background: #0f162a; }
      .hero-media img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
      .hero-media-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(12, 16, 29, 0.35) 0%, rgba(12, 16, 29, 0.15) 45%, rgba(19, 25, 46, 0.98) 100%); }
      .hero-media-top { position: relative; z-index: 2; padding: 18px 24px; display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
      .hero-badges { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .pill-featured { display: inline-flex; align-items: center; gap: 6px; background: rgba(12, 16, 29, 0.78); border: 1px solid rgba(168, 85, 247, 0.45); color: #f3e8ff; padding: 5px 12px; border-radius: 999px; font-size: 0.76rem; font-weight: 700; backdrop-filter: blur(8px); }
      .date-box { background: rgba(12, 16, 29, 0.85); border: 1px solid rgba(255, 255, 255, 0.22); border-radius: 12px; padding: 6px 12px; text-align: center; line-height: 1.1; min-width: 52px; backdrop-filter: blur(8px); }
      .date-month { display: block; font-size: 0.65rem; font-weight: 700; color: #f9a8d4; text-transform: uppercase; }
      .date-day { display: block; font-size: 1.15rem; font-weight: 800; color: #ffffff; }
      .detail-grid { padding: 8px 26px 28px; display: grid; grid-template-columns: 1.32fr 0.68fr; gap: 28px; align-items: start; }
      .detail-main h1 { margin: 0 0 12px; font-size: clamp(1.65rem, 3vw, 2.3rem); font-weight: 800; color: #ffffff; }
      .quick-meta { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 18px; }
      .quick-meta span { display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px; border-radius: 999px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); font-size: 0.84rem; color: #e2e8f0; }
      .quick-meta i { color: #fb923c; }
      .rating-chip i { color: #fbbf24; }
      .about-event-box { padding: 18px; border-radius: 14px; background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); }
      .about-event-box h3 { margin: 0 0 8px; font-size: 1rem; color: #ffffff; }
      .hero-desc { margin: 0; color: #cbd5e1; line-height: 1.65; font-size: 0.94rem; }
      .reg-glass-card { background: rgba(12, 16, 29, 0.8); border: 1px solid rgba(168, 85, 247, 0.35); border-radius: 16px; padding: 20px; box-shadow: 0 16px 36px rgba(2, 6, 23, 0.55); display: flex; flex-direction: column; gap: 14px; }
      .reg-head { display: flex; justify-content: space-between; align-items: center; }
      .reg-head h3 { margin: 0; font-size: 1.08rem; color: #ffffff; }
      .cap-badge { font-size: 0.72rem; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: rgba(34, 197, 94, 0.16); color: #4ade80; border: 1px solid rgba(74, 222, 128, 0.3); }
      .cap-badge.is-full { background: rgba(245, 158, 11, 0.18); color: #fbbf24; border-color: rgba(251, 191, 36, 0.35); }
      .capacity-block { display: flex; flex-direction: column; gap: 6px; }
      .cap-labels { display: flex; justify-content: space-between; font-size: 0.82rem; color: #cbd5e1; }
      .cap-labels i { color: #fb923c; margin-right: 4px; }
      .cap-track { height: 7px; border-radius: 999px; background: rgba(255, 255, 255, 0.1); overflow: hidden; }
      .cap-fill { height: 100%; border-radius: 999px; background: var(--ce-gradient); transition: width 0.3s ease; }
      .spots-left { font-size: 0.76rem; color: #4ade80; font-weight: 600; }
      .summary-rows { border-top: 1px solid rgba(255, 255, 255, 0.08); border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding: 10px 0; display: flex; flex-direction: column; gap: 6px; }
      .summary-rows div { display: flex; justify-content: space-between; font-size: 0.84rem; }
      .summary-rows span { color: var(--ce-muted); }
      .my-reg-status { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; border-radius: 10px; background: var(--ce-surface-soft); border: 1px solid var(--ce-border-soft); }
      .action-stack { display: flex; flex-direction: column; gap: 8px; }
      .reg-cta { height: 44px; font-size: 0.94rem !important; }
      .waitlist-note { padding: 10px; border-radius: 10px; background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(251, 191, 36, 0.3); font-size: 0.82rem; color: #fde68a; }
      .lower-grid { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 22px; align-items: start; }
      .right-col-stack { display: flex; flex-direction: column; gap: 20px; }
      .panel { padding: 22px; }
      .panel h2 { margin: 0 0 12px; font-size: 1.18rem; color: #ffffff; }
      .panel-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
      .panel-head h2 { margin: 0; }
      .avg-score { font-weight: 700; color: #fbbf24; }
      .muted { color: var(--ce-muted); font-size: 0.84rem; }
      .empty-reviews { display: flex; align-items: center; gap: 10px; padding: 14px; border-radius: 12px; background: rgba(255, 255, 255, 0.03); color: var(--ce-muted); font-size: 0.88rem; }
      .fb-list { display: flex; flex-direction: column; gap: 10px; }
      .fb-card { padding: 12px 14px; border-radius: 12px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); }
      .fb-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
      .fb-stars { display: inline-flex; gap: 3px; color: #fbbf24; font-size: 0.82rem; }
      .fb-card p { margin: 0; color: #e2e8f0; font-size: 0.9rem; line-height: 1.5; }
      .fb-composer { margin-top: 20px; padding-top: 16px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
      .fb-composer h3 { margin: 0 0 10px; font-size: 1rem; color: #ffffff; }
      .fb-form { display: flex; flex-direction: column; gap: 10px; }
      .star-picker { display: flex; align-items: center; gap: 6px; }
      .star-btn { background: transparent; border: none; color: #475569; cursor: pointer; font-size: 1.15rem; padding: 2px; transition: color 0.15s ease, transform 0.15s ease; }
      .star-btn.lit, .star-btn:hover { color: #fbbf24; transform: scale(1.1); }
      .star-val { font-size: 0.84rem; color: #fbbf24; margin-left: 4px; }
      .venue-box, .club-box { display: flex; gap: 14px; align-items: center; padding: 12px; border-radius: 14px; background: var(--ce-surface-soft); border: 1px solid var(--ce-border); }
      .club-box { margin-top: 10px; }
      .venue-pin { width: 44px; height: 44px; border-radius: 12px; background: var(--ce-gradient-soft); color: #fb923c; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .venue-pin.club { color: #c084fc; }
      .venue-tags { display: flex; gap: 6px; margin-top: 5px; }
      .venue-tags span { font-size: 0.72rem; padding: 2px 8px; border-radius: 999px; background: rgba(255, 255, 255, 0.07); color: #cbd5e1; }
      .see-link { text-decoration: none; color: #c084fc; font-size: 0.84rem; font-weight: 600; }
      .sim-list { display: flex; flex-direction: column; gap: 10px; }
      .sim-item { display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit; padding: 10px; border-radius: 12px; background: var(--ce-surface-soft); border: 1px solid var(--ce-border); transition: border-color 0.15s ease, transform 0.15s ease; }
      .sim-item:hover { border-color: var(--ce-border-glow); transform: translateX(2px); }
      .sim-thumb { width: 64px; height: 48px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
      .sim-info { flex: 1; min-width: 0; }
      .sim-info strong, .sim-info small { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .sim-date { color: #f9a8d4; font-weight: 700; font-size: 0.72rem; }
      .sim-arrow { color: var(--ce-muted); font-size: 0.8rem; }
      @media (max-width: 960px) { .detail-grid, .lower-grid { grid-template-columns: 1fr; } .detail-grid { padding: 12px 18px 22px; } }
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
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  readonly loading = signal(true);
  readonly submittingReg = signal(false);
  readonly submittingFb = signal(false);

  readonly event = signal<EventModel | null>(null);
  readonly similarEvents = signal<EventModel[]>([]);
  readonly club = signal<Club | null>(null);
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
      venues: this.venueService.getAllVenues().pipe(catchError(() => of([]))),
      buildings: this.venueService.getAllBuildings().pipe(catchError(() => of([]))),
      registrations: this.registrationService
        .getRegistrationsByEvent(this.eventId)
        .pipe(catchError(() => of([]))),
      feedbacks: this.feedbackService
        .getFeedbacksByEvent(this.eventId)
        .pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ event, allEvents, clubs, venues, buildings, registrations, feedbacks }) => {
        this.event.set(event);
        this.similarEvents.set(allEvents.filter((e) => e.id !== event.id).slice(0, 3));
        this.club.set(clubs.find((c) => c.id === event.clubId) ?? null);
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
    if (!this.auth.isAuthenticated()) {
      this.notifications.warning('Connectez-vous pour vous inscrire à cet événement.');
      void this.auth.login(`/events/${this.eventId}`);
      return;
    }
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
    if (!this.auth.isAuthenticated()) {
      this.notifications.warning('Connectez-vous pour publier un avis.');
      void this.auth.login(`/events/${this.eventId}`);
      return;
    }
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
