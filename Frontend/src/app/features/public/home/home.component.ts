import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { Club } from '../../../core/models/club.model';
import { Category, EventModel } from '../../../core/models/event.model';
import { ClubService } from '../../../core/services/club.service';
import { EventService } from '../../../core/services/event.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, RouterLink, MatButtonModule, MatIconModule, StatusBadgeComponent],
  template: `
    <div class="page-container">
      <!-- HERO SECTION -->
      <section class="hero-grid">
        <div class="hero-left">
          <span class="spark-pill">✨ La vie universitaire en mouvement</span>
          <h1>Vivez le campus,<br />un événement à la fois</h1>
          <p class="hero-lead">
            Découvrez, participez et organisez la vie étudiante de votre université.
            Tournois, concerts, hackathons, ateliers et billets QR vous attendent.
          </p>

          <div class="search-pill">
            <mat-icon class="search-ic">search</mat-icon>
            <input
              type="text"
              [ngModel]="searchText()"
              (ngModelChange)="searchText.set($event)"
              (keyup.enter)="goSearch()"
              placeholder="Rechercher un événement, un club, un lieu..."
            />
            <button mat-flat-button class="ce-btn-gradient" (click)="goSearch()">Rechercher</button>
          </div>

          <div class="cat-pills">
            <a routerLink="/events" class="cat-pill">⚽ Sport</a>
            <a routerLink="/events" class="cat-pill">🎭 Culture</a>
            <a routerLink="/events" class="cat-pill">💻 Tech</a>
            <a routerLink="/events" class="cat-pill">🎨 Art</a>
            <a routerLink="/events" class="cat-pill">🌱 Écologie</a>
          </div>

          <div class="hero-cta">
            @if (auth.isAuthenticated()) {
              <a mat-flat-button class="ce-btn-gradient cta-lg" routerLink="/events">
                Découvrir les événements
              </a>
              <a mat-stroked-button class="cta-outline" routerLink="/club">Créer un club</a>
              <a mat-stroked-button class="cta-outline" routerLink="/student/tickets">
                <mat-icon>qr_code_2</mat-icon>
                Mes billets QR
              </a>
            } @else {
              <button mat-flat-button class="ce-btn-gradient cta-lg" (click)="auth.login()">
                Se connecter avec Keycloak
              </button>
              <a mat-stroked-button class="cta-outline" routerLink="/login">Accès plateforme</a>
            }
          </div>
        </div>

        <div class="hero-right">
          <div class="emblem-stage">
            <img src="images/campus-logo.jpg" alt="CampusEvents" class="hero-art" />
            <div class="floating-featured ce-card">
              <span class="feat-tag">À LA UNE</span>
              <h3>{{ featuredEvent()?.nom || 'Gala & Vie Campus' }}</h3>
              <p>{{ featuredEvent()?.date || 'Toute l’année' }} • {{ featuredEvent()?.lieu || 'Campus Central' }}</p>
            </div>
          </div>
        </div>
      </section>

      @if (!auth.keycloakAvailable()) {
        <div class="ce-card warn-banner">
          <mat-icon>warning</mat-icon>
          <div>
            <strong>Keycloak :</strong> {{ auth.keycloakError() }}
          </div>
        </div>
      }

      <!-- SECTION ÉVÉNEMENTS À LA UNE -->
      @if (auth.isAuthenticated()) {
        <section class="featured-section">
          <div class="section-head">
            <h2>Événements à la une</h2>
            <a routerLink="/events" class="see-all">
              Voir tout <mat-icon>arrow_forward</mat-icon>
            </a>
          </div>

          @if (events().length === 0) {
            <div class="empty-state">Aucun événement publié pour le moment.</div>
          } @else {
            <div class="cards-grid">
              @for (ev of events().slice(0, 3); track ev.id; let i = $index) {
                <article class="ce-card event-showcase">
                  <div class="cover-banner" [class]="'cover-' + (i % 3)">
                    <span class="date-badge">{{ ev.date }}</span>
                    <app-status-badge [status]="ev.statut || 'OUVERT'" />
                  </div>
                  <div class="showcase-body">
                    <div class="cat-line">{{ categoryName(ev.categoryId) }}</div>
                    <h3>{{ ev.nom }}</h3>
                    <div class="meta-line">
                      <mat-icon>groups</mat-icon> {{ clubName(ev.clubId) }}
                    </div>
                    <div class="meta-line">
                      <mat-icon>place</mat-icon> {{ ev.lieu }}
                    </div>
                    <div class="showcase-foot">
                      <span class="cap-txt">{{ ev.maxParticipants ?? '∞' }} places</span>
                      <a mat-flat-button class="ce-btn-gradient" [routerLink]="['/events', ev.id]">
                        S'inscrire
                      </a>
                    </div>
                  </div>
                </article>
              }
            </div>
          }
        </section>
      } @else {
        <section class="featured-section">
          <div class="cards-grid">
            <div class="ce-card feature-tile">
              <div class="tile-icon">🎫</div>
              <h3>Billets QR instantanés</h3>
              <p>Inscrivez-vous en un clic, suivez votre position en liste d'attente et recevez votre e-billet QR.</p>
            </div>
            <div class="ce-card feature-tile">
              <div class="tile-icon">🏛️</div>
              <h3>Clubs & Réservation de salles</h3>
              <p>Gérez vos événements étudiants, réservez des amphis et validez les entrées par QR code.</p>
            </div>
            <div class="ce-card feature-tile">
              <div class="tile-icon">📊</div>
              <h3>Pilotage Admin & IA</h3>
              <p>Statistiques en direct, validation des associations et prédictions d'affluence par Machine Learning.</p>
            </div>
          </div>
        </section>
      }
    </div>
  `,
  styles: [
    `
      .hero-grid {
        display: grid;
        grid-template-columns: 1.15fr 0.85fr;
        gap: 36px;
        align-items: center;
        padding: 16px 0 28px;
      }
      .spark-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: #fff7ed;
        border: 1px solid #fed7aa;
        color: #9a3412;
        padding: 6px 14px;
        border-radius: 999px;
        font-size: 0.84rem;
        font-weight: 600;
        margin-bottom: 16px;
      }
      .hero-left h1 {
        margin: 0 0 14px;
        font-size: clamp(2rem, 3.8vw, 3.1rem);
        font-weight: 800;
        line-height: 1.12;
        letter-spacing: -0.03em;
        color: #0f172a;
      }
      .hero-lead {
        font-size: 1.04rem;
        line-height: 1.6;
        color: #475569;
        max-width: 560px;
        margin-bottom: 22px;
      }
      .search-pill {
        display: flex;
        align-items: center;
        gap: 10px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 6px 8px 6px 14px;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
        max-width: 560px;
        margin-bottom: 16px;
      }
      .search-ic {
        color: #94a3b8;
      }
      .search-pill input {
        flex: 1;
        border: none;
        outline: none;
        font-size: 0.95rem;
        background: transparent;
        color: #0f172a;
      }
      .cat-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 22px;
      }
      .cat-pill {
        text-decoration: none;
        background: rgba(255, 255, 255, 0.9);
        border: 1px solid #e2e8f0;
        color: #334155;
        padding: 5px 12px;
        border-radius: 999px;
        font-size: 0.84rem;
        font-weight: 500;
      }
      .cat-pill:hover {
        border-color: #c21875;
        color: #c21875;
      }
      .hero-cta {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }
      .cta-lg {
        height: 44px;
        padding: 0 22px !important;
      }
      .cta-outline {
        height: 44px;
        border-radius: 12px !important;
        background: #ffffff;
      }
      .emblem-stage {
        position: relative;
        display: flex;
        justify-content: center;
        align-items: center;
      }
      .hero-art {
        width: min(390px, 100%);
        border-radius: 24px;
        mix-blend-mode: multiply;
      }
      .floating-featured {
        position: absolute;
        bottom: 8px;
        right: 8px;
        padding: 14px 18px;
        max-width: 240px;
      }
      .floating-featured h3 {
        margin: 6px 0 2px;
        font-size: 1rem;
        font-weight: 700;
      }
      .floating-featured p {
        margin: 0;
        font-size: 0.82rem;
        color: #64748b;
      }
      .feat-tag {
        display: inline-block;
        font-size: 0.68rem;
        font-weight: 700;
        padding: 3px 8px;
        border-radius: 6px;
        background: #fce7f3;
        color: #be185d;
      }
      .warn-banner {
        margin: 16px 0;
        padding: 14px 18px;
        display: flex;
        align-items: center;
        gap: 12px;
        background: #fef3c7;
        color: #92400e;
      }
      .featured-section {
        margin-top: 28px;
      }
      .section-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 18px;
      }
      .section-head h2 {
        margin: 0;
        font-size: 1.4rem;
        font-weight: 700;
      }
      .see-all {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        text-decoration: none;
        color: #475569;
        font-weight: 600;
      }
      .event-showcase {
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .cover-banner {
        height: 118px;
        padding: 14px;
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
      }
      .cover-0 {
        background: linear-gradient(135deg, #c21875 0%, #f05136 100%);
      }
      .cover-1 {
        background: linear-gradient(135deg, #2563eb 0%, #7c3aed 100%);
      }
      .cover-2 {
        background: linear-gradient(135deg, #0d9488 0%, #f7941d 100%);
      }
      .date-badge {
        background: rgba(255, 255, 255, 0.94);
        color: #0f172a;
        padding: 4px 10px;
        border-radius: 8px;
        font-size: 0.78rem;
        font-weight: 700;
      }
      .showcase-body {
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        flex: 1;
      }
      .cat-line {
        font-size: 0.78rem;
        font-weight: 600;
        color: #c21875;
      }
      .showcase-body h3 {
        margin: 0;
        font-size: 1.12rem;
        font-weight: 700;
      }
      .meta-line {
        display: flex;
        align-items: center;
        gap: 6px;
        color: #64748b;
        font-size: 0.86rem;
      }
      .meta-line mat-icon {
        font-size: 17px;
        width: 17px;
        height: 17px;
      }
      .showcase-foot {
        margin-top: auto;
        padding-top: 12px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .cap-txt {
        font-size: 0.84rem;
        color: #475569;
        font-weight: 500;
      }
      .feature-tile {
        padding: 24px;
      }
      .tile-icon {
        font-size: 2rem;
        margin-bottom: 10px;
      }
      .feature-tile h3 {
        margin: 0 0 8px;
        font-size: 1.1rem;
      }
      .feature-tile p {
        margin: 0;
        color: #64748b;
        line-height: 1.55;
      }
      @media (max-width: 900px) {
        .hero-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class HomeComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly eventService = inject(EventService);
  private readonly clubService = inject(ClubService);

  readonly events = signal<EventModel[]>([]);
  readonly clubs = signal<Club[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly searchText = signal('');

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      return;
    }
    forkJoin({
      events: this.eventService.getAllEvents().pipe(catchError(() => of([]))),
      clubs: this.clubService.getAllClubs().pipe(catchError(() => of([]))),
      categories: this.eventService.getAllCategories().pipe(catchError(() => of([]))),
    }).subscribe(({ events, clubs, categories }) => {
      this.events.set(events);
      this.clubs.set(clubs);
      this.categories.set(categories);
    });
  }

  featuredEvent(): EventModel | undefined {
    return this.events()[0];
  }

  categoryName(id?: number | null): string {
    return this.categories().find((c) => c.id === id)?.label ?? 'Événement Campus';
  }

  clubName(id?: number | null): string {
    return this.clubs().find((c) => c.id === id)?.nom ?? 'CampusEvents';
  }

  goSearch(): void {
    const q = this.searchText().trim();
    void this.router.navigate(['/events'], q ? { queryParams: { q } } : {});
  }
}
