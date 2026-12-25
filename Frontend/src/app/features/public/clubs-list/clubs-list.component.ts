import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '../../../core/auth/auth.service';
import { Club } from '../../../core/models/club.model';
import { ClubService } from '../../../core/services/club.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-clubs-list',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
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
          <h1>Clubs universitaires</h1>
          <p class="page-subtitle">Découvrez les associations du campus et rejoignez la vie étudiante</p>
        </div>
      </div>

      <div class="ce-card filter-bar">
        <mat-form-field appearance="outline" style="flex: 2; min-width: 240px">
          <mat-label>Rechercher un club</mat-label>
          <input matInput [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Nom, responsable..." />
          <mat-icon matSuffix>search</mat-icon>
        </mat-form-field>

        <mat-form-field appearance="outline" style="flex: 1; min-width: 180px">
          <mat-label>Catégorie</mat-label>
          <mat-select [ngModel]="categoryFilter()" (ngModelChange)="categoryFilter.set($event)">
            <mat-option value="">Toutes</mat-option>
            <mat-option value="TECH">TECH</mat-option>
            <mat-option value="SPORT">SPORT</mat-option>
            <mat-option value="CULTURE">CULTURE</mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement des clubs..." />
      } @else if (filteredClubs().length === 0) {
        <div class="empty-state">Aucun club ne correspond à votre recherche.</div>
      } @else {
        <div class="cards-grid">
          @for (club of filteredClubs(); track club.id) {
            <article class="ce-card club-card">
              <div class="club-top">
                <span class="cat-pill">{{ club.category }}</span>
                <app-status-badge [status]="club.status || 'ACTIVE'" />
              </div>
              <h3>{{ club.nom }}</h3>
              <p class="resp">Responsable : <strong>{{ club.responsable }}</strong></p>
              <p class="desc">{{ club.description }}</p>
              <div class="club-foot">
                @if (club.id && club.status === 'ACTIVE') {
                  <button mat-flat-button class="ce-btn-gradient" (click)="joinClub(club)">
                    <mat-icon>person_add</mat-icon>
                    Rejoindre le club
                  </button>
                }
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
      .club-card {
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .club-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .cat-pill {
        font-size: 0.75rem;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 999px;
        background: var(--ce-gradient-soft);
        color: #be185d;
      }
      .club-card h3 {
        margin: 4px 0 0;
        font-size: 1.18rem;
        font-weight: 700;
      }
      .resp {
        margin: 0;
        font-size: 0.85rem;
        color: #475569;
      }
      .desc {
        margin: 4px 0 12px;
        color: #64748b;
        line-height: 1.5;
        flex: 1;
      }
    `,
  ],
})
export class ClubsListComponent implements OnInit {
  private readonly clubService = inject(ClubService);
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  readonly loading = signal(true);
  readonly clubs = signal<Club[]>([]);
  readonly search = signal('');
  readonly categoryFilter = signal('');

  readonly filteredClubs = computed(() => {
    const q = this.search().trim().toLowerCase();
    const cat = this.categoryFilter();
    return this.clubs().filter((c) => {
      const matchText =
        !q ||
        c.nom?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q) ||
        c.responsable?.toLowerCase().includes(q);
      const matchCat = !cat || c.category === cat;
      return matchText && matchCat;
    });
  });

  ngOnInit(): void {
    this.clubService.getAllClubs().subscribe({
      next: (list) => {
        this.clubs.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  joinClub(club: Club): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId || !club.id) return;
    this.clubService
      .createMembership({ clubId: club.id, userId, role: 'MEMBER' })
      .subscribe(() => {
        this.notifications.success(`Adhésion enregistrée au club "${club.nom}" !`);
      });
  }
}
