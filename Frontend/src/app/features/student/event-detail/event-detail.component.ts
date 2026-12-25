import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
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
    MatSelectModule,
    MatIconModule,
    MatDividerModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-container">
      <div class="breadcrumb">
        <a routerLink="/">Accueil</a><span>›</span>
        <a routerLink="/events">Événements</a><span>›</span>
        <strong>{{ event()?.nom || 'Détail' }}</strong>
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement de l'événement..." />
      } @else if (event(); as ev) {
        <section class="ce-card hero-banner">
          <div class="banner-left">
            <span class="pill-featured">✨ Événement CampusEvents</span>
            <h1>{{ ev.nom }}</h1>
            @if (club(); as cl) {
              <div class="org-pill">Organisé par <strong>{{ cl.nom }}</strong> • Resp. {{ cl.responsable }}</div>
            }
            <div class="meta-items">
              <span><mat-icon>calendar_today</mat-icon> {{ ev.date }}</span>
              <span><mat-icon>place</mat-icon> {{ ev.lieu }}</span>
              <span><app-status-badge [status]="ev.statut || 'OUVERT'" /></span>
            </div>
            <p class="hero-desc">{{ ev.description }}</p>
          </div>

          <div class="reg-glass-card">
            <h3>Inscription à l'événement</h3>
            <p class="places-txt">
              🔥 {{ confirmedCount() }} / {{ ev.maxParticipants ?? '∞' }} inscrits confirmés
            </p>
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
                    <mat-icon>qr_code_2</mat-icon>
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
                class="ce-btn-gradient full-width"
                [disabled]="ev.statut === 'CANCELLED' || submittingReg()"
                (click)="register()"
              >
                <mat-icon>how_to_reg</mat-icon>
                {{ isFull() ? "S'inscrire sur la liste d'attente" : "S'inscrire à l'événement" }}
              </button>
            }

            @if (isFull()) {
              <div class="waitlist-note">
                ⚠️ <strong>Événement complet !</strong> Inscription automatique en liste d'attente ({{ waitlistedCount() }} en attente).
              </div>
            }
          </div>
        </section>

        <div class="lower-grid">
          <div class="ce-card panel">
            <div class="panel-head">
              <h2>Avis & Retours ({{ feedbacks().length }})</h2>
              @if (avgNote() > 0) {
                <span class="avg-score">★ {{ avgNote() }} / 5</span>
              }
            </div>

            @if (feedbacks().length === 0) {
              <p class="muted">Aucun feedback publié pour le moment.</p>
            } @else {
              @for (fb of feedbacks(); track fb.idFeedback) {
                <div class="fb-item">
                  <div class="fb-head">
                    <strong>Note : {{ fb.note }} / 5</strong>
                    <small>{{ fb.dateFeedback | date: 'short' }}</small>
                  </div>
                  <p>{{ fb.commentaire }}</p>
                  <mat-divider />
                </div>
              }
            }

            <h3 style="margin: 18px 0 6px">Laisser un avis</h3>
            <form [formGroup]="feedbackForm" (ngSubmit)="submitFeedback()" class="fb-form">
              <mat-form-field appearance="outline">
                <mat-label>Note (1 à 5)</mat-label>
                <mat-select formControlName="note">
                  @for (n of [5, 4, 3, 2, 1]; track n) {
                    <mat-option [value]="n">{{ n }} / 5</mat-option>
                  }
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Commentaire</mat-label>
                <textarea matInput rows="2" formControlName="commentaire" maxlength="1000"></textarea>
              </mat-form-field>

              <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="feedbackForm.invalid || submittingFb()">
                <mat-icon>send</mat-icon>
                Envoyer mon avis
              </button>
            </form>
          </div>

          <div class="right-col-stack">
            <div class="ce-card panel">
              <h2>Lieu & Accès</h2>
              <div class="venue-box">
                <div class="venue-pin"><mat-icon>location_on</mat-icon></div>
                <div>
                  <strong>{{ venue()?.name || ev.lieu }}</strong>
                  @if (building(); as b) {
                    <div class="muted">{{ b.name }} • {{ b.address }}</div>
                  } @else {
                    <div class="muted">Campus Universitaire</div>
                  }
                  @if (venue(); as v) {
                    <div class="muted">{{ v.type }} • Capacité {{ v.capacity }} places</div>
                  }
                </div>
              </div>
            </div>

            @if (similarEvents().length > 0) {
              <div class="ce-card panel">
                <div class="panel-head">
                  <h2>Événements similaires</h2>
                  <a routerLink="/events" class="see-link">Voir tout →</a>
                </div>
                <div class="sim-list">
                  @for (sim of similarEvents(); track sim.id) {
                    <a [routerLink]="['/events', sim.id]" class="sim-item">
                      <div>
                        <small class="sim-date">{{ sim.date }}</small>
                        <strong>{{ sim.nom }}</strong>
                        <small class="muted">{{ sim.lieu }}</small>
                      </div>
                      <mat-icon>chevron_right</mat-icon>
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
      .breadcrumb { display: flex; align-items: center; gap: 8px; font-size: 0.88rem; color: #64748b; margin-bottom: 16px; }
      .breadcrumb a { text-decoration: none; color: #475569; }
      .hero-banner {
        padding: 28px; display: grid; grid-template-columns: 1.3fr 0.7fr; gap: 28px;
        background: radial-gradient(circle at 80% 30%, rgba(244, 114, 182, 0.2), transparent 50%),
                    radial-gradient(circle at 95% 80%, rgba(96, 165, 250, 0.22), transparent 45%), #fff;
        margin-bottom: 24px;
      }
      .pill-featured { display: inline-block; background: #fff7ed; border: 1px solid #fed7aa; color: #9a3412; padding: 4px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 600; margin-bottom: 10px; }
      .banner-left h1 { margin: 0 0 10px; font-size: clamp(1.7rem, 3vw, 2.3rem); font-weight: 800; }
      .org-pill { display: inline-block; background: #f1f5f9; padding: 5px 12px; border-radius: 999px; font-size: 0.86rem; margin-bottom: 14px; }
      .meta-items { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; font-size: 0.9rem; color: #334155; margin-bottom: 14px; }
      .meta-items span { display: inline-flex; align-items: center; gap: 6px; }
      .meta-items mat-icon { font-size: 18px; width: 18px; height: 18px; color: #c21875; }
      .hero-desc { margin: 0; color: #475569; line-height: 1.6; }
      .reg-glass-card { background: rgba(255, 255, 255, 0.92); border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 10px 24px rgba(15, 23, 42, 0.06); display: flex; flex-direction: column; gap: 12px; }
      .reg-glass-card h3 { margin: 0; font-size: 1.1rem; }
      .places-txt { margin: 0; font-size: 0.86rem; font-weight: 600; color: #b45309; }
      .summary-rows div { display: flex; justify-content: space-between; font-size: 0.86rem; padding: 3px 0; }
      .summary-rows span { color: #64748b; }
      .my-reg-status { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; border-radius: 10px; background: #f8fafc; }
      .action-stack { display: flex; flex-direction: column; gap: 8px; }
      .waitlist-note { padding: 10px; border-radius: 10px; background: #fffbeb; border: 1px solid #fde68a; font-size: 0.82rem; color: #92400e; }
      .lower-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: 22px; align-items: start; }
      .right-col-stack { display: flex; flex-direction: column; gap: 20px; }
      .panel { padding: 22px; }
      .panel h2 { margin: 0 0 10px; font-size: 1.2rem; }
      .panel-head { display: flex; justify-content: space-between; align-items: center; }
      .avg-score { font-weight: 700; color: #d97706; }
      .muted { color: #64748b; font-size: 0.86rem; }
      .fb-form { display: flex; flex-direction: column; gap: 10px; }
      .fb-item { padding: 8px 0; }
      .fb-head { display: flex; justify-content: space-between; margin-bottom: 4px; }
      .venue-box { display: flex; gap: 14px; align-items: center; padding: 12px; border-radius: 14px; background: #f8fafc; border: 1px solid #e2e8f0; }
      .venue-pin { width: 46px; height: 46px; border-radius: 12px; background: var(--ce-gradient-soft); color: #c21875; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .see-link { text-decoration: none; color: #c21875; font-size: 0.86rem; font-weight: 600; }
      .sim-list { display: flex; flex-direction: column; gap: 8px; }
      .sim-item { display: flex; justify-content: space-between; align-items: center; text-decoration: none; color: inherit; padding: 10px 12px; border-radius: 12px; background: #f8fafc; border: 1px solid #e2e8f0; }
      .sim-item strong, .sim-item small { display: block; }
      .sim-date { color: #c21875; font-weight: 600; font-size: 0.74rem; }
      @media (max-width: 900px) { .hero-banner { grid-template-columns: 1fr; } }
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
