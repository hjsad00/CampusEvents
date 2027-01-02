import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { Club, Membership } from '../../../core/models/club.model';
import { EventModel } from '../../../core/models/event.model';
import { ClubService } from '../../../core/services/club.service';
import { EventService } from '../../../core/services/event.service';
import { NotificationService } from '../../../core/services/notification.service';
import { isClubOwnedByUser } from '../../../core/utils/ownership.util';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-club-detail',
  standalone: true,
  imports: [DatePipe, RouterLink, MatButtonModule, PageLoaderComponent, StatusBadgeComponent],
  template: `
    <div class="page-container">
      <div class="ce-detail-nav">
        <div class="ce-breadcrumb">
          <a routerLink="/">Accueil</a><span>›</span>
          <a routerLink="/clubs">Clubs</a><span>›</span>
          <strong>{{ club()?.nom || 'Détail' }}</strong>
        </div>
        <a mat-stroked-button class="ce-btn-glass back-btn" routerLink="/clubs">
          <i class="fa-solid fa-arrow-left"></i>
          Tous les clubs
        </a>
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement du club..." />
      } @else if (club(); as cl) {
        <section class="ce-card ce-detail-hero">
          <div class="ce-hero-cover">
            <img [src]="clubCover(cl.category)" [alt]="cl.nom" />
            <div class="ce-hero-cover-scrim"></div>

            <div class="ce-hero-top">
              <div class="badge-group">
                <span class="cat-pill"><i [class]="categoryIcon(cl.category)"></i> {{ cl.category }}</span>
                @if (isMyClub()) {
                  <span class="ce-owner-badge"><i class="fa-solid fa-crown"></i> Mon club</span>
                }
              </div>
              <app-status-badge [status]="cl.status || 'ACTIVE'" />
            </div>

            <div class="ce-hero-bottom">
              <div>
                <h1>{{ cl.nom }}</h1>
                <p class="ce-hero-sub">Responsable : <strong>{{ cl.responsable }}</strong></p>
              </div>
              <div class="count-pill">
                <i class="fa-solid fa-users"></i>
                <strong>{{ members().length }}</strong> membre(s)
              </div>
            </div>
          </div>

          <div class="ce-strip-grid">
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i [class]="categoryIcon(cl.category)"></i></span>
              <div><small>Catégorie</small><strong>{{ cl.category }}</strong></div>
            </div>
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i class="fa-solid fa-user-tie"></i></span>
              <div><small>Responsable</small><strong>{{ cl.responsable }}</strong></div>
            </div>
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i class="fa-regular fa-calendar"></i></span>
              <div><small>Événements</small><strong>{{ clubEvents().length }} organisé(s)</strong></div>
            </div>
            <div class="ce-strip-item">
              <span class="ce-strip-ic"><i class="fa-solid fa-users"></i></span>
              <div><small>Communauté</small><strong>{{ members().length }} inscrit(s)</strong></div>
            </div>
          </div>
        </section>

        <div class="ce-detail-body">
          <div class="ce-detail-col">
            <section class="ce-card ce-panel">
              <h2><i class="fa-solid fa-circle-info"></i> À propos du club</h2>
              <p class="desc-txt">
                {{ cl.description || 'Association étudiante active organisant ateliers, rencontres et événements sur le campus.' }}
              </p>
            </section>

            <section class="ce-card ce-panel">
              <div class="ce-panel-head">
                <h2><i class="fa-solid fa-calendar-days"></i> Événements organisés ({{ clubEvents().length }})</h2>
                <a routerLink="/events" class="see-link">Catalogue →</a>
              </div>
              @if (clubEvents().length === 0) {
                <p class="muted">Aucun événement programmé pour le moment.</p>
              } @else {
                <div class="ev-cards-list">
                  @for (ev of clubEvents(); track ev.id; let idx = $index) {
                    <a class="ev-row-card" [routerLink]="['/events', ev.id]">
                      <img [src]="eventCover(ev, idx)" [alt]="ev.nom" class="ev-thumb" />
                      <div class="ev-row-info">
                        <small class="ev-date">{{ ev.date }} • {{ ev.lieu }}</small>
                        <strong>{{ ev.nom }}</strong>
                      </div>
                      <div class="ev-row-right">
                        @if (isMyClub()) {
                          <span class="ce-owner-badge"><i class="fa-solid fa-crown"></i> Mon événement</span>
                        }
                        <app-status-badge [status]="ev.statut || 'OUVERT'" />
                        <i class="fa-solid fa-chevron-right"></i>
                      </div>
                    </a>
                  }
                </div>
              }
            </section>
          </div>

          <aside class="ce-detail-sticky">
            <div class="ce-card ce-panel club-spotlight">
              <h3>Adhésion au club</h3>
              <p class="muted">
                Rejoignez <strong>{{ cl.nom }}</strong> pour participer à ses activités et recevoir les actualités associatives.
              </p>
              <div class="summary-rows">
                <div><span>Statut</span><strong>{{ cl.status || 'ACTIVE' }}</strong></div>
                <div><span>Membres</span><strong>{{ members().length }}</strong></div>
                <div><span>Événements</span><strong>{{ clubEvents().length }}</strong></div>
              </div>

              @if (myMembership(); as m) {
                <div class="member-badge">
                  <i class="fa-solid fa-circle-check"></i>
                  <span>Membre actif ({{ m.role }})</span>
                </div>
              } @else if (cl.status === 'ACTIVE') {
                <button mat-flat-button class="ce-btn-gradient full-width join-cta" [disabled]="joining()" (click)="joinClub(cl)">
                  <i class="fa-solid fa-user-plus"></i>
                  Rejoindre ce club
                </button>
              }
            </div>

            <div class="ce-card ce-panel">
              <h2><i class="fa-solid fa-users"></i> Membres ({{ members().length }})</h2>
              @if (members().length === 0) {
                <p class="muted">Aucun membre enregistré pour le moment.</p>
              } @else {
                <div class="members-grid">
                  @for (m of members().slice(0, 6); track m.id) {
                    <div class="member-pill">
                      <span class="member-ic"><i class="fa-solid fa-user"></i></span>
                      <div class="member-meta">
                        <strong>{{ m.userId }}</strong>
                        <small>{{ m.role }} @if (m.joinedAt) { • {{ m.joinedAt | date: 'shortDate' }} }</small>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </aside>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .back-btn { height: 34px; font-size: 0.82rem !important; }
      .badge-group { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .cat-pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px; font-size: 0.76rem; font-weight: 700; background: rgba(12, 16, 29, 0.82); border: 1px solid rgba(168, 85, 247, 0.45); color: #f5d0fe; backdrop-filter: blur(8px); }
      .count-pill { display: inline-flex; align-items: center; gap: 7px; padding: 6px 13px; border-radius: 999px; background: rgba(12, 16, 29, 0.84); border: 1px solid rgba(255, 255, 255, 0.2); color: #e2e8f0; font-size: 0.84rem; backdrop-filter: blur(8px); }
      .count-pill i { color: #fb923c; }
      .desc-txt { margin: 0; color: #cbd5e1; line-height: 1.7; font-size: 0.95rem; }
      .see-link { text-decoration: none; color: #c084fc; font-size: 0.84rem; font-weight: 600; }
      .muted { margin: 0; color: var(--ce-muted); font-size: 0.84rem; line-height: 1.5; }
      .ev-cards-list { display: flex; flex-direction: column; gap: 10px; }
      .ev-row-card { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; text-decoration: none; color: inherit; background: rgba(255, 255, 255, 0.04); border: 1px solid var(--ce-border); transition: border-color 0.16s ease, transform 0.16s ease; }
      .ev-row-card:hover { border-color: var(--ce-border-glow); transform: translateX(3px); }
      .ev-thumb { width: 64px; height: 48px; border-radius: 9px; object-fit: cover; flex-shrink: 0; }
      .ev-row-info { flex: 1; min-width: 0; }
      .ev-date { display: block; color: #f9a8d4; font-weight: 700; font-size: 0.74rem; }
      .ev-row-info strong { display: block; color: #ffffff; font-size: 0.94rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .ev-row-right { display: flex; align-items: center; gap: 10px; color: var(--ce-muted); }
      .club-spotlight { border-color: rgba(168, 85, 247, 0.45) !important; box-shadow: 0 18px 44px rgba(2, 6, 23, 0.6), 0 0 28px rgba(168, 85, 247, 0.16); display: flex; flex-direction: column; gap: 12px; }
      .club-spotlight h3 { margin: 0; font-size: 1.12rem; color: #ffffff; }
      .summary-rows { border-top: 1px solid rgba(255, 255, 255, 0.08); border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding: 10px 0; display: flex; flex-direction: column; gap: 6px; }
      .summary-rows div { display: flex; justify-content: space-between; font-size: 0.84rem; }
      .summary-rows span { color: var(--ce-muted); }
      .join-cta { height: 42px; }
      .member-badge { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 10px; background: rgba(34, 197, 94, 0.14); border: 1px solid rgba(74, 222, 128, 0.3); color: #4ade80; font-size: 0.86rem; font-weight: 600; }
      .members-grid { display: flex; flex-direction: column; gap: 8px; }
      .member-pill { display: flex; align-items: center; gap: 10px; padding: 9px 11px; border-radius: 11px; background: rgba(255, 255, 255, 0.04); border: 1px solid var(--ce-border-soft); }
      .member-ic { width: 32px; height: 32px; border-radius: 50%; background: var(--ce-gradient-soft); color: #e9d5ff; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 0.82rem; }
      .member-meta { min-width: 0; }
      .member-meta strong, .member-meta small { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .member-meta strong { font-size: 0.84rem; color: #ffffff; }
      .member-meta small { font-size: 0.74rem; color: var(--ce-muted); }
    `,
  ],
})
export class ClubDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly clubService = inject(ClubService);
  private readonly eventService = inject(EventService);
  readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  readonly loading = signal(true);
  readonly joining = signal(false);
  readonly club = signal<Club | null>(null);
  readonly members = signal<Membership[]>([]);
  readonly events = signal<EventModel[]>([]);

  private clubId = 0;

  readonly clubEvents = computed(() =>
    this.events().filter((ev) => ev.clubId === this.clubId)
  );

  readonly myMembership = computed(() => {
    const uid = this.auth.currentUser()?.id;
    if (!uid) return null;
    return this.members().find((m) => m.userId === uid) ?? null;
  });

  readonly isMyClub = computed(() =>
    isClubOwnedByUser(this.club(), this.auth.currentUser(), this.members())
  );

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.clubId = Number(params.get('id'));
      this.loadAll();
    });
  }

  private loadAll(): void {
    this.loading.set(true);
    forkJoin({
      club: this.clubService.getClubById(this.clubId),
      members: this.clubService.getMembershipsByClub(this.clubId).pipe(catchError(() => of([]))),
      events: this.eventService.getAllEvents().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ club, members, events }) => {
        this.club.set(club);
        this.members.set(members);
        this.events.set(events);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  clubCover(category?: string): string {
    const cat = (category ?? '').toUpperCase();
    if (cat === 'TECH') return 'images/vibe-hackathon.jpg';
    if (cat === 'SPORT') return 'images/vibe-sports.jpg';
    if (cat === 'CULTURE') return 'images/vibe-festival.jpg';
    return 'images/vibe-clubs.jpg';
  }

  eventCover(ev: EventModel, idx: number): string {
    const text = (ev.nom ?? '').toLowerCase();
    if (text.includes('hack') || text.includes('tech')) return 'images/vibe-hackathon.jpg';
    if (text.includes('sport') || text.includes('tournoi')) return 'images/vibe-sports.jpg';
    if (text.includes('gala') || text.includes('festival')) return 'images/vibe-festival.jpg';
    return idx % 2 === 0 ? 'images/vibe-clubs.jpg' : 'images/vibe-hackathon.jpg';
  }

  categoryIcon(category?: string): string {
    const cat = (category ?? '').toUpperCase();
    if (cat === 'TECH') return 'fa-solid fa-laptop-code';
    if (cat === 'SPORT') return 'fa-solid fa-futbol';
    if (cat === 'CULTURE') return 'fa-solid fa-masks-theater';
    return 'fa-solid fa-people-group';
  }

  joinClub(club: Club): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId || !club.id) return;
    this.joining.set(true);
    this.clubService
      .createMembership({ clubId: club.id, userId, role: 'MEMBER' })
      .subscribe({
        next: () => {
          this.joining.set(false);
          this.notifications.success(`Adhésion enregistrée au club "${club.nom}" !`);
          this.loadAll();
        },
        error: () => this.joining.set(false),
      });
  }
}
