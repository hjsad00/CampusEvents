import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { Club, Membership } from '../../../core/models/club.model';
import { Category, EventModel } from '../../../core/models/event.model';
import { Registration } from '../../../core/models/registration.model';
import { ClubService } from '../../../core/services/club.service';
import { EventService } from '../../../core/services/event.service';
import { RegistrationService } from '../../../core/services/registration.service';
import { isEventOwnedByUser } from '../../../core/utils/ownership.util';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-events-list',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatSlideToggleModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Catalogue des événements</h1>
          <p class="page-subtitle">Explorez les conférences, hackathons, festivals et activités du campus</p>
        </div>
      </div>

      <!-- ENHANCED GLASS SEARCH, SORT & VIEW BAR -->
      <div class="ce-catalog-bar">
        <div class="ce-search-field">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input
            type="text"
            [ngModel]="search()"
            (ngModelChange)="search.set($event)"
            placeholder="Rechercher un événement, un lieu, un mot-clé..."
            aria-label="Rechercher un événement"
          />
          @if (search()) {
            <button type="button" class="ce-clear-btn" (click)="search.set('')" aria-label="Effacer">
              <i class="fa-solid fa-xmark"></i>
            </button>
          }
        </div>

        <div class="ce-sort-pill">
          <i class="fa-solid fa-arrow-down-wide-short"></i>
          <span class="ce-sort-label">Trier :</span>
          <select [ngModel]="sortBy()" (ngModelChange)="sortBy.set($event)" aria-label="Trier les événements">
            <option value="date">Date croissante</option>
            <option value="date-desc">Date décroissante</option>
            <option value="name">Nom (A-Z)</option>
            <option value="capacity">Capacité décroissante</option>
          </select>
        </div>

        <div class="ce-view-toggle">
          <button type="button" [class.active-v]="viewMode() === 'grid'" (click)="viewMode.set('grid')" aria-label="Vue grille">
            <i class="fa-solid fa-table-cells-large"></i>
          </button>
          <button type="button" [class.active-v]="viewMode() === 'list'" (click)="viewMode.set('list')" aria-label="Vue liste">
            <i class="fa-solid fa-list"></i>
          </button>
        </div>
      </div>

      <!-- QUICK CATEGORY CHIPS -->
      <div class="ce-chips-row">
        @if (auth.isClubManager()) {
          <button
            type="button"
            class="ce-chip"
            [class.active]="onlyMine()"
            (click)="onlyMine.set(!onlyMine())"
          >
            <i class="fa-solid fa-crown"></i> Mes événements
          </button>
        }
        <button
          type="button"
          class="ce-chip"
          [class.active]="categoryId() === null"
          (click)="categoryId.set(null)"
        >
          Toutes les catégories
        </button>
        @for (cat of categories(); track cat.id) {
          <button
            type="button"
            class="ce-chip"
            [class.active]="categoryId() === cat.id"
            (click)="categoryId.set(cat.id ?? null)"
          >
            {{ cat.label }}
          </button>
        }
      </div>

      <div class="ce-result-meta">
        <span><strong>{{ filteredEvents().length }}</strong> événement(s) trouvé(s)</span>
        @if (activeFilterCount() > 0) {
          <button type="button" class="ce-reset-btn" (click)="resetFilters()">
            <i class="fa-solid fa-rotate-left"></i>
            Réinitialiser ({{ activeFilterCount() }})
          </button>
        }
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement du catalogue d'événements..." />
      } @else {
        <div class="catalog-layout">
          <aside class="ce-card filters-sidebar">
            <div class="filter-head">
              <h3><i class="fa-solid fa-sliders"></i> Filtres</h3>
              @if (activeFilterCount() > 0) {
                <button type="button" class="sidebar-clear" (click)="resetFilters()">Effacer</button>
              }
            </div>

            <div class="ce-filter-field">
              <label for="evClubSelect">Club organisateur</label>
              <select
                id="evClubSelect"
                class="ce-glass-select"
                [ngModel]="clubId()"
                (ngModelChange)="clubId.set($event)"
              >
                <option [ngValue]="null">Tous les clubs</option>
                @for (club of clubs(); track club.id) {
                  <option [ngValue]="club.id">{{ club.nom }}</option>
                }
              </select>
            </div>

            <div class="ce-filter-field">
              <label for="evStatusSelect">Statut</label>
              <select
                id="evStatusSelect"
                class="ce-glass-select"
                [ngModel]="statusFilter()"
                (ngModelChange)="statusFilter.set($event)"
              >
                <option value="">Tous les statuts</option>
                <option value="OPEN">Ouverts / Publiés</option>
                <option value="CANCELLED">Annulés</option>
              </select>
            </div>

            <div class="ce-filter-field">
              <label for="evDateFrom">À partir du</label>
              <input
                id="evDateFrom"
                type="date"
                class="ce-glass-input"
                [ngModel]="dateFilter()"
                (ngModelChange)="dateFilter.set($event)"
              />
            </div>

            <div class="avail-row">
              <span>Places restantes uniquement</span>
              <mat-slide-toggle [ngModel]="onlyAvailable()" (ngModelChange)="onlyAvailable.set($event)" />
            </div>
          </aside>

          <section>
            @if (filteredEvents().length === 0) {
              <div class="empty-state">Aucun événement trouvé avec ces filtres.</div>
            } @else {
              <div [class]="viewMode() === 'grid' ? 'cards-grid' : 'list-stack'">
                @for (ev of filteredEvents(); track ev.id; let i = $index) {
                  <article class="ce-card ev-card" [class.list-row-card]="viewMode() === 'list'">
                    <div class="ev-banner">
                      <img [src]="eventCover(ev, i)" [alt]="ev.nom" />
                      <div class="ev-banner-scrim"></div>
                      <div class="ev-banner-top">
                        <span class="cat-badge">{{ categoryLabel(ev.categoryId) }}</span>
                        <app-status-badge [status]="ev.statut || 'OUVERT'" />
                      </div>
                      @if (isMyEvent(ev)) {
                        <span class="ce-owner-badge ev-owner-tag">
                          <i class="fa-solid fa-crown"></i> Mon événement
                        </span>
                      }
                    </div>
                    <div class="ev-body">
                      <div class="ev-date"><i class="fa-regular fa-calendar"></i> {{ ev.date }}</div>
                      <h3>{{ ev.nom }}</h3>
                      @if (ev.description) {
                        <p class="ev-desc">{{ ev.description }}</p>
                      }
                      <div class="ev-meta"><i class="fa-solid fa-location-dot"></i> {{ ev.lieu }}</div>
                      <div class="ev-meta"><i class="fa-solid fa-users"></i> {{ clubName(ev.clubId) }}</div>

                      <div class="progress-wrap">
                        <div class="progress-track">
                          <div class="progress-fill" [style.width.%]="fillPercent(ev)"></div>
                        </div>
                        <div class="ev-foot">
                          <span>{{ confirmedCount(ev.id) }} / {{ ev.maxParticipants ?? '∞' }} places</span>
                          <a mat-flat-button class="ce-btn-gradient" [routerLink]="['/events', ev.id]">
                            S'inscrire
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                }
              </div>
            }
          </section>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .catalog-layout { display: grid; grid-template-columns: 268px minmax(0, 1fr); gap: 24px; align-items: start; }
      .filters-sidebar { padding: 20px; position: sticky; top: 98px; }
      .filter-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
      .filter-head h3 { margin: 0; font-size: 1rem; color: #ffffff; display: inline-flex; align-items: center; gap: 8px; }
      .filter-head i { color: #c084fc; }
      .sidebar-clear { background: transparent; border: none; color: #fb923c; font-size: 0.8rem; font-weight: 600; cursor: pointer; font-family: inherit; }
      .avail-row { display: flex; align-items: center; justify-content: space-between; font-size: 0.84rem; color: var(--ce-ink-soft); padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
      .list-stack { display: flex; flex-direction: column; gap: 16px; }
      .ev-card { overflow: hidden; display: flex; flex-direction: column; transition: transform 0.2s ease, border-color 0.2s ease; }
      .ev-card:hover { transform: translateY(-3px); border-color: var(--ce-border-glow); }
      .list-row-card { flex-direction: row; }
      .list-row-card .ev-banner { width: 240px; height: auto; min-height: 170px; flex-shrink: 0; }
      .ev-banner { position: relative; height: 148px; overflow: hidden; background: #0f162a; }
      .ev-banner img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 0.35s ease; }
      .ev-card:hover .ev-banner img { transform: scale(1.04); }
      .ev-banner-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(12, 16, 29, 0.45) 0%, rgba(12, 16, 29, 0.15) 50%, rgba(12, 16, 29, 0.85) 100%); }
      .ev-banner-top { position: relative; z-index: 2; padding: 12px 14px; display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
      .ev-owner-tag { position: absolute; right: 12px; bottom: 10px; z-index: 2; }
      .cat-badge { background: rgba(12, 16, 29, 0.8); border: 1px solid rgba(255, 255, 255, 0.22); color: #f8fafc; padding: 4px 10px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; backdrop-filter: blur(8px); }
      .ev-body { padding: 18px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
      .ev-date { display: inline-flex; align-items: center; gap: 6px; font-size: 0.78rem; font-weight: 700; color: #f9a8d4; text-transform: uppercase; letter-spacing: 0.04em; }
      .ev-body h3 { margin: 2px 0; font-size: 1.12rem; font-weight: 700; color: #ffffff; }
      .ev-desc { margin: 0 0 4px; font-size: 0.84rem; color: #94a3b8; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .ev-meta { display: flex; align-items: center; gap: 6px; color: var(--ce-muted); font-size: 0.85rem; }
      .ev-meta i { width: 17px; text-align: center; color: #c084fc; }
      .progress-wrap { margin-top: auto; padding-top: 12px; }
      .progress-track { height: 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.09); overflow: hidden; margin-bottom: 10px; }
      .progress-fill { height: 100%; border-radius: 999px; background: var(--ce-gradient); }
      .ev-foot { display: flex; justify-content: space-between; align-items: center; font-size: 0.84rem; color: var(--ce-ink-soft); font-weight: 600; }
      @media (max-width: 920px) {
        .catalog-layout { grid-template-columns: 1fr; }
        .filters-sidebar { position: static; }
        .list-row-card { flex-direction: column; }
        .list-row-card .ev-banner { width: 100%; min-height: 120px; }
      }
    `,
  ],
})
export class EventsListComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly eventService = inject(EventService);
  private readonly clubService = inject(ClubService);
  private readonly registrationService = inject(RegistrationService);

  readonly loading = signal(true);
  readonly events = signal<EventModel[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly clubs = signal<Club[]>([]);
  readonly memberships = signal<Membership[]>([]);
  readonly registrations = signal<Registration[]>([]);

  readonly search = signal('');
  readonly categoryId = signal<number | null>(null);
  readonly clubId = signal<number | null>(null);
  readonly statusFilter = signal('');
  readonly dateFilter = signal('');
  readonly onlyAvailable = signal(false);
  readonly onlyMine = signal(false);
  readonly sortBy = signal<'date' | 'date-desc' | 'name' | 'capacity'>('date');
  readonly viewMode = signal<'grid' | 'list'>('grid');

  readonly activeFilterCount = computed(() => {
    let n = 0;
    if (this.search().trim()) n++;
    if (this.categoryId() !== null) n++;
    if (this.clubId() !== null) n++;
    if (this.statusFilter()) n++;
    if (this.dateFilter()) n++;
    if (this.onlyAvailable()) n++;
    if (this.onlyMine()) n++;
    return n;
  });

  readonly filteredEvents = computed(() => {
    const q = this.search().trim().toLowerCase();
    const cat = this.categoryId();
    const club = this.clubId();
    const st = this.statusFilter();
    const minDate = this.dateFilter();
    const avail = this.onlyAvailable();
    const mine = this.onlyMine();
    const sort = this.sortBy();

    const list = this.events().filter((ev) => {
      const matchText =
        !q ||
        ev.nom?.toLowerCase().includes(q) ||
        ev.description?.toLowerCase().includes(q) ||
        ev.lieu?.toLowerCase().includes(q);
      const matchCat = cat === null || ev.categoryId === cat;
      const matchClub = club === null || ev.clubId === club;
      const matchStatus =
        !st ||
        (st === 'CANCELLED' ? ev.statut === 'CANCELLED' : ev.statut !== 'CANCELLED');
      const matchDate = !minDate || (ev.date ?? '') >= minDate;
      const matchAvail =
        !avail ||
        (ev.statut !== 'CANCELLED' &&
          (!ev.maxParticipants || this.confirmedCount(ev.id) < ev.maxParticipants));
      const matchMine = !mine || this.isMyEvent(ev);
      return matchText && matchCat && matchClub && matchStatus && matchDate && matchAvail && matchMine;
    });

    return [...list].sort((a, b) => {
      if (sort === 'name') return (a.nom ?? '').localeCompare(b.nom ?? '');
      if (sort === 'capacity') return (b.maxParticipants ?? 0) - (a.maxParticipants ?? 0);
      if (sort === 'date-desc') return (b.date ?? '').localeCompare(a.date ?? '');
      return (a.date ?? '').localeCompare(b.date ?? '');
    });
  });

  ngOnInit(): void {
    const qParam = this.route.snapshot.queryParamMap.get('q');
    if (qParam) {
      this.search.set(qParam);
    }
    if (!this.auth.isAuthenticated()) {
      this.events.set([]);
      this.categories.set([]);
      this.clubs.set([]);
      this.registrations.set([]);
      this.loading.set(false);
      return;
    }
    forkJoin({
      events: this.eventService.getAllEvents(),
      categories: this.eventService.getAllCategories().pipe(catchError(() => of([]))),
      clubs: this.clubService.getAllClubs().pipe(catchError(() => of([]))),
      memberships: this.clubService.getAllMemberships().pipe(catchError(() => of([]))),
      registrations: this.registrationService.getAllRegistrations().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ events, categories, clubs, memberships, registrations }) => {
        this.events.set(events);
        this.categories.set(categories);
        this.clubs.set(clubs);
        this.memberships.set(memberships);
        this.registrations.set(registrations);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  resetFilters(): void {
    this.search.set('');
    this.categoryId.set(null);
    this.clubId.set(null);
    this.statusFilter.set('');
    this.dateFilter.set('');
    this.onlyAvailable.set(false);
    this.onlyMine.set(false);
  }

  isMyEvent(ev: EventModel): boolean {
    return isEventOwnedByUser(ev, this.clubs(), this.auth.currentUser(), this.memberships());
  }

  confirmedCount(eventId?: number): number {
    if (!eventId) return 0;
    return this.registrations().filter((r) => r.eventId === eventId && r.status === 'CONFIRMED').length;
  }

  fillPercent(ev: EventModel): number {
    const max = ev.maxParticipants;
    if (!max || max <= 0) return 25;
    return Math.min(100, Math.round((this.confirmedCount(ev.id) / max) * 100));
  }

  eventCover(ev: EventModel, index: number): string {
    const text = `${ev.nom ?? ''} ${this.categoryLabel(ev.categoryId)}`.toLowerCase();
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

  categoryLabel(id?: number | null): string {
    if (!id) return 'Général';
    return this.categories().find((c) => c.id === id)?.label ?? `Cat. #${id}`;
  }

  clubName(id?: number | null): string {
    if (!id) return 'Campus';
    return this.clubs().find((c) => c.id === id)?.nom ?? `Club #${id}`;
  }
}
