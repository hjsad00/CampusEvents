import {
  AfterViewInit,
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { Club, Membership } from '../../../core/models/club.model';
import { Category, EventModel } from '../../../core/models/event.model';
import { ClubService } from '../../../core/services/club.service';
import { EventService } from '../../../core/services/event.service';
import { isEventOwnedByUser } from '../../../core/utils/ownership.util';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { AboutSectionComponent } from '../sections/about-section.component';
import { BenefitsSectionComponent } from '../sections/benefits-section.component';
import { ContactSectionComponent } from '../sections/contact-section.component';
import { FaqSectionComponent } from '../sections/faq-section.component';
import { HowItWorksSectionComponent } from '../sections/how-it-works-section.component';

const EVENT_COVERS = [
  'images/vibe-hackathon.jpg',
  'images/vibe-clubs.jpg',
  'images/vibe-festival.jpg',
  'images/vibe-sports.jpg',
];

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    StatusBadgeComponent,
    AboutSectionComponent,
    HowItWorksSectionComponent,
    BenefitsSectionComponent,
    FaqSectionComponent,
    ContactSectionComponent,
  ],
  template: `
    <div class="home-shell">
      <!-- HERO SECTION WITH MUTED VIDEO -->
      <section class="hero-stage">
        <video
          #heroVideo
          class="hero-video"
          autoplay
          [muted]="true"
          muted
          loop
          playsinline
          preload="metadata"
          (loadedmetadata)="forceMute()"
          (canplay)="forceMute()"
          aria-hidden="true"
        >
          <source src="videos/hero.mp4" type="video/mp4" />
        </video>
        <div class="hero-scrim" aria-hidden="true"></div>
        <div class="hero-glow" aria-hidden="true"></div>

        <div class="page-container hero-content">
          <div class="hero-left">
            <h1>
              Vivez le campus,<br />
              <span class="ce-gradient-text">un événement à la fois</span>
            </h1>
            <p class="hero-lead">
              La plateforme centrale dédiée à la vie étudiante : inscriptions simplifiées, billets
              QR sécurisés, gestion des clubs, salles du campus et suivi en temps réel.
            </p>

            <div class="hero-cta">
              @if (auth.isAuthenticated()) {
                <a mat-flat-button class="ce-btn-gradient cta-lg" routerLink="/events">
                  <i class="fa-solid fa-compass"></i>
                  Découvrir les événements
                </a>
                <a mat-stroked-button class="ce-btn-glass cta-lg" routerLink="/clubs">
                  <i class="fa-solid fa-users"></i>
                  Explorer les clubs
                </a>
              } @else {
                <button mat-flat-button class="ce-btn-gradient cta-lg" (click)="auth.login()">
                  <i class="fa-solid fa-right-to-bracket"></i>
                  Se connecter
                </button>
                <button mat-stroked-button class="ce-btn-glass cta-lg" (click)="auth.register()">
                  <i class="fa-solid fa-user-plus"></i>
                  Créer un compte
                </button>
                <a mat-stroked-button class="ce-btn-glass cta-lg" routerLink="/how-it-works">
                  <i class="fa-solid fa-circle-play"></i>
                  Comment ça marche
                </a>
              }
            </div>
          </div>
        </div>
      </section>

      <div class="page-container">
        @if (!auth.keycloakAvailable()) {
          <div class="ce-card warn-banner">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <div><strong>Authentification :</strong> {{ auth.keycloakError() }}</div>
          </div>
        }

        @if (auth.isAuthenticated()) {
          <!-- LIVE BACKEND EVENTS FOR AUTHENTICATED USERS -->
          <section class="info-section">
            <div class="section-head">
              <div class="title-block">
                <span class="sec-kicker"><i class="fa-solid fa-bolt"></i> AU PROGRAMME</span>
                <h2>Événements à la une</h2>
              </div>
              <a routerLink="/events" class="see-all">
                Voir tout <i class="fa-solid fa-arrow-right"></i>
              </a>
            </div>

            <div class="filter-pills" role="tablist" aria-label="Filtrer par catégorie">
              <button
                type="button"
                class="filter-pill"
                [class.active]="selectedCategoryId() === null"
                (click)="selectedCategoryId.set(null)"
              >
                Tous
              </button>
              @for (cat of categories(); track cat.id) {
                <button
                  type="button"
                  class="filter-pill"
                  [class.active]="selectedCategoryId() === cat.id"
                  (click)="selectedCategoryId.set(cat.id ?? null)"
                >
                  {{ cat.label }}
                </button>
              }
            </div>

            @if (visibleEvents().length === 0) {
              <div class="empty-state">Aucun événement publié pour cette catégorie.</div>
            } @else {
              <div class="carousel-stage">
                <button
                  type="button"
                  class="side-arrow left"
                  aria-label="Défiler vers la gauche"
                  (click)="scrollEvents(-1)"
                >
                  <i class="fa-solid fa-chevron-left"></i>
                </button>

                <div #eventsTrack class="showcase-track">
                  @for (ev of visibleEvents(); track ev.id; let i = $index) {
                    <a
                      class="ce-card event-showcase"
                      [class.featured-glow]="i === 0"
                      [routerLink]="['/events', ev.id]"
                    >
                      <div class="cover-media">
                        <img [src]="eventCover(ev, i)" [alt]="ev.nom" />
                        <div class="cover-scrim"></div>
                        <div class="cover-top">
                          <app-status-badge [status]="ev.statut || 'OUVERT'" />
                          <div class="date-box">
                            <span class="date-month">{{ formatMonth(ev.date) }}</span>
                            <span class="date-day">{{ formatDay(ev.date) }}</span>
                          </div>
                        </div>
                        <span class="cover-cat">
                          <i class="fa-solid fa-layer-group"></i> {{ categoryName(ev.categoryId) }}
                        </span>
                        @if (isMyEvent(ev)) {
                          <span class="ce-owner-badge cover-owner">
                            <i class="fa-solid fa-crown"></i> Mon événement
                          </span>
                        }
                      </div>

                      <div class="showcase-body">
                        <h3>{{ ev.nom }}</h3>
                        <div class="meta-line">
                          <i class="fa-solid fa-users"></i> {{ clubName(ev.clubId) }}
                        </div>
                        <div class="meta-line loc">
                          <i class="fa-solid fa-location-dot"></i> {{ ev.lieu }}
                        </div>

                        <div class="showcase-foot">
                          <span class="cap-txt">
                            <i class="fa-solid fa-ticket"></i>
                            <strong>{{ ev.maxParticipants ?? '∞' }}</strong> places
                          </span>
                          <span class="foot-btn" [class]="i === 0 ? 'ce-btn-gradient foot-btn' : 'ce-btn-glass foot-btn'">
                            S'inscrire <i class="fa-solid fa-arrow-right"></i>
                          </span>
                        </div>
                      </div>
                    </a>
                  }
                </div>

                <button
                  type="button"
                  class="side-arrow right"
                  aria-label="Défiler vers la droite"
                  (click)="scrollEvents(1)"
                >
                  <i class="fa-solid fa-chevron-right"></i>
                </button>
              </div>
            }
          </section>
        }

        <app-about-section />
        <app-how-it-works-section />
        <app-benefits-section />
        <app-faq-section />
        <app-contact-section />
      </div>
    </div>
  `,
  styles: [
    `
      .hero-left { max-width: 680px; }
      .hero-left h1 { margin: 0 0 16px; font-size: clamp(2.2rem, 4.3vw, 3.55rem); font-weight: 800; line-height: 1.08; letter-spacing: -0.03em; color: #ffffff; }
      .hero-lead { font-size: 1.05rem; line-height: 1.65; color: #cbd5e1; max-width: 560px; margin: 0 0 26px; }
      .hero-cta { display: flex; flex-wrap: wrap; gap: 12px; }
      .cta-lg { height: 46px; padding: 0 22px !important; font-size: 0.94rem !important; }
      .warn-banner { margin: 0 0 24px; padding: 14px 18px; display: flex; align-items: center; gap: 12px; background: rgba(245, 158, 11, 0.16); border-color: rgba(251, 191, 36, 0.35); color: #fde68a; }
      .info-section { margin-top: 38px; }
      .sec-kicker { display: inline-flex; align-items: center; gap: 6px; font-size: 0.74rem; font-weight: 700; letter-spacing: 0.08em; color: #c084fc; }
      .section-head, .cover-top, .showcase-foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
      .section-head { flex-wrap: wrap; gap: 14px; margin-bottom: 14px; align-items: flex-end; }
      .section-head h2 { margin: 4px 0 0; font-size: 1.55rem; font-weight: 800; letter-spacing: -0.02em; color: #ffffff; }
      .filter-pills { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 18px; }
      .filter-pill { display: inline-flex; align-items: center; background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(255, 255, 255, 0.13); color: #e2e8f0; padding: 6px 14px; border-radius: 999px; font-size: 0.82rem; font-weight: 500; cursor: pointer; transition: all 0.16s ease; }
      .filter-pill:hover { border-color: rgba(249, 115, 22, 0.65); color: #ffffff; }
      .filter-pill.active { background: var(--ce-gradient); border-color: transparent; color: #ffffff; font-weight: 600; box-shadow: 0 6px 18px rgba(168, 85, 247, 0.34); }
      .see-all { display: inline-flex; align-items: center; gap: 6px; text-decoration: none; color: #e2e8f0; font-weight: 600; font-size: 0.88rem; }
      .carousel-stage { position: relative; }
      .side-arrow {
        position: absolute; top: 46%; transform: translateY(-50%); z-index: 4; width: 42px; height: 42px;
        border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(12, 16, 29, 0.82); color: #ffffff; cursor: pointer; backdrop-filter: blur(12px);
        box-shadow: 0 10px 26px rgba(2, 6, 23, 0.6);
        display: inline-flex; align-items: center; justify-content: center; transition: all 0.18s ease;
      }
      .side-arrow:hover { background: var(--ce-gradient); border-color: transparent; transform: translateY(-50%) scale(1.06); }
      .side-arrow.left { left: -16px; }
      .side-arrow.right { right: -16px; }
      .showcase-track {
        display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory;
        scroll-behavior: smooth; padding: 6px 8px 14px;
        scrollbar-color: rgba(168, 85, 247, 0.45) rgba(255, 255, 255, 0.04); scrollbar-width: thin;
      }
      @media (max-width: 680px) { .side-arrow { display: none; } }
      .showcase-track::-webkit-scrollbar { height: 7px; }
      .showcase-track::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.04); border-radius: 999px; }
      .showcase-track::-webkit-scrollbar-thumb { background: rgba(168, 85, 247, 0.45); border-radius: 999px; }
      .event-showcase {
        flex: 0 0 264px; scroll-snap-align: start; text-decoration: none; color: inherit;
        overflow: hidden; display: flex; flex-direction: column; cursor: pointer;
        transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
      }
      .event-showcase:hover { transform: translateY(-4px); border-color: rgba(168, 85, 247, 0.6); box-shadow: 0 18px 36px rgba(2, 6, 23, 0.65); }
      .featured-glow { border-color: rgba(236, 72, 153, 0.48) !important; box-shadow: 0 14px 34px rgba(2, 6, 23, 0.5), 0 0 22px rgba(168, 85, 247, 0.2); }
      .cover-media { position: relative; height: 126px; overflow: hidden; background: #0f162a; }
      .cover-media img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 0.4s ease; }
      .event-showcase:hover .cover-media img { transform: scale(1.06); }
      .cover-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(12, 16, 29, 0.35) 0%, rgba(12, 16, 29, 0.18) 45%, rgba(12, 16, 29, 0.92) 100%); }
      .cover-top { position: relative; z-index: 2; padding: 10px 12px; align-items: flex-start; }
      .cover-cat {
        position: absolute; left: 10px; bottom: 10px; z-index: 2; display: inline-flex; align-items: center; gap: 5px;
        padding: 3px 9px; border-radius: 999px; font-size: 0.68rem; font-weight: 700; color: #f8fafc;
        background: rgba(12, 16, 29, 0.78); border: 1px solid rgba(255, 255, 255, 0.18); backdrop-filter: blur(8px);
      }
      .cover-cat i { color: #c084fc; }
      .cover-owner { position: absolute; right: 10px; bottom: 10px; z-index: 2; }
      .date-box { background: rgba(12, 16, 29, 0.84); border: 1px solid rgba(255, 255, 255, 0.22); border-radius: 10px; padding: 4px 8px; text-align: center; line-height: 1.05; min-width: 40px; backdrop-filter: blur(8px); }
      .date-month { display: block; font-size: 0.58rem; font-weight: 700; color: #f9a8d4; text-transform: uppercase; }
      .date-day { display: block; font-size: 0.94rem; font-weight: 800; color: #ffffff; }
      .showcase-body { padding: 14px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
      .showcase-body h3 { margin: 0 0 2px; font-size: 1.02rem; font-weight: 800; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .meta-line { display: flex; align-items: center; gap: 7px; font-size: 0.78rem; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .meta-line i { color: #c084fc; font-size: 0.74rem; width: 13px; text-align: center; }
      .meta-line.loc i { color: #fb923c; }
      .showcase-foot { margin-top: auto; padding-top: 10px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
      .cap-txt { display: inline-flex; align-items: center; gap: 5px; font-size: 0.78rem; color: #cbd5e1; }
      .cap-txt i { color: #fb923c; }
      .cap-txt strong { color: #ffffff; }
      .foot-btn { display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 11px !important; border-radius: 9px !important; font-size: 0.76rem !important; font-weight: 600; }
    `,
  ],
})
export class HomeComponent implements OnInit, AfterViewInit {
  readonly auth = inject(AuthService);
  private readonly eventService = inject(EventService);
  private readonly clubService = inject(ClubService);

