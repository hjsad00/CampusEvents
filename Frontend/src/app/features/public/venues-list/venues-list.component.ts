import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin } from 'rxjs';
import { Building, Venue } from '../../../core/models/venue.model';
import { VenueService } from '../../../core/services/venue.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-venues-list',
  standalone: true,
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Salles & Espaces du campus</h1>
          <p class="page-subtitle">Amphithéâtres, salles, laboratoires et terrains disponibles</p>
        </div>
      </div>

      <div class="ce-card filter-bar">
        <mat-form-field appearance="outline" style="flex: 2; min-width: 240px">
          <mat-label>Rechercher une salle</mat-label>
          <input matInput [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Amphi A, Labo..." />
          <mat-icon matSuffix>search</mat-icon>
        </mat-form-field>

        <mat-form-field appearance="outline" style="flex: 1; min-width: 180px">
          <mat-label>Type de salle</mat-label>
          <mat-select [ngModel]="typeFilter()" (ngModelChange)="typeFilter.set($event)">
            <mat-option value="">Tous les types</mat-option>
            <mat-option value="AMPHI">AMPHI</mat-option>
            <mat-option value="SALLE">SALLE</mat-option>
            <mat-option value="LABO">LABO</mat-option>
            <mat-option value="TERRAIN">TERRAIN</mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement des salles et bâtiments..." />
      } @else if (filteredVenues().length === 0) {
        <div class="empty-state">Aucune salle trouvée.</div>
      } @else {
        <div class="cards-grid">
          @for (v of filteredVenues(); track v.id) {
            <article class="ce-card venue-card">
              <div class="venue-top">
                <span class="type-pill">{{ v.type }}</span>
                <app-status-badge [status]="v.status || 'ACTIVE'" />
              </div>
              <h3>{{ v.name }}</h3>
              <div class="meta-line">
                <mat-icon>apartment</mat-icon> {{ buildingName(v.buildingId) }}
              </div>
              <div class="meta-line">
                <mat-icon>people</mat-icon> Capacité : <strong>{{ v.capacity }} places</strong>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .filter-bar {
        padding: 16px 18px 2px;
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
        margin-bottom: 22px;
      }
      .venue-card {
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .venue-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .type-pill {
        font-size: 0.75rem;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 999px;
        background: #eff6ff;
        color: #1d4ed8;
      }
      .venue-card h3 {
        margin: 4px 0 2px;
        font-size: 1.15rem;
        font-weight: 700;
      }
      .meta-line {
        display: flex;
        align-items: center;
        gap: 6px;
        color: #475569;
        font-size: 0.88rem;
      }
      .meta-line mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        color: #64748b;
      }
    `,
  ],
})
export class VenuesListComponent implements OnInit {
  private readonly venueService = inject(VenueService);

  readonly loading = signal(true);
  readonly venues = signal<Venue[]>([]);
  readonly buildings = signal<Building[]>([]);
  readonly search = signal('');
  readonly typeFilter = signal('');

  readonly filteredVenues = computed(() => {
    const q = this.search().trim().toLowerCase();
    const t = this.typeFilter();
    return this.venues().filter((v) => {
      const matchText = !q || v.name?.toLowerCase().includes(q);
      const matchType = !t || v.type === t;
      return matchText && matchType;
    });
  });

  ngOnInit(): void {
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

  buildingName(buildingId: number): string {
    const b = this.buildings().find((item) => item.id === buildingId);
    return b ? `${b.name} — ${b.address}` : `Bâtiment #${buildingId}`;
  }
}
