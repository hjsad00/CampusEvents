import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { EventModel } from '../../../core/models/event.model';
import { Building, Venue, VenueBooking } from '../../../core/models/venue.model';
import { EventService } from '../../../core/services/event.service';
import { VenueService } from '../../../core/services/venue.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-venue-detail',
  standalone: true,
  imports: [RouterLink, MatButtonModule, PageLoaderComponent, StatusBadgeComponent],
  template: `
    <div class="page-container">
      <div class="ce-detail-nav">
        <div class="ce-breadcrumb">
          <a routerLink="/">Accueil</a><span>›</span>
          <a routerLink="/venues">Salles</a><span>›</span>
          <strong>{{ venue()?.name || 'Détail' }}</strong>
        </div>
        <a mat-stroked-button class="ce-btn-glass back-btn" routerLink="/venues">
          <i class="fa-solid fa-arrow-left"></i>
          Toutes les salles
        </a>
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement de la salle..." />
      } @else if (venue(); as v) {
        <section class="ce-card ce-detail-hero">
          <div class="ce-hero-cover">
            <img [src]="venueCover(v.type)" [alt]="v.name" />
            <div class="ce-hero-cover-scrim"></div>

            <div class="ce-hero-top">
              <span class="type-pill"><i [class]="typeIcon(v.type)"></i> {{ v.type }}</span>
              <app-status-badge [status]="v.status || 'ACTIVE'" />
            </div>

            <div class="ce-hero-bottom">
              <div>
                <h1>{{ v.name }}</h1>
                @if (building(); as b) {
                  <p class="ce-hero-sub">{{ b.name }} • {{ b.address }}</p>
                }
              </div>
              <div class="cap-pill">
                <i class="fa-solid fa-users"></i>
                <strong>{{ v.capacity }}</strong> places max
              </div>
            </div>
          </div>

          <div class="ce-strip-grid">
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i [class]="typeIcon(v.type)"></i></span>
              <div><small>Type d'espace</small><strong>{{ v.type }}</strong></div>
            </div>
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i class="fa-solid fa-users"></i></span>
              <div><small>Capacité</small><strong>{{ v.capacity }} places</strong></div>
            </div>
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i class="fa-solid fa-building"></i></span>
              <div><small>Bâtiment</small><strong>{{ building()?.name || 'Bâtiment #' + v.buildingId }}</strong></div>
            </div>
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i class="fa-regular fa-calendar-check"></i></span>
              <div><small>Réservations</small><strong>{{ venueBookings().length }} créneau(x)</strong></div>
            </div>
          </div>
        </section>

        <div class="ce-detail-body">
          <div class="ce-detail-col">
            <section class="ce-card ce-panel">
              <h2><i class="fa-solid fa-calendar-days"></i> Événements programmés ({{ venueEvents().length }})</h2>
              @if (venueEvents().length === 0) {
                <p class="muted">Aucun événement prévu dans cette salle pour le moment.</p>
              } @else {
                <div class="ev-cards-list">
                  @for (ev of venueEvents(); track ev.id; let idx = $index) {
                    <a class="ev-row-card" [routerLink]="['/events', ev.id]">
                      <img [src]="eventCover(ev, idx)" [alt]="ev.nom" class="ev-thumb" />
                      <div class="ev-row-info">
                        <small class="ev-date">{{ ev.date }} • {{ ev.maxParticipants ?? v.capacity }} places</small>
                        <strong>{{ ev.nom }}</strong>
                      </div>
                      <div class="ev-row-right">
                        <app-status-badge [status]="ev.statut || 'OUVERT'" />
                        <i class="fa-solid fa-chevron-right"></i>
                      </div>
                    </a>
                  }
                </div>
              }
            </section>

            <section class="ce-card ce-panel">
              <h2><i class="fa-solid fa-clock"></i> Créneaux réservés ({{ venueBookings().length }})</h2>
              @if (venueBookings().length === 0) {
                <p class="muted">Aucune réservation enregistrée pour cet espace.</p>
              } @else {
                <div class="booking-list">
                  @for (bk of venueBookings(); track bk.id) {
                    <div class="booking-row">
                      <span class="bk-ic"><i class="fa-regular fa-calendar"></i></span>
                      <div class="bk-info">
                        <strong>{{ eventName(bk.eventId) }}</strong>
                        <small>{{ bk.startDate }} → {{ bk.endDate }}</small>
                      </div>
                      <app-status-badge [status]="bk.status || 'CONFIRMED'" />
                    </div>
                  }
                </div>
              }
            </section>
          </div>

          <aside class="ce-detail-sticky">
            <div class="ce-card ce-panel venue-spotlight">
              <h3>Fiche technique</h3>
              <div class="summary-rows">
                <div><span>Type</span><strong>{{ v.type }}</strong></div>
                <div><span>Capacité max</span><strong>{{ v.capacity }} places</strong></div>
                <div><span>Statut</span><strong>{{ v.status || 'ACTIVE' }}</strong></div>
                <div><span>Bâtiment</span><strong>{{ building()?.name || '—' }}</strong></div>
                @if (building(); as b) {
                  <div><span>Étages</span><strong>{{ b.floors }}</strong></div>
                }
              </div>
              <a mat-flat-button class="ce-btn-gradient full-width" routerLink="/events">
                <i class="fa-solid fa-compass"></i>
                Voir les événements du campus
              </a>
            </div>

            @if (building(); as b) {
              <div class="ce-card ce-panel">
                <h2><i class="fa-solid fa-location-dot"></i> Localisation</h2>
                <div class="loc-card">
                  <strong>{{ b.name }}</strong>
                  <p class="muted">{{ b.address }}</p>
                  <span class="floors-chip">{{ b.floors }} étage(s)</span>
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
      .type-pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px; font-size: 0.76rem; font-weight: 700; background: rgba(12, 16, 29, 0.82); border: 1px solid rgba(147, 197, 253, 0.45); color: #93c5fd; backdrop-filter: blur(8px); }
      .cap-pill { display: inline-flex; align-items: center; gap: 7px; padding: 6px 13px; border-radius: 999px; background: rgba(12, 16, 29, 0.84); border: 1px solid rgba(255, 255, 255, 0.2); color: #e2e8f0; font-size: 0.84rem; backdrop-filter: blur(8px); }
      .cap-pill i { color: #fb923c; }
      .muted { margin: 0; color: var(--ce-muted); font-size: 0.84rem; line-height: 1.5; }
      .ev-cards-list, .booking-list { display: flex; flex-direction: column; gap: 10px; }
      .ev-row-card, .booking-row { display: flex; align-items: center; gap: 12px; padding: 11px 13px; border-radius: 12px; text-decoration: none; color: inherit; background: rgba(255, 255, 255, 0.04); border: 1px solid var(--ce-border); }
      .ev-row-card { transition: border-color 0.16s ease, transform 0.16s ease; }
      .ev-row-card:hover { border-color: var(--ce-border-glow); transform: translateX(3px); }
      .ev-thumb { width: 64px; height: 48px; border-radius: 9px; object-fit: cover; flex-shrink: 0; }
      .bk-ic { width: 38px; height: 38px; border-radius: 10px; background: var(--ce-gradient-soft); color: #c084fc; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .ev-row-info, .bk-info { flex: 1; min-width: 0; }
      .ev-date { display: block; color: #f9a8d4; font-weight: 700; font-size: 0.74rem; }
      .ev-row-info strong, .bk-info strong { display: block; color: #ffffff; font-size: 0.94rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .bk-info small { color: var(--ce-muted); font-size: 0.8rem; }
      .ev-row-right { display: flex; align-items: center; gap: 10px; color: var(--ce-muted); }
      .venue-spotlight { border-color: rgba(168, 85, 247, 0.45) !important; box-shadow: 0 18px 44px rgba(2, 6, 23, 0.6), 0 0 28px rgba(168, 85, 247, 0.16); display: flex; flex-direction: column; gap: 14px; }
      .venue-spotlight h3 { margin: 0; font-size: 1.12rem; color: #ffffff; }
      .summary-rows { border-top: 1px solid rgba(255, 255, 255, 0.08); border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding: 10px 0; display: flex; flex-direction: column; gap: 7px; }
      .summary-rows div { display: flex; justify-content: space-between; font-size: 0.84rem; }
      .summary-rows span { color: var(--ce-muted); }
      .loc-card { padding: 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.04); border: 1px solid var(--ce-border); }
      .loc-card strong { display: block; color: #ffffff; margin-bottom: 4px; }
      .floors-chip { display: inline-block; margin-top: 8px; padding: 3px 9px; border-radius: 999px; background: rgba(59, 130, 246, 0.18); color: #93c5fd; font-size: 0.72rem; font-weight: 700; }
    `,
  ],
})
export class VenueDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly venueService = inject(VenueService);
  private readonly eventService = inject(EventService);

  readonly loading = signal(true);
  readonly venue = signal<Venue | null>(null);
  readonly buildings = signal<Building[]>([]);
  readonly bookings = signal<VenueBooking[]>([]);
  readonly events = signal<EventModel[]>([]);

  private venueId = 0;

  readonly building = computed(() => {
    const bId = this.venue()?.buildingId;
    if (!bId) return null;
    return this.buildings().find((b) => b.id === bId) ?? null;
  });

  readonly venueBookings = computed(() =>
    this.bookings().filter((b) => b.venueId === this.venueId)
  );

  readonly venueEvents = computed(() =>
    this.events().filter((e) => e.venueId === this.venueId)
  );

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.venueId = Number(params.get('id'));
      this.loadAll();
    });
  }

  private loadAll(): void {
    this.loading.set(true);
    forkJoin({
      venue: this.venueService.getVenueById(this.venueId),
      buildings: this.venueService.getAllBuildings().pipe(catchError(() => of([]))),
      bookings: this.venueService.getAllBookings().pipe(catchError(() => of([]))),
      events: this.eventService.getAllEvents().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ venue, buildings, bookings, events }) => {
        this.venue.set(venue);
        this.buildings.set(buildings);
        this.bookings.set(bookings);
        this.events.set(events);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  eventName(eventId: number): string {
    return this.events().find((e) => e.id === eventId)?.nom ?? `Événement #${eventId}`;
  }

  eventCover(ev: EventModel, idx: number): string {
    const text = (ev.nom ?? '').toLowerCase();
    if (text.includes('hack') || text.includes('tech')) return 'images/vibe-hackathon.jpg';
    if (text.includes('sport') || text.includes('tournoi')) return 'images/vibe-sports.jpg';
    if (text.includes('gala') || text.includes('festival')) return 'images/vibe-festival.jpg';
    return idx % 2 === 0 ? 'images/vibe-clubs.jpg' : 'images/vibe-hackathon.jpg';
  }

  venueCover(type?: string): string {
    const t = (type ?? '').toUpperCase();
    if (t === 'TERRAIN') return 'images/vibe-sports.jpg';
    if (t === 'LABO') return 'images/vibe-hackathon.jpg';
    return 'images/about-campus.jpg';
  }

  typeIcon(type?: string): string {
    const t = (type ?? '').toUpperCase();
    if (t === 'AMPHI') return 'fa-solid fa-landmark';
    if (t === 'LABO') return 'fa-solid fa-flask';
    if (t === 'TERRAIN') return 'fa-solid fa-futbol';
    return 'fa-solid fa-door-open';
  }
}