  @ViewChild('heroVideo') heroVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('eventsTrack') eventsTrack?: ElementRef<HTMLDivElement>;

  readonly events = signal<EventModel[]>([]);
  readonly clubs = signal<Club[]>([]);
  readonly memberships = signal<Membership[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly selectedCategoryId = signal<number | null>(null);

  readonly visibleEvents = computed(() => {
    const catId = this.selectedCategoryId();
    const list = this.events();
    if (catId === null) {
      return list;
    }
    return list.filter((ev) => ev.categoryId === catId);
  });

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      return;
    }
    forkJoin({
      events: this.eventService.getAllEvents().pipe(catchError(() => of([]))),
      clubs: this.clubService.getAllClubs().pipe(catchError(() => of([]))),
      memberships: this.clubService.getAllMemberships().pipe(catchError(() => of([]))),
      categories: this.eventService.getAllCategories().pipe(catchError(() => of([]))),
    }).subscribe(({ events, clubs, memberships, categories }) => {
      this.events.set(events);
      this.clubs.set(clubs);
      this.memberships.set(memberships);
      this.categories.set(categories);
    });
  }

  ngAfterViewInit(): void {
    this.forceMute();
  }

  forceMute(): void {
    const video = this.heroVideo?.nativeElement;
    if (video) {
      video.defaultMuted = true;
      video.muted = true;
      video.volume = 0;
    }
  }

  scrollEvents(direction: number): void {
    const el = this.eventsTrack?.nativeElement;
    if (el) {
      el.scrollBy({ left: direction * 290, behavior: 'smooth' });
    }
  }

  eventCover(ev: EventModel, index: number): string {
    const text = `${ev.nom ?? ''} ${this.categoryName(ev.categoryId)}`.toLowerCase();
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
    return EVENT_COVERS[index % EVENT_COVERS.length];
  }

  categoryName(id?: number | null): string {
    return this.categories().find((c) => c.id === id)?.label ?? 'CampusEvents';
  }

  clubName(id?: number | null): string {
    return this.clubs().find((c) => c.id === id)?.nom ?? 'CampusEvents';
  }

  isMyEvent(ev: EventModel): boolean {
    return isEventOwnedByUser(ev, this.clubs(), this.auth.currentUser(), this.memberships());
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
}
