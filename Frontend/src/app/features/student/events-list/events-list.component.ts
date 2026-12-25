import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Club } from '../../../core/models/club.model';
import { Category, EventModel } from '../../../core/models/event.model';
import { Registration } from '../../../core/models/registration.model';
import { ClubService } from '../../../core/services/club.service';
import { EventService } from '../../../core/services/event.service';
import { RegistrationService } from '../../../core/services/registration.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-events-list',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatIconModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-container">
      <div class="top-toolbar">
        <div class="ce-card top-search">
          <mat-icon>search</mat-icon>
          <input
            type="text"
            [ngModel]="search()"
            (ngModelChange)="search.set($event)"
            placeholder="Rechercher un événement, un club, un mot-clé..."
          />
        </div>

        <mat-form-field appearance="outline" class="sort-select" subscriptSizing="dynamic">
          <mat-label>Trier par</mat-label>
          <mat-select [ngModel]="sortBy()" (ngModelChange)="sortBy.set($event)">
            <mat-option value="date">Date croissante</mat-option>
            <mat-option value="name">Nom (A-Z)</mat-option>
            <mat-option value="capacity">Capacité décroissante</mat-option>
          </mat-select>
        </mat-form-field>

        <div class="view-toggle ce-card">
          <button mat-icon-button [class.active-v]="viewMode() === 'grid'" (click)="viewMode.set('grid')" aria-label="Grille">
            <mat-icon>grid_view</mat-icon>
          </button>
          <button mat-icon-button [class.active-v]="viewMode() === 'list'" (click)="viewMode.set('list')" aria-label="Liste">
            <mat-icon>view_list</mat-icon>
          </button>
        </div>
      </div>

      <div class="result-line">{{ filteredEvents().length }} événement(s) trouvé(s)</div>

      @if (loading()) {
        <app-page-loader label="Chargement du catalogue d'événements..." />
      } @else {
        <div class="catalog-layout">
          <aside class="ce-card filters-sidebar">
            <div class="filter-head">
              <h3>Filtres</h3>
              <button mat-button color="primary" (click)="resetFilters()">Réinitialiser</button>
            </div>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Catégorie</mat-label>
              <mat-select [ngModel]="categoryId()" (ngModelChange)="categoryId.set($event)">
                <mat-option [value]="null">Toutes les catégories</mat-option>
                @for (cat of categories(); track cat.id) {
                  <mat-option [value]="cat.id">{{ cat.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Club organisateur</mat-label>
              <mat-select [ngModel]="clubId()" (ngModelChange)="clubId.set($event)">
                <mat-option [value]="null">Tous les clubs</mat-option>
                @for (club of clubs(); track club.id) {
                  <mat-option [value]="club.id">{{ club.nom }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>À partir du</mat-label>
              <input matInput type="date" [ngModel]="dateFilter()" (ngModelChange)="dateFilter.set($event)" />
            </mat-form-field>

            <div class="avail-row">
              <span>Uniquement places restantes</span>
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
                    <div class="ev-banner" [class]="'banner-' + (i % 4)">
                      <span class="cat-badge">{{ categoryLabel(ev.categoryId) }}</span>
                      <app-status-badge [status]="ev.statut || 'OUVERT'" />
                    </div>
                    <div class="ev-body">
                      <div class="ev-date">{{ ev.date }}</div>
                      <h3>{{ ev.nom }}</h3>
                      <div class="ev-meta"><mat-icon>place</mat-icon> {{ ev.lieu }}</div>
                      <div class="ev-meta"><mat-icon>groups</mat-icon> {{ clubName(ev.clubId) }}</div>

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
      .top-toolbar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 10px; }
      .top-search { flex: 1; min-width: 240px; padding: 12px 16px; display: flex; align-items: center; gap: 10px; color: #64748b; }
      .top-search input { width: 100%; border: none; outline: none; background: transparent; font-size: 0.96rem; color: #0f172a; }
      .sort-select { width: 220px; }
      .view-toggle { display: flex; padding: 2px; border-radius: 12px; }
      .view-toggle button.active-v { color: #c21875; background: #fce7f3; }
      .result-line { font-size: 0.88rem; color: #64748b; margin-bottom: 18px; }
      .catalog-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 24px; align-items: start; }
      .filters-sidebar { padding: 18px; position: sticky; top: 90px; }
      .filter-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
      .filter-head h3 { margin: 0; font-size: 1.05rem; }
      .avail-row { display: flex; align-items: center; justify-content: space-between; font-size: 0.86rem; color: #334155; padding-top: 6px; }
      .list-stack { display: flex; flex-direction: column; gap: 16px; }
      .ev-card { overflow: hidden; display: flex; flex-direction: column; }
      .list-row-card { flex-direction: row; }
      .list-row-card .ev-banner { width: 220px; height: auto; min-height: 150px; flex-shrink: 0; }
      .ev-banner { height: 110px; padding: 14px; display: flex; justify-content: space-between; align-items: flex-start; }
      .banner-0 { background: linear-gradient(135deg, #c21875 0%, #f05136 100%); }
      .banner-1 { background: linear-gradient(135deg, #2563eb 0%, #7c3aed 100%); }
      .banner-2 { background: linear-gradient(135deg, #0d9488 0%, #2563eb 100%); }
      .banner-3 { background: linear-gradient(135deg, #ea580c 0%, #db2777 100%); }
      .cat-badge { background: rgba(255, 255, 255, 0.94); color: #9d174d; padding: 4px 10px; border-radius: 999px; font-size: 0.74rem; font-weight: 700; }
      .ev-body { padding: 18px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
      .ev-date { font-size: 0.78rem; font-weight: 700; color: #c21875; text-transform: uppercase; }
      .ev-body h3 { margin: 2px 0 4px; font-size: 1.12rem; font-weight: 700; }
      .ev-meta { display: flex; align-items: center; gap: 6px; color: #64748b; font-size: 0.85rem; }
      .ev-meta mat-icon { font-size: 17px; width: 17px; height: 17px; }
      .progress-wrap { margin-top: auto; padding-top: 12px; }
      .progress-track { height: 6px; border-radius: 999px; background: #f1f5f9; overflow: hidden; margin-bottom: 10px; }
      .progress-fill { height: 100%; border-radius: 999px; background: var(--ce-gradient); }
      .ev-foot { display: flex; justify-content: space-between; align-items: center; font-size: 0.84rem; color: #475569; font-weight: 600; }
      @media (max-width: 920px) {
        .catalog-layout { grid-template-columns: 1fr; }
        .filters-sidebar { position: static; }
        .list-row-card { flex-direction: column; }
        .list-row-card .ev-banner { width: 100%; min-height: 100px; }
      }
    `,
  ],
})
export class EventsListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly eventService = inject(EventService);
  private readonly clubService = inject(ClubService);
  private readonly registrationService = inject(RegistrationService);

  readonly loading = signal(true);
  readonly events = signal<EventModel[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly clubs = signal<Club[]>([]);
  readonly registrations = signal<Registration[]>([]);

  readonly search = signal('');
  readonly categoryId = signal<number | null>(null);
  readonly clubId = signal<number | null>(null);
  readonly dateFilter = signal('');
  readonly onlyAvailable = signal(false);
  readonly sortBy = signal<'date' | 'name' | 'capacity'>('date');
  readonly viewMode = signal<'grid' | 'list'>('grid');

  readonly filteredEvents = computed(() => {
    const q = this.search().trim().toLowerCase();
    const cat = this.categoryId();
    const club = this.clubId();
    const minDate = this.dateFilter();
    const avail = this.onlyAvailable();
    const sort = this.sortBy();

    const list = this.events().filter((ev) => {
      const matchText =
        !q ||
        ev.nom?.toLowerCase().includes(q) ||
        ev.description?.toLowerCase().includes(q) ||
        ev.lieu?.toLowerCase().includes(q);
      const matchCat = cat === null || ev.categoryId === cat;
      const matchClub = club === null || ev.clubId === club;
      const matchDate = !minDate || (ev.date ?? '') >= minDate;
      const matchAvail =
        !avail ||
        ev.statut !== 'CANCELLED' &&
          (!ev.maxParticipants || this.confirmedCount(ev.id) < ev.maxParticipants);
      return matchText && matchCat && matchClub && matchDate && matchAvail;
    });

    return [...list].sort((a, b) => {
      if (sort === 'name') return (a.nom ?? '').localeCompare(b.nom ?? '');
      if (sort === 'capacity') return (b.maxParticipants ?? 0) - (a.maxParticipants ?? 0);
      return (a.date ?? '').localeCompare(b.date ?? '');
    });
  });

  ngOnInit(): void {
    const qParam = this.route.snapshot.queryParamMap.get('q');
    if (qParam) {
      this.search.set(qParam);
    }
    forkJoin({
      events: this.eventService.getAllEvents(),
      categories: this.eventService.getAllCategories().pipe(catchError(() => of([]))),
      clubs: this.clubService.getAllClubs().pipe(catchError(() => of([]))),
      registrations: this.registrationService.getAllRegistrations().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ events, categories, clubs, registrations }) => {
        this.events.set(events);
        this.categories.set(categories);
        this.clubs.set(clubs);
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
    this.dateFilter.set('');
    this.onlyAvailable.set(false);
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

  categoryLabel(id?: number | null): string {
    if (!id) return 'Général';
    return this.categories().find((c) => c.id === id)?.label ?? `Cat. #${id}`;
  }

  clubName(id?: number | null): string {
    if (!id) return 'Campus';
    return this.clubs().find((c) => c.id === id)?.nom ?? `Club #${id}`;
  }
}
