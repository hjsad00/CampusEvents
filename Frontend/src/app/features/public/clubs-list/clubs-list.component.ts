import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../core/auth/auth.service';
import { Club } from '../../../core/models/club.model';
import { ClubService } from '../../../core/services/club.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-clubs-list',
  standalone: true,
  imports: [FormsModule, MatButtonModule, PageLoaderComponent, StatusBadgeComponent],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Clubs universitaires</h1>
          <p class="page-subtitle">Découvrez les associations du campus et rejoignez la vie étudiante</p>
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
            placeholder="Rechercher un club, un responsable..."
            aria-label="Rechercher un club"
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
          <select [ngModel]="sortBy()" (ngModelChange)="sortBy.set($event)" aria-label="Trier les clubs">
            <option value="name">Nom (A-Z)</option>
            <option value="name-desc">Nom (Z-A)</option>
            <option value="category">Catégorie</option>
            <option value="active">Actifs en premier</option>
          </select>
        </div>

        <div class="ce-sort-pill">
          <i class="fa-solid fa-circle-check"></i>
          <span class="ce-sort-label">Statut :</span>
          <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)" aria-label="Filtrer par statut">
            <option value="">Tous</option>
            <option value="ACTIVE">Actifs uniquement</option>
            <option value="PENDING">En attente</option>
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
        <button
          type="button"
          class="ce-chip"
          [class.active]="categoryFilter() === ''"
          (click)="categoryFilter.set('')"
        >
          Toutes les catégories
        </button>
        @for (cat of clubCategories(); track cat) {
          <button
            type="button"
            class="ce-chip"
            [class.active]="categoryFilter() === cat"
            (click)="categoryFilter.set(cat)"
          >
            <i [class]="categoryIcon(cat)"></i> {{ cat }}
          </button>
        }
      </div>

      <div class="ce-result-meta">
        <span><strong>{{ filteredClubs().length }}</strong> club(s) trouvé(s)</span>
        @if (activeFilterCount() > 0) {
          <button type="button" class="ce-reset-btn" (click)="resetFilters()">
            <i class="fa-solid fa-rotate-left"></i>
            Réinitialiser ({{ activeFilterCount() }})
          </button>
        }
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement des clubs..." />
      } @else if (filteredClubs().length === 0) {
        <div class="empty-state">Aucun club ne correspond à vos filtres.</div>
      } @else {
        <div [class]="viewMode() === 'grid' ? 'cards-grid' : 'list-stack'">
          @for (club of filteredClubs(); track club.id) {
            <article class="ce-card club-card" [class.list-row]="viewMode() === 'list'">
              <div class="club-main">
                <div class="club-top">
                  <span class="cat-pill"><i [class]="categoryIcon(club.category)"></i> {{ club.category }}</span>
                  <app-status-badge [status]="club.status || 'ACTIVE'" />
                </div>
                <h3>{{ club.nom }}</h3>
                <p class="resp"><i class="fa-solid fa-user-tie"></i> Resp. <strong>{{ club.responsable }}</strong></p>
                <p class="desc">{{ club.description }}</p>
              </div>
              <div class="club-foot">
                @if (club.id && club.status === 'ACTIVE') {
                  <button mat-flat-button class="ce-btn-gradient" (click)="joinClub(club)">
                    <i class="fa-solid fa-user-plus"></i>
                    Rejoindre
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
      .list-stack { display: flex; flex-direction: column; gap: 14px; }
      .club-card { padding: 20px; display: flex; flex-direction: column; justify-content: space-between; gap: 14px; transition: transform 0.2s ease, border-color 0.2s ease; }
      .club-card:hover { transform: translateY(-2px); border-color: var(--ce-border-glow); }
      .club-card.list-row { flex-direction: row; align-items: center; gap: 20px; }
      .club-main { flex: 1; display: flex; flex-direction: column; gap: 8px; }
      .club-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .cat-pill { display: inline-flex; align-items: center; gap: 6px; font-size: 0.74rem; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: var(--ce-gradient-soft); border: 1px solid rgba(168, 85, 247, 0.3); color: #f5d0fe; }
      .club-card h3 { margin: 2px 0 0; font-size: 1.16rem; font-weight: 700; color: #ffffff; }
      .resp { margin: 0; font-size: 0.85rem; color: var(--ce-ink-soft); display: inline-flex; align-items: center; gap: 6px; }
      .resp i { color: #fb923c; }
      .desc { margin: 2px 0 0; color: var(--ce-muted); line-height: 1.5; font-size: 0.88rem; }
      .club-foot { flex-shrink: 0; }
      @media (max-width: 720px) { .club-card.list-row { flex-direction: column; align-items: stretch; } }
    `,
  ],
})
export class ClubsListComponent implements OnInit {
  private readonly clubService = inject(ClubService);
  readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  readonly loading = signal(true);
  readonly clubs = signal<Club[]>([]);
  readonly search = signal('');
  readonly categoryFilter = signal('');
  readonly statusFilter = signal('');
  readonly sortBy = signal<'name' | 'name-desc' | 'category' | 'active'>('name');
  readonly viewMode = signal<'grid' | 'list'>('grid');

  readonly clubCategories = computed(() => {
    const base = new Set(['TECH', 'SPORT', 'CULTURE']);
    for (const c of this.clubs()) {
      if (c.category) base.add(c.category);
    }
    return Array.from(base);
  });

  readonly activeFilterCount = computed(() => {
    let n = 0;
    if (this.search().trim()) n++;
    if (this.categoryFilter()) n++;
    if (this.statusFilter()) n++;
    return n;
  });

  readonly filteredClubs = computed(() => {
    const q = this.search().trim().toLowerCase();
    const cat = this.categoryFilter();
    const st = this.statusFilter();
    const sort = this.sortBy();

    const list = this.clubs().filter((c) => {
      const matchText =
        !q ||
        c.nom?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q) ||
        c.responsable?.toLowerCase().includes(q);
      const matchCat = !cat || c.category === cat;
      const matchStatus = !st || c.status === st;
      return matchText && matchCat && matchStatus;
    });

    return [...list].sort((a, b) => {
      if (sort === 'name-desc') return (b.nom ?? '').localeCompare(a.nom ?? '');
      if (sort === 'category') return (a.category ?? '').localeCompare(b.category ?? '');
      if (sort === 'active') {
        const aAct = a.status === 'ACTIVE' ? 0 : 1;
        const bAct = b.status === 'ACTIVE' ? 0 : 1;
        return aAct - bAct || (a.nom ?? '').localeCompare(b.nom ?? '');
      }
      return (a.nom ?? '').localeCompare(b.nom ?? '');
    });
  });

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.clubs.set([]);
      this.loading.set(false);
      return;
    }
    this.clubService.getAllClubs().subscribe({
      next: (list) => {
        this.clubs.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  resetFilters(): void {
    this.search.set('');
    this.categoryFilter.set('');
    this.statusFilter.set('');
  }

  categoryIcon(category?: string): string {
    const cat = (category ?? '').toUpperCase();
    if (cat === 'TECH') return 'fa-solid fa-laptop-code';
    if (cat === 'SPORT') return 'fa-solid fa-futbol';
    if (cat === 'CULTURE') return 'fa-solid fa-masks-theater';
    return 'fa-solid fa-people-group';
  }

  joinClub(club: Club): void {
    if (!this.auth.isAuthenticated()) {
      this.notifications.warning('Connectez-vous pour rejoindre un club.');
      void this.auth.login('/clubs');
      return;
    }
    const userId = this.auth.currentUser()?.id;
    if (!userId || !club.id) return;
    this.clubService
      .createMembership({ clubId: club.id, userId, role: 'MEMBER' })
      .subscribe(() => {
        this.notifications.success(`Adhésion enregistrée au club "${club.nom}" !`);
      });
  }
}
