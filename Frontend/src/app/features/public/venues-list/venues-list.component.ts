import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Building, Venue } from '../../../core/models/venue.model';
import { VenueService } from '../../../core/services/venue.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-venues-list',
  standalone: true,
  imports: [FormsModule, RouterLink, PageLoaderComponent, StatusBadgeComponent],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Salles &amp; Espaces du campus</h1>
          <p class="page-subtitle">Amphithéâtres, salles, laboratoires et terrains disponibles</p>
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
            placeholder="Rechercher une salle, un bâtiment..."
            aria-label="Rechercher une salle"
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
          <select [ngModel]="sortBy()" (ngModelChange)="sortBy.set($event)" aria-label="Trier les salles">
            <option value="name">Nom (A-Z)</option>
            <option value="cap-desc">Capacité décroissante</option>
            <option value="cap-asc">Capacité croissante</option>
          </select>
        </div>

        <div class="ce-sort-pill">
          <i class="fa-solid fa-building"></i>
          <span class="ce-sort-label">Bâtiment :</span>
          <select [ngModel]="buildingFilter()" (ngModelChange)="buildingFilter.set($event)" aria-label="Filtrer par bâtiment">
            <option [ngValue]="null">Tous</option>
            @for (b of buildings(); track b.id) {
              <option [ngValue]="b.id">{{ b.name }}</option>
            }
          </select>
        </div>

        <div class="ce-sort-pill">
          <i class="fa-solid fa-users"></i>
          <span class="ce-sort-label">Min :</span>
          <select [ngModel]="minCapacity()" (ngModelChange)="minCapacity.set($event)" aria-label="Capacité minimale">
            <option [ngValue]="0">Toutes</option>
            <option [ngValue]="30">30+ places</option>
            <option [ngValue]="100">100+ places</option>
            <option [ngValue]="250">250+ places</option>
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

      <!-- QUICK TYPE CHIPS -->
      <div class="ce-chips-row">
        <button
          type="button"
          class="ce-chip"
          [class.active]="typeFilter() === ''"
          (click)="typeFilter.set('')"
        >
          Tous les types
        </button>
        @for (t of venueTypes; track t) {
          <button
            type="button"
            class="ce-chip"
            [class.active]="typeFilter() === t"
            (click)="typeFilter.set(t)"
          >
            <i [class]="typeIcon(t)"></i> {{ t }}
          </button>
        }
      </div>

      <div class="ce-result-meta">
        <span><strong>{{ filteredVenues().length }}</strong> espace(s) trouvé(s)</span>
        @if (activeFilterCount() > 0) {
          <button type="button" class="ce-reset-btn" (click)="resetFilters()">
            <i class="fa-solid fa-rotate-left"></i>
            Réinitialiser ({{ activeFilterCount() }})
          </button>
        }
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement des salles et bâtiments..." />
      } @else if (filteredVenues().length === 0) {
        <div class="empty-state">Aucune salle ne correspond à vos filtres.</div>
      } @else {
        <div [class]="viewMode() === 'grid' ? 'cards-grid' : 'list-stack'">
          @for (v of filteredVenues(); track v.id) {
            <a class="ce-card venue-card" [class.list-row]="viewMode() === 'list'" [routerLink]="['/venues', v.id]">
              <div class="venue-top">
                <span class="type-pill"><i [class]="typeIcon(v.type)"></i> {{ v.type }}</span>
                <app-status-badge [status]="v.status || 'ACTIVE'" />
              </div>
              <h3>{{ v.name }}</h3>
              <div class="meta-line">
                <i class="fa-solid fa-building"></i> {{ buildingName(v.buildingId) }}
              </div>
              <div class="venue-foot">
                <span class="meta-line cap">
                  <i class="fa-solid fa-users"></i> Capacité : <strong>{{ v.capacity }} places</strong>
                </span>
                <span class="detail-hint">Voir détails <i class="fa-solid fa-arrow-right"></i></span>
              </div>
            </a>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .list-stack { display: flex; flex-direction: column; gap: 14px; }
      .venue-card { padding: 20px; display: flex; flex-direction: column; gap: 8px; text-decoration: none; color: inherit; cursor: pointer; transition: transform 0.2s ease, border-color 0.2s ease; }
      .venue-card:hover { transform: translateY(-2px); border-color: var(--ce-border-glow); }
      .venue-card.list-row { flex-direction: row; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
      .venue-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .type-pill { display: inline-flex; align-items: center; gap: 6px; font-size: 0.74rem; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: rgba(59, 130, 246, 0.18); border: 1px solid rgba(147, 197, 253, 0.3); color: #93c5fd; }
      .venue-card h3 { margin: 4px 0 2px; font-size: 1.15rem; font-weight: 700; color: #ffffff; }
      .meta-line { display: flex; align-items: center; gap: 6px; color: var(--ce-ink-soft); font-size: 0.86rem; }
      .meta-line i { width: 18px; text-align: center; color: #c084fc; }
      .meta-line.cap i { color: #fb923c; }
      .venue-foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 6px; padding-top: 10px; border-top: 1px solid rgba(255, 255, 255, 0.06); }
      .detail-hint { font-size: 0.8rem; font-weight: 600; color: #c084fc; display: inline-flex; align-items: center; gap: 5px; }
    `,
  ],
})
export class VenuesListComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly venueService = inject(VenueService);

  readonly loading = signal(true);
  readonly venues = signal<Venue[]>([]);
  readonly buildings = signal<Building[]>([]);
  readonly search = signal('');
  readonly typeFilter = signal('');
  readonly buildingFilter = signal<number | null>(null);
  readonly minCapacity = signal(0);
  readonly sortBy = signal<'name' | 'cap-desc' | 'cap-asc'>('name');
  readonly viewMode = signal<'grid' | 'list'>('grid');

  readonly venueTypes = ['AMPHI', 'SALLE', 'LABO', 'TERRAIN'];

  readonly activeFilterCount = computed(() => {
    let n = 0;
    if (this.search().trim()) n++;
    if (this.typeFilter()) n++;
    if (this.buildingFilter() !== null) n++;
    if (this.minCapacity() > 0) n++;
    return n;
  });

  readonly filteredVenues = computed(() => {
    const q = this.search().trim().toLowerCase();
    const t = this.typeFilter();
    const bId = this.buildingFilter();
    const minCap = this.minCapacity();
    const sort = this.sortBy();

    const list = this.venues().filter((v) => {
      const bText = this.buildingName(v.buildingId).toLowerCase();
      const matchText = !q || v.name?.toLowerCase().includes(q) || bText.includes(q);
      const matchType = !t || v.type === t;
      const matchBuilding = bId === null || v.buildingId === bId;
      const matchCap = (v.capacity ?? 0) >= minCap;
      return matchText && matchType && matchBuilding && matchCap;
    });

    return [...list].sort((a, b) => {
      if (sort === 'cap-desc') return (b.capacity ?? 0) - (a.capacity ?? 0);
      if (sort === 'cap-asc') return (a.capacity ?? 0) - (b.capacity ?? 0);
      return (a.name ?? '').localeCompare(b.name ?? '');
    });
  });

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.venues.set([]);
      this.buildings.set([]);
      this.loading.set(false);
      return;
    }
    forkJoin({
      venues: this.venueService.getAllVenues(),
      buildings: this.venueService.getAllBuildings(),
    }).subscribe({
      next: ({ venues, buildings }) => {
        this.venues.set(venues);
        this.buildings.set(buildings);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  resetFilters(): void {
    this.search.set('');
    this.typeFilter.set('');
    this.buildingFilter.set(null);
    this.minCapacity.set(0);
  }

  typeIcon(type?: string): string {
    const t = (type ?? '').toUpperCase();
    if (t === 'AMPHI') return 'fa-solid fa-landmark';
    if (t === 'LABO') return 'fa-solid fa-flask';
    if (t === 'TERRAIN') return 'fa-solid fa-futbol';
    return 'fa-solid fa-door-open';
  }

  buildingName(buildingId: number): string {
    const b = this.buildings().find((item) => item.id === buildingId);
    return b ? `${b.name} — ${b.address}` : `Bâtiment #${buildingId}`;
  }
}
