import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { Club, Membership } from '../../../core/models/club.model';
import { Category, EventModel } from '../../../core/models/event.model';
import { FeedbackResponse } from '../../../core/models/feedback.model';
import { Registration, Ticket } from '../../../core/models/registration.model';
import { Building, Venue, VenueBooking } from '../../../core/models/venue.model';
import { ClubService } from '../../../core/services/club.service';
import { EventService } from '../../../core/services/event.service';
import { FeedbackService } from '../../../core/services/feedback.service';
import { NotificationService } from '../../../core/services/notification.service';
import { RegistrationService } from '../../../core/services/registration.service';
import { VenueService } from '../../../core/services/venue.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

type ClubSection = 'overview' | 'events' | 'clubs' | 'bookings' | 'scanner';
type ClubModalKind = 'event' | 'club' | 'member' | 'booking' | 'registrations' | null;

interface ChartPoint {
  x: number;
  yReg: number;
  yCap: number;
  label: string;
  regCount: number;
  capCount: number;
}

function notBlankValidator(control: AbstractControl): ValidationErrors | null {
  const val = String(control.value ?? '');
  if (val.length > 0 && val.trim().length === 0) {
    return { blank: true };
  }
  return null;
}

function dateRangeValidator(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value as string | null;
  const end = group.get('endDate')?.value as string | null;
  if (start && end && end <= start) {
    return { dateOrder: true };
  }
  return null;
}

@Component({
  selector: 'app-club-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatMenuModule,
    MatDividerModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="adm-shell">
      <!-- DEDICATED ESPACE CLUB TOPBAR -->
      <header class="adm-topbar">
        <div class="adm-top-left">
          <a routerLink="/club" (click)="switchSection('overview')" class="adm-brand" title="Espace Club">
            <img src="images/campus-logo.png" alt="Logo CampusEvents" />
            <span class="ce-gradient-text">CAMPUS EVENTS</span>
            <span class="clb-role-chip">Espace Club</span>
          </a>

          <div class="adm-search">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
              [placeholder]="searchPlaceholder()"
            />
            @if (search()) {
              <button type="button" class="ce-clear-btn" (click)="search.set('')" aria-label="Effacer">
                <i class="fa-solid fa-xmark"></i>
              </button>
            }
          </div>
        </div>

        <div class="adm-top-right">
          <a routerLink="/" class="adm-glass-btn clb-site-link">
            <i class="fa-solid fa-arrow-left"></i>
            <span>Site Campus</span>
          </a>

          <button type="button" class="adm-cta-btn" (click)="openCreateEvent()">
            <i class="fa-solid fa-plus"></i>
            <span>Nouvel Événement</span>
          </button>

          <button
            type="button"
            class="adm-icon-btn"
            title="Liste d'attente & billets valides"
            (click)="switchSection('events')"
          >
            <i class="fa-regular fa-bell"></i>
            @if (waitlistedCount() > 0) {
              <span class="notif-dot">{{ waitlistedCount() }}</span>
            }
          </button>

          <button type="button" class="adm-profile-btn" [matMenuTriggerFor]="clubMenu">
            <span class="adm-avatar">
              {{ initials() }}
              <span class="online-dot"></span>
            </span>
            <span class="adm-name">{{ auth.displayName() }}</span>
            <i class="fa-solid fa-chevron-down caret"></i>
          </button>

          <mat-menu #clubMenu="matMenu" xPosition="before">
            <a mat-menu-item routerLink="/profile">
              <i class="fa-solid fa-id-badge menu-ic"></i>
              <span>Mon profil</span>
            </a>
            <a mat-menu-item routerLink="/">
              <i class="fa-solid fa-house menu-ic"></i>
              <span>Retour à l'accueil</span>
            </a>
            <button mat-menu-item (click)="loadData()">
              <i class="fa-solid fa-rotate menu-ic"></i>
              <span>Actualiser les données</span>
            </button>
            <mat-divider />
            <button mat-menu-item (click)="auth.logout()">
              <i class="fa-solid fa-right-from-bracket menu-ic"></i>
              <span>Se déconnecter</span>
            </button>
          </mat-menu>
        </div>
      </header>

      <div class="adm-body">
        <!-- FIXED GLASS SIDEBAR -->
        <aside class="adm-sidebar">
          <nav class="adm-nav" aria-label="Navigation Espace Club">
            <button type="button" class="adm-nav-item" [class.active]="section() === 'overview'" (click)="switchSection('overview')">
              <i class="fa-solid fa-table-cells-large"></i>
              <span>Tableau de bord</span>
            </button>
            <button type="button" class="adm-nav-item" [class.active]="section() === 'events'" (click)="switchSection('events')">
              <i class="fa-regular fa-calendar"></i>
              <span>Mes événements</span>
              <span class="nav-cnt">{{ events().length }}</span>
            </button>
            <button type="button" class="adm-nav-item" [class.active]="section() === 'clubs'" (click)="switchSection('clubs')">
              <i class="fa-solid fa-users"></i>
              <span>Clubs &amp; Membres</span>
              <span class="nav-cnt">{{ clubs().length }}</span>
            </button>
            <button type="button" class="adm-nav-item" [class.active]="section() === 'bookings'" (click)="switchSection('bookings')">
              <i class="fa-solid fa-door-open"></i>
              <span>Salles réservées</span>
              <span class="nav-cnt">{{ bookings().length }}</span>
            </button>
            <button type="button" class="adm-nav-item" [class.active]="section() === 'scanner'" (click)="switchSection('scanner')">
              <i class="fa-solid fa-qrcode"></i>
              <span>Billetterie &amp; Scan</span>
              @if (validTicketsCount() > 0) {
                <span class="nav-badge-warn">{{ validTicketsCount() }}</span>
              }
            </button>
          </nav>

          <div class="adm-side-bottom">
            <div class="quota-card">
              <div class="quota-head">
                <span>Taux de remplissage</span>
                <strong>{{ avgFillRate() }}%</strong>
              </div>
              <div class="quota-track">
                <div class="quota-fill" [style.width.%]="avgFillRate()"></div>
              </div>
            </div>

            <button type="button" class="adm-logout-btn" (click)="auth.logout()">
              <i class="fa-solid fa-right-from-bracket"></i>
              <span>Se déconnecter</span>
            </button>
          </div>
        </aside>

        <!-- MAIN WORKSPACE -->
        <main class="adm-main">
          <div class="adm-page-head">
            <div>
              <h1>{{ sectionLabel() }}</h1>
              <p>{{ sectionSubtitle() }}</p>
            </div>
            <div class="head-actions">
              <button type="button" class="adm-glass-btn" (click)="exportCsv()">
                <i class="fa-solid fa-file-export"></i>
                Exporter CSV ({{ exportScopeLabel() }})
              </button>
              <button type="button" class="adm-glass-btn" (click)="loadData()" [disabled]="loading()">
                <i class="fa-solid fa-rotate"></i>
                Actualiser
              </button>
            </div>
          </div>

          @if (loading()) {
            <app-page-loader label="Chargement de l'espace club..." />
          } @else {
            <!-- ================= 1. OVERVIEW ================= -->
            @if (section() === 'overview') {
              <div class="adm-kpi-row">
                <button type="button" class="adm-kpi" (click)="switchSection('events')">
                  <div class="kpi-top">
                    <div>
                      <span class="kpi-lbl">Inscriptions</span>
                      <strong class="kpi-val">{{ totalRegistrations() }}</strong>
                    </div>
                    <span class="kpi-ic purple"><i class="fa-solid fa-clipboard-check"></i></span>
                  </div>
                  <div class="kpi-foot">
                    <span class="trend-up">{{ confirmedRegistrations() }} confirmée(s)</span>
                    <svg class="spark" viewBox="0 0 60 20" aria-hidden="true">
                      <path d="M2,16 Q16,14 28,9 T58,3" fill="none" stroke="#c084fc" stroke-width="2" />
                    </svg>
                  </div>
                </button>

                <button type="button" class="adm-kpi" (click)="switchSection('events')">
                  <div class="kpi-top">
                    <div>
                      <span class="kpi-lbl">Événements actifs</span>
                      <strong class="kpi-val">{{ activeEventsCount() }}</strong>
                    </div>
                    <span class="kpi-ic pink"><i class="fa-regular fa-calendar"></i></span>
                  </div>
                  <div class="kpi-foot">
                    <span class="trend-up">Sur {{ events().length }} créé(s)</span>
                  </div>
                </button>

                <button type="button" class="adm-kpi" (click)="switchSection('bookings')">
                  <div class="kpi-top">
                    <div>
                      <span class="kpi-lbl">Salles réservées</span>
                      <strong class="kpi-val">{{ confirmedBookingsCount() }}</strong>
                    </div>
                    <span class="kpi-ic orange"><i class="fa-solid fa-door-open"></i></span>
                  </div>
                  <div class="kpi-foot">
                    <span class="trend-soft">{{ bookings().length }} réservation(s)</span>
                  </div>
                </button>

                <button type="button" class="adm-kpi" (click)="switchSection('scanner')">
                  <div class="kpi-top">
                    <div>
                      <span class="kpi-lbl">Note moyenne</span>
                      <strong class="kpi-val">{{ avgFeedbackScore() }} <small class="kpi-sub">/ 5</small></strong>
                    </div>
                    <span class="kpi-ic amber"><i class="fa-solid fa-star"></i></span>
                  </div>
                  <div class="kpi-foot">
                    <span class="trend-up">{{ feedbacks().length }} avis reçu(s)</span>
                  </div>
                </button>
              </div>

              <div class="adm-mid-grid">
                <section class="adm-panel">
                  <div class="panel-head">
                    <h3>Inscriptions &amp; Capacité par Événement</h3>
                    <span class="panel-sub">Temps réel • {{ confirmedRegistrations() }} confirmée(s)</span>
                  </div>

                  @if (chartData().points.length === 0) {
                    <p class="muted">Créez des événements pour afficher la courbe de participation.</p>
                  } @else {
                    <svg class="wave-svg" viewBox="0 0 680 188" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="clbPurpleFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="#a855f7" stop-opacity="0.45" />
                          <stop offset="100%" stop-color="#a855f7" stop-opacity="0.02" />
                        </linearGradient>
                        <linearGradient id="clbOrangeFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="#f97316" stop-opacity="0.42" />
                          <stop offset="100%" stop-color="#f97316" stop-opacity="0.02" />
                        </linearGradient>
                      </defs>

                      <line x1="28" y1="30" x2="652" y2="30" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4 4" />
                      <line x1="28" y1="74" x2="652" y2="74" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4 4" />
                      <line x1="28" y1="118" x2="652" y2="118" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4 4" />
                      <line x1="28" y1="158" x2="652" y2="158" stroke="rgba(255,255,255,0.12)" />

                      <path [attr.d]="chartData().capArea" fill="url(#clbOrangeFill)" />
                      <path [attr.d]="chartData().capLine" fill="none" stroke="#fb923c" stroke-width="2.5" />

                      <path [attr.d]="chartData().regArea" fill="url(#clbPurpleFill)" />
                      <path [attr.d]="chartData().regLine" fill="none" stroke="#c084fc" stroke-width="2.5" />

                      @for (pt of chartData().points; track pt.x) {
                        <circle [attr.cx]="pt.x" [attr.cy]="pt.yCap" r="4" fill="#ffffff" stroke="#fb923c" stroke-width="2">
                          <title>{{ pt.label }} — Capacité : {{ pt.capCount }}</title>
                        </circle>
                        <circle [attr.cx]="pt.x" [attr.cy]="pt.yReg" r="4.5" fill="#ffffff" stroke="#a855f7" stroke-width="2">
                          <title>{{ pt.label }} — Inscrits : {{ pt.regCount }}</title>
                        </circle>
                        <text [attr.x]="pt.x" y="177" text-anchor="middle" fill="#94a3b8" font-size="10">
                          {{ pt.label }}
                        </text>
                      }
                    </svg>

                    <div class="chart-legend">
                      <span><i class="dot-p"></i> Inscrits</span>
                      <span><i class="dot-o"></i> Capacité</span>
                    </div>
                  }
                </section>

                <aside class="adm-panel spotlight-panel">
                  <div class="spot-kicker"><i class="fa-solid fa-bolt"></i> Prochain Événement</div>
                  @if (nextEvent(); as ne) {
                    <h3>{{ ne.nom }}</h3>
                    <div class="spot-meta"><i class="fa-regular fa-calendar"></i> {{ ne.date }}</div>
                    <div class="spot-meta"><i class="fa-solid fa-location-dot"></i> {{ ne.lieu }}</div>
                    <div class="spot-stat">
                      <strong>{{ eventRegCount(ne.id) }}</strong>
                      <span>/ {{ ne.maxParticipants ?? '∞' }} inscrits</span>
                    </div>
                    <button mat-flat-button class="ce-btn-gradient full-width" (click)="openRegistrationsModal(ne)">
                      <i class="fa-solid fa-users-line"></i> Voir les inscrits
                    </button>
                  } @else {
                    <p class="muted">Aucun événement actif pour le moment.</p>
                  }

                  <button type="button" class="scanner-quick-btn" (click)="switchSection('scanner')">
                    <i class="fa-solid fa-qrcode"></i>
                    <span>Scanner un billet ({{ usedTicketsCount() }} validé(s)) →</span>
                  </button>
                </aside>
              </div>

              <section class="adm-panel">
                <div class="panel-head">
                  <h3>Événements à venir</h3>
                  <button type="button" class="link-btn" (click)="switchSection('events')">Tout gérer →</button>
                </div>
                <div class="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Événement</th>
                        <th>Club</th>
                        <th>Date</th>
                        <th>Lieu</th>
                        <th>Inscriptions</th>
                        <th>Statut</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (ev of filteredEvents().slice(0, 6); track ev.id) {
                        <tr>
                          <td><strong>{{ ev.nom }}</strong></td>
                          <td class="muted">{{ clubName(ev.clubId) }}</td>
                          <td>{{ ev.date }}</td>
                          <td class="muted">{{ ev.lieu }}</td>
                          <td>
                            <div><strong>{{ eventRegCount(ev.id) }}</strong> / {{ ev.maxParticipants ?? '∞' }}</div>
                            <div class="mini-bar"><div class="mini-fill" [style.width.%]="eventFillPct(ev)"></div></div>
                          </td>
                          <td><app-status-badge [status]="ev.statut || 'OUVERT'" /></td>
                          <td class="btn-row">
                            <a class="icon-act" [routerLink]="['/events', ev.id]" title="Voir la fiche"><i class="fa-regular fa-eye"></i></a>
                            <button type="button" class="icon-act" (click)="editEvent(ev)" title="Modifier"><i class="fa-solid fa-pen"></i></button>
                            <button mat-stroked-button class="btn-sm" (click)="openRegistrationsModal(ev)">Inscrits</button>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </section>
            }

            <!-- ================= 2. EVENTS ================= -->
            @if (section() === 'events') {
              <div class="adm-mini-stats">
                <div class="adm-mini-stat"><span>Total Événements</span><strong>{{ events().length }}</strong></div>
                <div class="adm-mini-stat"><span>Ouverts / Publiés</span><strong>{{ activeEventsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Annulés</span><strong>{{ cancelledEventsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Liste d'attente</span><strong>{{ waitlistedCount() }}</strong></div>
              </div>

              <div class="toolbar-split">
                <div class="ce-chips-row" style="margin: 0">
                  <button type="button" class="ce-chip" [class.active]="eventStatusFilter() === ''" (click)="eventStatusFilter.set('')">Tous ({{ events().length }})</button>
                  <button type="button" class="ce-chip" [class.active]="eventStatusFilter() === 'OPEN'" (click)="eventStatusFilter.set('OPEN')">Ouverts / Publiés</button>
                  <button type="button" class="ce-chip" [class.active]="eventStatusFilter() === 'CANCELLED'" (click)="eventStatusFilter.set('CANCELLED')">Annulés</button>
                </div>

                <div class="toolbar-right">
                  <div class="ce-sort-pill">
                    <i class="fa-solid fa-tags"></i>
                    <span class="ce-sort-label">Catégorie :</span>
                    <select [ngModel]="eventCategoryFilter()" (ngModelChange)="eventCategoryFilter.set($event)">
                      <option [ngValue]="null">Toutes</option>
                      @for (cat of categories(); track cat.id) {
                        <option [ngValue]="cat.id">{{ cat.label }}</option>
                      }
                    </select>
                  </div>
                  <button mat-flat-button class="ce-btn-gradient" (click)="openCreateEvent()">
                    <i class="fa-solid fa-plus"></i>
                    Créer un événement
                  </button>
                </div>
              </div>

              <section class="adm-panel">
                @if (filteredEvents().length === 0) {
                  <p class="muted">Aucun événement trouvé avec ces filtres.</p>
                } @else {
                  <div class="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Événement</th>
                          <th>Date</th>
                          <th>Lieu &amp; Club</th>
                          <th>Remplissage</th>
                          <th>Statut</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (ev of filteredEvents(); track ev.id) {
                          <tr>
                            <td>
                              <strong>{{ ev.nom }}</strong>
                              <div><span class="tag-mini">{{ categoryLabel(ev.categoryId) }}</span></div>
                            </td>
                            <td>{{ ev.date }}</td>
                            <td>
                              <div>{{ ev.lieu }}</div>
                              <div class="muted">{{ clubName(ev.clubId) }}</div>
                            </td>
                            <td>
                              <div><strong>{{ eventRegCount(ev.id) }}</strong> / {{ ev.maxParticipants ?? '∞' }}</div>
                              <div class="mini-bar"><div class="mini-fill" [style.width.%]="eventFillPct(ev)"></div></div>
                            </td>
                            <td><app-status-badge [status]="ev.statut || 'OUVERT'" /></td>
                            <td class="btn-row">
                              <a class="icon-act" [routerLink]="['/events', ev.id]" title="Voir la fiche"><i class="fa-regular fa-eye"></i></a>
                              <button type="button" class="icon-act" (click)="editEvent(ev)" title="Modifier"><i class="fa-solid fa-pen"></i></button>
                              @if (ev.statut !== 'PUBLISHED' && ev.statut !== 'OPEN' && ev.id) {
                                <button mat-flat-button class="ce-btn-gradient btn-sm" (click)="publishEvent(ev.id)">Publier</button>
                              }
                              @if (ev.statut !== 'CANCELLED' && ev.id) {
                                <button mat-stroked-button color="warn" class="btn-sm" (click)="cancelEvent(ev.id)">Annuler</button>
                              }
                              <button mat-stroked-button class="btn-sm" (click)="openRegistrationsModal(ev)">Inscrits</button>
                              @if (ev.id && confirmDeleteEventId() === ev.id) {
                                <span class="confirm-pill">
                                  Supprimer ?
                                  <button type="button" class="icon-act danger" (click)="deleteEvent(ev.id)" title="Confirmer"><i class="fa-solid fa-check"></i></button>
                                  <button type="button" class="icon-act" (click)="confirmDeleteEventId.set(null)" title="Annuler"><i class="fa-solid fa-xmark"></i></button>
                                </span>
                              } @else if (ev.id) {
                                <button type="button" class="icon-act danger" (click)="confirmDeleteEventId.set(ev.id)" title="Supprimer"><i class="fa-solid fa-trash"></i></button>
                              }
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              </section>
            }

            <!-- ================= 3. CLUBS & MEMBERS ================= -->
            @if (section() === 'clubs') {
              <div class="adm-mini-stats">
                <div class="adm-mini-stat"><span>Total Clubs</span><strong>{{ clubs().length }}</strong></div>
                <div class="adm-mini-stat"><span>Actifs</span><strong>{{ activeClubsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>En attente</span><strong>{{ pendingClubsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Membres du club</span><strong>{{ memberships().length }}</strong></div>
              </div>

              <div class="toolbar-split">
                <div class="ce-chips-row" style="margin: 0">
                  <button type="button" class="ce-chip" [class.active]="clubTab() === 'list'" (click)="clubTab.set('list')">Clubs ({{ clubs().length }})</button>
                  <button type="button" class="ce-chip" [class.active]="clubTab() === 'members'" (click)="clubTab.set('members')">Membres ({{ memberships().length }})</button>
                </div>

                <div class="toolbar-right">
                  @if (clubTab() === 'list') {
                    <div class="ce-sort-pill">
                      <i class="fa-solid fa-filter"></i>
                      <span class="ce-sort-label">Catégorie :</span>
                      <select [ngModel]="clubCategoryFilter()" (ngModelChange)="clubCategoryFilter.set($event)">
                        <option value="">Toutes</option>
                        <option value="TECH">TECH</option>
                        <option value="SPORT">SPORT</option>
                        <option value="CULTURE">CULTURE</option>
                      </select>
                    </div>
                    <button mat-flat-button class="ce-btn-gradient" (click)="openCreateClub()">
                      <i class="fa-solid fa-plus"></i>
                      Créer un club
                    </button>
                  } @else {
                    <div class="ce-sort-pill">
                      <i class="fa-solid fa-users"></i>
                      <span class="ce-sort-label">Club :</span>
                      <select [ngModel]="selectedClubId()" (ngModelChange)="selectClubMembers($event)">
                        @for (c of clubs(); track c.id) {
                          <option [ngValue]="c.id">{{ c.nom }}</option>
                        }
                      </select>
                    </div>
                    <button mat-flat-button class="ce-btn-gradient" (click)="openCreateMember()">
                      <i class="fa-solid fa-user-plus"></i>
                      Ajouter un membre
                    </button>
                  }
                </div>
              </div>

              @if (clubTab() === 'list') {
                <section class="adm-panel">
                  @if (filteredClubs().length === 0) {
                    <p class="muted">Aucun club trouvé.</p>
                  } @else {
                    <div class="table-wrap">
                      <table>
                        <thead>
                          <tr><th>Club</th><th>Catégorie</th><th>Responsable</th><th>Statut</th><th>Actions</th></tr>
                        </thead>
                        <tbody>
                          @for (c of filteredClubs(); track c.id) {
                            <tr>
                              <td>
                                <strong>{{ c.nom }}</strong>
                                <div class="muted clip-txt">{{ c.description }}</div>
                              </td>
                              <td><span class="tag-mini">{{ c.category }}</span></td>
                              <td class="muted">{{ c.responsable }}</td>
                              <td><app-status-badge [status]="c.status || 'ACTIVE'" /></td>
                              <td class="btn-row">
                                <a class="icon-act" [routerLink]="['/clubs', c.id]" title="Voir la fiche"><i class="fa-regular fa-eye"></i></a>
                                <button type="button" class="icon-act" (click)="editClub(c)" title="Modifier"><i class="fa-solid fa-pen"></i></button>
                                <button mat-stroked-button class="btn-sm" (click)="c.id && viewClubMembersTab(c.id)">Membres</button>
                              </td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  }
                </section>
              } @else {
                <section class="adm-panel">
                  <div class="panel-head">
                    <h3>Membres — {{ clubName(selectedClubId()) }}</h3>
                    <span class="panel-sub">{{ filteredMemberships().length }} membre(s) affiché(s)</span>
                  </div>
                  @if (filteredMemberships().length === 0) {
                    <p class="muted">Aucun membre enregistré pour ce club.</p>
                  } @else {
                    <div class="table-wrap">
                      <table>
                        <thead>
                          <tr><th>Utilisateur</th><th>Club</th><th>Rôle</th><th>Actions</th></tr>
                        </thead>
                        <tbody>
                          @for (m of filteredMemberships(); track m.id) {
                            <tr>
                              <td><strong>{{ m.userId }}</strong></td>
                              <td class="muted">{{ clubName(m.clubId) }}</td>
                              <td><span class="tag-mini">{{ m.role }}</span></td>
                              <td class="btn-row">
                                @if (m.id && confirmDeleteMemberId() === m.id) {
                                  <span class="confirm-pill">
                                    Retirer ?
                                    <button type="button" class="icon-act danger" (click)="deleteMember(m.id)" title="Confirmer"><i class="fa-solid fa-check"></i></button>
                                    <button type="button" class="icon-act" (click)="confirmDeleteMemberId.set(null)" title="Annuler"><i class="fa-solid fa-xmark"></i></button>
                                  </span>
                                } @else if (m.id) {
                                  <button type="button" class="icon-act danger" (click)="confirmDeleteMemberId.set(m.id)" title="Retirer"><i class="fa-solid fa-trash"></i></button>
                                }
                              </td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  }
                </section>
              }
            }

            <!-- ================= 4. BOOKINGS ================= -->
            @if (section() === 'bookings') {
              <div class="adm-mini-stats">
                <div class="adm-mini-stat"><span>Total Réservations</span><strong>{{ bookings().length }}</strong></div>
                <div class="adm-mini-stat"><span>Confirmées</span><strong>{{ confirmedBookingsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Salles disponibles</span><strong>{{ activeVenuesCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Bâtiments</span><strong>{{ buildings().length }}</strong></div>
              </div>

              <div class="toolbar-split">
                <div class="ce-chips-row" style="margin: 0">
                  <button type="button" class="ce-chip" [class.active]="bookingStatusFilter() === ''" (click)="bookingStatusFilter.set('')">Toutes ({{ bookings().length }})</button>
                  <button type="button" class="ce-chip" [class.active]="bookingStatusFilter() === 'CONFIRMED'" (click)="bookingStatusFilter.set('CONFIRMED')">Confirmées</button>
                  <button type="button" class="ce-chip" [class.active]="bookingStatusFilter() === 'RELEASED'" (click)="bookingStatusFilter.set('RELEASED')">Libérées</button>
                </div>

                <button mat-flat-button class="ce-btn-gradient" (click)="openCreateBooking()">
                  <i class="fa-solid fa-plus"></i>
                  Réserver une salle
                </button>
              </div>

              <section class="adm-panel">
                @if (filteredBookings().length === 0) {
                  <p class="muted">Aucune réservation trouvée.</p>
                } @else {
                  <div class="table-wrap">
                    <table>
                      <thead>
                        <tr><th>Salle</th><th>Événement</th><th>Club</th><th>Créneau</th><th>Statut</th><th>Actions</th></tr>
                      </thead>
                      <tbody>
                        @for (bk of filteredBookings(); track bk.id) {
                          <tr>
                            <td><strong>{{ venueName(bk.venueId) }}</strong></td>
                            <td class="muted">{{ eventName(bk.eventId) }}</td>
                            <td class="muted">{{ clubName(bk.clubId) }}</td>
                            <td>
                              <div>{{ bk.startDate | date: 'short' }}</div>
                              <div class="muted">→ {{ bk.endDate | date: 'short' }}</div>
                            </td>
                            <td><app-status-badge [status]="bk.status || 'CONFIRMED'" /></td>
                            <td class="btn-row">
                              <a class="icon-act" [routerLink]="['/venues', bk.venueId]" title="Voir la salle"><i class="fa-regular fa-eye"></i></a>
                              @if (bk.status === 'CONFIRMED' && bk.id) {
                                @if (confirmReleaseBookingId() === bk.id) {
                                  <span class="confirm-pill">
                                    Libérer ?
                                    <button type="button" class="icon-act danger" (click)="releaseBooking(bk.id)" title="Confirmer"><i class="fa-solid fa-check"></i></button>
                                    <button type="button" class="icon-act" (click)="confirmReleaseBookingId.set(null)" title="Annuler"><i class="fa-solid fa-xmark"></i></button>
                                  </span>
                                } @else {
                                  <button mat-stroked-button color="warn" class="btn-sm" (click)="confirmReleaseBookingId.set(bk.id)">Libérer</button>
                                }
                              }
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              </section>
            }

            <!-- ================= 5. TICKETS & QR SCANNER ================= -->
            @if (section() === 'scanner') {
              <div class="adm-mini-stats">
                <div class="adm-mini-stat"><span>Total Billets</span><strong>{{ tickets().length }}</strong></div>
                <div class="adm-mini-stat"><span>Valides</span><strong>{{ validTicketsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Check-in effectués</span><strong>{{ usedTicketsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Annulés</span><strong>{{ cancelledTicketsCount() }}</strong></div>
              </div>

              <div class="scanner-grid">
                <section class="adm-panel scan-box">
                  <div class="scan-head">
                    <span class="modal-badge-ic"><i class="fa-solid fa-qrcode"></i></span>
                    <div>
                      <h3>Scanner ou saisir un billet</h3>
                      <p class="adm-modal-sub">Code billet (<code>TKT-...</code>) ou payload QR (<code>QR:1:TKT-...</code>)</p>
                    </div>
                  </div>

                  <div class="adm-field-box" style="margin-top: 14px">
                    <i class="fa-solid fa-barcode"></i>
                    <input
                      [ngModel]="ticketSearch()"
                      (ngModelChange)="ticketSearch.set($event)"
                      (keyup.enter)="validateAndCheckInByCode()"
                      placeholder="TKT-XXXXXXXX ou QR:1:TKT-..."
                    />
                  </div>

                  <button mat-flat-button class="ce-btn-gradient full-width" style="margin-top: 12px" (click)="validateAndCheckInByCode()">
                    <i class="fa-solid fa-check-double"></i>
                    Valider &amp; effectuer le check-in
                  </button>

                  @if (scannedTicket(); as st) {
                    <div class="scan-result">
                      <div>
                        <strong>Billet #{{ st.id }} — {{ st.code }}</strong>
                        <div class="muted">{{ st.qrPayload }}</div>
                      </div>
                      <app-status-badge [status]="st.status || 'VALID'" />
                    </div>
                  }
                </section>

                <section class="adm-panel">
                  <div class="panel-head">
                    <h3>Billets émis ({{ filteredTickets().length }})</h3>
                    <div class="ce-chips-row" style="margin: 0">
                      <button type="button" class="ce-chip" [class.active]="ticketStatusFilter() === ''" (click)="ticketStatusFilter.set('')">Tous</button>
                      <button type="button" class="ce-chip" [class.active]="ticketStatusFilter() === 'VALID'" (click)="ticketStatusFilter.set('VALID')">VALID</button>
                      <button type="button" class="ce-chip" [class.active]="ticketStatusFilter() === 'USED'" (click)="ticketStatusFilter.set('USED')">USED</button>
                    </div>
                  </div>

                  @if (filteredTickets().length === 0) {
                    <p class="muted">Aucun billet trouvé.</p>
                  } @else {
                    <div class="table-wrap">
                      <table>
                        <thead>
                          <tr><th>Code</th><th>Payload QR</th><th>Statut</th><th>Action</th></tr>
                        </thead>
                        <tbody>
                          @for (t of filteredTickets(); track t.id) {
                            <tr>
                              <td><code>{{ t.code }}</code></td>
                              <td class="muted">{{ t.qrPayload }}</td>
                              <td><app-status-badge [status]="t.status || 'VALID'" /></td>
                              <td>
                                @if (t.status === 'VALID' && t.id) {
                                  <button mat-flat-button class="ce-btn-gradient btn-sm" (click)="checkInById(t.id)">Check-in</button>
                                } @else {
                                  <span class="muted">—</span>
                                }
                              </td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  }
                </section>
              </div>
            }
          }
        </main>
      </div>

      <!-- ================= ENHANCED GLASS MODALS ================= -->
      @if (activeModal(); as modalKind) {
        <div class="adm-modal-backdrop" (click)="closeModal()" (keyup.escape)="closeModal()">
          <div class="adm-modal" [class.modal-wide]="modalKind === 'event' || modalKind === 'registrations'" (click)="$event.stopPropagation()">
            <!-- 1. EVENT MODAL -->
            @if (modalKind === 'event') {
              <div class="adm-modal-head">
                <div class="adm-modal-title-group">
                  <span class="modal-badge-ic"><i class="fa-regular fa-calendar-plus"></i></span>
                  <div>
                    <h3>{{ editingEventId() ? 'Modifier l’événement' : 'Nouvel événement' }}</h3>
                    <p class="adm-modal-sub">Planification, capacité, club organisateur et lieu</p>
                  </div>
                </div>
                <button type="button" class="adm-modal-close" (click)="closeModal()" aria-label="Fermer"><i class="fa-solid fa-xmark"></i></button>
              </div>

              <form [formGroup]="eventForm" (ngSubmit)="saveEvent()">
                <div class="ce-filter-field">
                  <div class="adm-lbl-row">
                    <label for="eNom">Nom de l'événement *</label>
                    <span class="adm-char-cnt">{{ (eventForm.value.nom ?? '').length }}/100</span>
                  </div>
                  <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(eventForm, 'nom')" [class.is-valid]="isFieldValid(eventForm, 'nom')">
                    <i class="fa-solid fa-sparkles"></i>
                    <input id="eNom" formControlName="nom" placeholder="Ex : Hackathon IA Campus" />
                    @if (isFieldValid(eventForm, 'nom')) { <i class="fa-solid fa-circle-check ok-ic"></i> }
                  </div>
                  @if (eventNameError(); as msg) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> {{ msg }}</small>
                  }
                </div>

                <div class="form-grid-2">
                  <div class="ce-filter-field">
                    <label for="eDate">Date *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(eventForm, 'date')" [class.is-valid]="isFieldValid(eventForm, 'date')">
                      <i class="fa-regular fa-calendar"></i>
                      <input id="eDate" type="date" formControlName="date" />
                    </div>
                    @if (isFieldInvalid(eventForm, 'date')) {
                      <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> Sélectionnez une date.</small>
                    }
                  </div>

                  <div class="ce-filter-field">
                    <label for="eMax">Capacité max *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(eventForm, 'maxParticipants')" [class.is-valid]="isFieldValid(eventForm, 'maxParticipants')">
                      <i class="fa-solid fa-users"></i>
                      <input id="eMax" type="number" formControlName="maxParticipants" placeholder="100" />
                    </div>
                    @if (eventCapacityError(); as msg) {
                      <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> {{ msg }}</small>
                    }
                  </div>
                </div>

                <div class="ce-filter-field">
                  <label for="eLieu">Lieu *</label>
                  <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(eventForm, 'lieu')" [class.is-valid]="isFieldValid(eventForm, 'lieu')">
                    <i class="fa-solid fa-location-dot"></i>
                    <input id="eLieu" formControlName="lieu" placeholder="Ex : Grand Amphi A" />
                  </div>
                  @if (isFieldInvalid(eventForm, 'lieu')) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> Le lieu est obligatoire (min. 2 caractères).</small>
                  }
                </div>

                <div class="form-grid-2">
                  <div class="ce-filter-field">
                    <label for="eClub">Club organisateur *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(eventForm, 'clubId')" [class.is-valid]="isFieldValid(eventForm, 'clubId')">
                      <i class="fa-solid fa-people-group"></i>
                      <select id="eClub" formControlName="clubId">
                        <option [ngValue]="0" disabled>Choisir un club...</option>
                        @for (c of clubs(); track c.id) {
                          <option [ngValue]="c.id">{{ c.nom }}</option>
                        }
                      </select>
                    </div>
                    @if (isFieldInvalid(eventForm, 'clubId')) {
                      <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> Sélectionnez un club.</small>
                    }
                  </div>

                  <div class="ce-filter-field">
                    <label for="eCat">Catégorie *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(eventForm, 'categoryId')" [class.is-valid]="isFieldValid(eventForm, 'categoryId')">
                      <i class="fa-solid fa-tag"></i>
                      <select id="eCat" formControlName="categoryId">
                        <option [ngValue]="0" disabled>Choisir...</option>
                        @for (cat of categories(); track cat.id) {
                          <option [ngValue]="cat.id">{{ cat.label }}</option>
                        }
                      </select>
                    </div>
                    @if (isFieldInvalid(eventForm, 'categoryId')) {
                      <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> Sélectionnez une catégorie.</small>
                    }
                  </div>
                </div>

                <div class="ce-filter-field">
                  <label for="eVenue">Salle associée (optionnel)</label>
                  <div class="adm-field-box">
                    <i class="fa-solid fa-door-open"></i>
                    <select id="eVenue" formControlName="venueId">
                      <option [ngValue]="null">Aucune salle liée</option>
                      @for (v of venues(); track v.id) {
                        <option [ngValue]="v.id">{{ v.name }} ({{ v.capacity }} pl.)</option>
                      }
                    </select>
                  </div>
                </div>

                <div class="ce-filter-field">
                  <div class="adm-lbl-row">
                    <label for="eDesc">Description *</label>
                    <span class="adm-char-cnt">{{ (eventForm.value.description ?? '').length }}/500</span>
                  </div>
                  <div class="adm-textarea-box" [class.is-invalid]="isFieldInvalid(eventForm, 'description')" [class.is-valid]="isFieldValid(eventForm, 'description')">
                    <textarea id="eDesc" rows="3" formControlName="description" placeholder="Programme, intervenants, prérequis..."></textarea>
                  </div>
                  @if (isFieldInvalid(eventForm, 'description')) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> La description est obligatoire (min. 5 caractères).</small>
                  }
                </div>

                <div class="modal-actions">
                  <button mat-stroked-button type="button" (click)="closeModal()" [disabled]="saving()">Annuler</button>
                  <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="saving()">
                    <i [class]="saving() ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
                    {{ saving() ? 'Enregistrement...' : (editingEventId() ? 'Mettre à jour' : 'Créer l’événement') }}
                  </button>
                </div>
              </form>
            }

            <!-- 2. CLUB MODAL -->
            @if (modalKind === 'club') {
              <div class="adm-modal-head">
                <div class="adm-modal-title-group">
                  <span class="modal-badge-ic"><i class="fa-solid fa-users"></i></span>
                  <div>
                    <h3>{{ editingClubId() ? 'Modifier le club' : 'Nouveau club' }}</h3>
                    <p class="adm-modal-sub">Association étudiante, responsable et catégorie</p>
                  </div>
                </div>
                <button type="button" class="adm-modal-close" (click)="closeModal()" aria-label="Fermer"><i class="fa-solid fa-xmark"></i></button>
              </div>

              <form [formGroup]="clubForm" (ngSubmit)="saveClub()">
                <div class="ce-filter-field">
                  <div class="adm-lbl-row">
                    <label for="cNom">Nom du club *</label>
                    <span class="adm-char-cnt">{{ (clubForm.value.nom ?? '').length }}/80</span>
                  </div>
                  <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(clubForm, 'nom') || clubDuplicateError()" [class.is-valid]="isFieldValid(clubForm, 'nom') && !clubDuplicateError()">
                    <i class="fa-solid fa-signature"></i>
                    <input id="cNom" formControlName="nom" placeholder="Ex : Club Robotique" />
                    @if (isFieldValid(clubForm, 'nom') && !clubDuplicateError()) { <i class="fa-solid fa-circle-check ok-ic"></i> }
                  </div>
                  @if (clubNameError(); as msg) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> {{ msg }}</small>
                  }
                </div>

                <div class="ce-filter-field">
                  <label for="cResp">Responsable *</label>
                  <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(clubForm, 'responsable')" [class.is-valid]="isFieldValid(clubForm, 'responsable')">
                    <i class="fa-solid fa-user-tie"></i>
                    <input id="cResp" formControlName="responsable" placeholder="Nom du responsable" />
                  </div>
                  @if (isFieldInvalid(clubForm, 'responsable')) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> Le nom du responsable est obligatoire.</small>
                  }
                </div>

                <div class="ce-filter-field">
                  <label>Catégorie *</label>
                  <div class="adm-choice-grid cols-3">
                    @for (catOpt of clubCategoryOptions; track catOpt.value) {
                      <button type="button" class="adm-choice-btn" [class.active]="clubForm.value.category === catOpt.value" (click)="clubForm.patchValue({ category: catOpt.value })">
                        <i [class]="catOpt.icon"></i>
                        <span>{{ catOpt.value }}</span>
                      </button>
                    }
                  </div>
                </div>

                <div class="ce-filter-field">
                  <div class="adm-lbl-row">
                    <label for="cDesc">Description *</label>
                    <span class="adm-char-cnt">{{ (clubForm.value.description ?? '').length }}/400</span>
                  </div>
                  <div class="adm-textarea-box" [class.is-invalid]="isFieldInvalid(clubForm, 'description')" [class.is-valid]="isFieldValid(clubForm, 'description')">
                    <textarea id="cDesc" rows="3" formControlName="description" placeholder="Mission, activités et rythme des réunions..."></textarea>
                  </div>
                  @if (isFieldInvalid(clubForm, 'description')) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> Ajoutez une description (min. 5 caractères).</small>
                  }
                </div>

                <div class="modal-actions">
                  <button mat-stroked-button type="button" (click)="closeModal()" [disabled]="saving()">Annuler</button>
                  <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="saving()">
                    <i [class]="saving() ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
                    {{ saving() ? 'Enregistrement...' : (editingClubId() ? 'Mettre à jour' : 'Créer & soumettre') }}
                  </button>
                </div>
              </form>
            }

            <!-- 3. MEMBER MODAL -->
            @if (modalKind === 'member') {
              <div class="adm-modal-head">
                <div class="adm-modal-title-group">
                  <span class="modal-badge-ic"><i class="fa-solid fa-user-plus"></i></span>
                  <div>
                    <h3>Ajouter un membre</h3>
                    <p class="adm-modal-sub">Affecter un étudiant ou co-responsable au club</p>
                  </div>
                </div>
                <button type="button" class="adm-modal-close" (click)="closeModal()" aria-label="Fermer"><i class="fa-solid fa-xmark"></i></button>
              </div>

              <form [formGroup]="memberForm" (ngSubmit)="addMember()">
                <div class="ce-filter-field">
                  <label for="mClub">Club *</label>
                  <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(memberForm, 'clubId')" [class.is-valid]="isFieldValid(memberForm, 'clubId')">
                    <i class="fa-solid fa-people-group"></i>
                    <select id="mClub" formControlName="clubId">
                      <option [ngValue]="0" disabled>Choisir un club...</option>
                      @for (c of clubs(); track c.id) {
                        <option [ngValue]="c.id">{{ c.nom }}</option>
                      }
                    </select>
                  </div>
                </div>

                <div class="ce-filter-field">
                  <label for="mUser">Identifiant utilisateur *</label>
                  <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(memberForm, 'userId')" [class.is-valid]="isFieldValid(memberForm, 'userId')">
                    <i class="fa-solid fa-at"></i>
                    <input id="mUser" formControlName="userId" placeholder="Ex : louay ou student-3" />
                  </div>
                  @if (isFieldInvalid(memberForm, 'userId')) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> L'identifiant utilisateur est obligatoire.</small>
                  }
                </div>

                <div class="ce-filter-field">
                  <label>Rôle dans le club *</label>
                  <div class="adm-choice-grid cols-2">
                    <button type="button" class="adm-choice-btn" [class.active]="memberForm.value.role === 'MEMBER'" (click)="memberForm.patchValue({ role: 'MEMBER' })">
                      <i class="fa-solid fa-user"></i>
                      <span>MEMBER</span>
                    </button>
                    <button type="button" class="adm-choice-btn" [class.active]="memberForm.value.role === 'MANAGER'" (click)="memberForm.patchValue({ role: 'MANAGER' })">
                      <i class="fa-solid fa-user-shield"></i>
                      <span>MANAGER</span>
                    </button>
                  </div>
                </div>

                <div class="modal-actions">
                  <button mat-stroked-button type="button" (click)="closeModal()" [disabled]="saving()">Annuler</button>
                  <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="saving()">
                    <i [class]="saving() ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
                    {{ saving() ? 'Ajout...' : 'Ajouter au club' }}
                  </button>
                </div>
              </form>
            }

            <!-- 4. BOOKING MODAL -->
            @if (modalKind === 'booking') {
              <div class="adm-modal-head">
                <div class="adm-modal-title-group">
                  <span class="modal-badge-ic"><i class="fa-solid fa-door-open"></i></span>
                  <div>
                    <h3>Nouvelle réservation de salle</h3>
                    <p class="adm-modal-sub">Choisissez le bâtiment, l'espace et le créneau horaire</p>
                  </div>
                </div>
                <button type="button" class="adm-modal-close" (click)="closeModal()" aria-label="Fermer"><i class="fa-solid fa-xmark"></i></button>
              </div>

              <form [formGroup]="bookingForm" (ngSubmit)="createBooking()">
                <div class="form-grid-2">
                  <div class="ce-filter-field">
                    <label for="bBld">Bâtiment *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(bookingForm, 'buildingId')" [class.is-valid]="isFieldValid(bookingForm, 'buildingId')">
                      <i class="fa-solid fa-building"></i>
                      <select id="bBld" formControlName="buildingId" (change)="onBuildingSelectChange()">
                        <option [ngValue]="0" disabled>Choisir...</option>
                        @for (b of buildings(); track b.id) {
                          <option [ngValue]="b.id">{{ b.name }}</option>
                        }
                      </select>
                    </div>
                  </div>

                  <div class="ce-filter-field">
                    <label for="bVenue">Salle *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(bookingForm, 'venueId')" [class.is-valid]="isFieldValid(bookingForm, 'venueId')">
                      <i class="fa-solid fa-door-open"></i>
                      <select id="bVenue" formControlName="venueId">
                        <option [ngValue]="0" disabled>Choisir une salle...</option>
                        @for (v of filteredVenuesForBooking(); track v.id) {
                          <option [ngValue]="v.id">{{ v.name }} ({{ v.type }}, {{ v.capacity }} pl.)</option>
                        }
                      </select>
                    </div>
                  </div>
                </div>

                <div class="form-grid-2">
                  <div class="ce-filter-field">
                    <label for="bEvt">Événement *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(bookingForm, 'eventId')" [class.is-valid]="isFieldValid(bookingForm, 'eventId')">
                      <i class="fa-regular fa-calendar"></i>
                      <select id="bEvt" formControlName="eventId">
                        <option [ngValue]="0" disabled>Choisir...</option>
                        @for (ev of events(); track ev.id) {
                          <option [ngValue]="ev.id">{{ ev.nom }}</option>
                        }
                      </select>
                    </div>
                  </div>

                  <div class="ce-filter-field">
                    <label for="bClb">Club *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(bookingForm, 'clubId')" [class.is-valid]="isFieldValid(bookingForm, 'clubId')">
                      <i class="fa-solid fa-users"></i>
                      <select id="bClb" formControlName="clubId">
                        <option [ngValue]="0" disabled>Choisir...</option>
                        @for (c of clubs(); track c.id) {
                          <option [ngValue]="c.id">{{ c.nom }}</option>
                        }
                      </select>
                    </div>
                  </div>
                </div>

                <div class="form-grid-2">
                  <div class="ce-filter-field">
                    <label for="bStart">Début *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(bookingForm, 'startDate')" [class.is-valid]="isFieldValid(bookingForm, 'startDate')">
                      <i class="fa-regular fa-clock"></i>
                      <input id="bStart" type="datetime-local" formControlName="startDate" />
                    </div>
                  </div>
                  <div class="ce-filter-field">
                    <label for="bEnd">Fin *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(bookingForm, 'endDate') || bookingForm.hasError('dateOrder')" [class.is-valid]="isFieldValid(bookingForm, 'endDate') && !bookingForm.hasError('dateOrder')">
                      <i class="fa-regular fa-clock"></i>
                      <input id="bEnd" type="datetime-local" formControlName="endDate" />
                    </div>
                  </div>
                </div>

                @if (bookingForm.hasError('dateOrder')) {
                  <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> La date de fin doit être postérieure à la date de début.</small>
                }

                <div class="modal-actions">
                  <button mat-stroked-button type="button" (click)="closeModal()" [disabled]="saving()">Annuler</button>
                  <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="saving()">
                    <i [class]="saving() ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
                    {{ saving() ? 'Réservation...' : 'Confirmer la réservation' }}
                  </button>
                </div>
              </form>
            }

            <!-- 5. REGISTRATIONS MODAL -->
            @if (modalKind === 'registrations') {
              <div class="adm-modal-head">
                <div class="adm-modal-title-group">
                  <span class="modal-badge-ic"><i class="fa-solid fa-clipboard-list"></i></span>
                  <div>
                    <h3>Inscrits — {{ selectedEvent()?.nom || 'Événement' }}</h3>
                    <p class="adm-modal-sub">{{ eventRegistrations().length }} participant(s) • Gérez la liste d'attente</p>
                  </div>
                </div>
                <button type="button" class="adm-modal-close" (click)="closeModal()" aria-label="Fermer"><i class="fa-solid fa-xmark"></i></button>
              </div>

              @if (eventRegistrations().length === 0) {
                <p class="muted" style="margin: 8px 0 18px">Aucun participant inscrit pour cet événement.</p>
              } @else {
                <div class="reg-modal-list">
                  @for (r of eventRegistrations(); track r.id) {
                    <div class="reg-modal-row">
                      <div>
                        <strong>{{ r.userId }}</strong>
                        @if (r.position) {
                          <div class="muted">Position liste d'attente : #{{ r.position }}</div>
                        }
                      </div>
                      <div class="btn-row">
                        <app-status-badge [status]="r.status || 'CONFIRMED'" />
                        @if (r.status === 'WAITLISTED' && r.id) {
                          <button mat-flat-button class="ce-btn-gradient btn-sm" (click)="promote(r.id)">Promouvoir</button>
                        }
                      </div>
                    </div>
                  }
                </div>
              }

              <div class="modal-actions">
                <button mat-flat-button class="ce-btn-gradient" type="button" (click)="closeModal()">Fermer</button>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .clb-role-chip {
        padding: 2px 9px; border-radius: 999px; font-size: 0.68rem; font-weight: 700;
        letter-spacing: 0.04em; text-transform: uppercase;
        background: rgba(168, 85, 247, 0.2); color: #e9d5ff; border: 1px solid rgba(168, 85, 247, 0.4);
      }
      .clb-site-link { text-decoration: none; }
      .online-dot { position: absolute; right: -1px; bottom: -1px; width: 8px; height: 8px; border-radius: 50%; background: #22c55e; border: 2px solid #0d1222; }
      .caret { font-size: 0.7rem; color: #94a3b8; }
      .menu-ic { margin-right: 8px; color: #c084fc; }
      .head-actions, .toolbar-right { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
      .toolbar-split { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; }
      .kpi-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
      .kpi-lbl { display: block; font-size: 0.78rem; color: #94a3b8; margin-bottom: 6px; }
      .kpi-val { font-size: 1.75rem; font-weight: 800; color: #ffffff; }
      .kpi-sub { font-size: 0.9rem; font-weight: 600; color: #94a3b8; }
      .kpi-ic { width: 34px; height: 34px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; color: #ffffff; font-size: 0.9rem; }
      .kpi-ic.purple { background: #7c3aed; }
      .kpi-ic.pink { background: #db2777; }
      .kpi-ic.orange { background: #ea580c; }
      .kpi-ic.amber { background: #d97706; }
      .kpi-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; font-size: 0.76rem; }
      .trend-up { color: #4ade80; font-weight: 600; }
      .trend-soft { color: #93c5fd; font-weight: 600; }
      .spark { width: 58px; height: 18px; }
      .panel-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 10px; flex-wrap: wrap; }
      .panel-head h3 { margin: 0; }
      .panel-sub, .muted { font-size: 0.8rem; color: #94a3b8; }
      .wave-svg { width: 100%; height: 186px; display: block; }
      .chart-legend { display: flex; justify-content: center; gap: 20px; font-size: 0.78rem; color: #cbd5e1; margin-top: 6px; }
      .dot-p, .dot-o { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 6px; }
      .dot-p { background: #c084fc; }
      .dot-o { background: #fb923c; }
      .spotlight-panel { display: flex; flex-direction: column; gap: 10px; }
      .spot-kicker { font-size: 0.74rem; font-weight: 700; color: #c084fc; text-transform: uppercase; letter-spacing: 0.06em; }
      .spot-meta { font-size: 0.84rem; color: #cbd5e1; display: flex; align-items: center; gap: 7px; }
      .spot-meta i { color: #fb923c; }
      .spot-stat { margin: 6px 0; padding: 10px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.05); }
      .spot-stat strong { font-size: 1.3rem; color: #ffffff; margin-right: 6px; }
      .spot-stat span { font-size: 0.8rem; color: #94a3b8; }
      .scanner-quick-btn { margin-top: auto; padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(168, 85, 247, 0.38); background: rgba(168, 85, 247, 0.14); color: #e9d5ff; font-family: inherit; font-size: 0.8rem; font-weight: 600; display: flex; align-items: center; gap: 8px; cursor: pointer; }
      .scanner-quick-btn:hover { background: rgba(168, 85, 247, 0.24); }
      .link-btn { background: transparent; border: none; color: #c084fc; font-weight: 600; font-size: 0.84rem; cursor: pointer; font-family: inherit; }
      .clip-txt { max-width: 280px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .tag-mini { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; background: rgba(168, 85, 247, 0.2); color: #e9d5ff; }
      .btn-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .btn-sm { height: 30px !important; padding: 0 11px !important; font-size: 0.78rem !important; border-radius: 8px !important; }
      .icon-act { width: 30px; height: 30px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.05); color: #c084fc; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; text-decoration: none; }
      .icon-act.danger { color: #f87171; }
      .mini-bar { height: 5px; width: 90px; border-radius: 999px; background: rgba(255, 255, 255, 0.1); overflow: hidden; margin-top: 4px; }
      .mini-fill { height: 100%; background: var(--ce-gradient); border-radius: 999px; }
      .scanner-grid { display: grid; grid-template-columns: 0.85fr 1.35fr; gap: 18px; align-items: start; }
      .scan-head { display: flex; align-items: center; gap: 12px; }
      .scan-head h3 { margin: 0; }
      .scan-result { margin-top: 14px; padding: 12px 14px; border-radius: 12px; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--ce-border); display: flex; justify-content: space-between; align-items: center; gap: 10px; }
      .adm-modal { max-height: 90vh; overflow-y: auto; }
      .adm-modal.modal-wide { max-width: 620px; }
      .adm-choice-grid.cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .adm-textarea-box {
        padding: 10px 12px; border-radius: 12px; background: rgba(12, 16, 29, 0.72);
        border: 1px solid var(--ce-border); transition: border-color 0.16s ease, box-shadow 0.16s ease;
      }
      .adm-textarea-box:focus-within { border-color: rgba(168, 85, 247, 0.7); box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.15); }
      .adm-textarea-box.is-invalid { border-color: #f87171 !important; box-shadow: 0 0 0 2px rgba(248, 113, 113, 0.18); }
      .adm-textarea-box.is-valid { border-color: rgba(74, 222, 128, 0.48); }
      .adm-textarea-box textarea { width: 100%; border: none; outline: none; background: transparent; color: #f8fafc; font-family: inherit; font-size: 0.88rem; resize: vertical; }
      .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 16px; }
      .reg-modal-list { display: flex; flex-direction: column; gap: 8px; max-height: 360px; overflow-y: auto; }
      .reg-modal-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.04); border: 1px solid var(--ce-border-soft); }
      @media (max-width: 980px) { .scanner-grid { grid-template-columns: 1fr; } }
      @media (max-width: 680px) { .form-grid-2 { grid-template-columns: 1fr; } .clb-site-link span { display: none; } }
    `,
  ],
})
export class ClubDashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly clubService = inject(ClubService);
  private readonly eventService = inject(EventService);
  private readonly venueService = inject(VenueService);
  private readonly registrationService = inject(RegistrationService);
  private readonly feedbackService = inject(FeedbackService);
  private readonly notifications = inject(NotificationService);

  readonly section = signal<ClubSection>('overview');
  readonly activeModal = signal<ClubModalKind>(null);
  readonly clubTab = signal<'list' | 'members'>('list');
  readonly saving = signal(false);
  readonly loading = signal(true);

  readonly search = signal('');
  readonly eventStatusFilter = signal('');
  readonly eventCategoryFilter = signal<number | null>(null);
  readonly clubCategoryFilter = signal('');
  readonly bookingStatusFilter = signal('');
  readonly ticketStatusFilter = signal('');

  readonly clubs = signal<Club[]>([]);
  readonly memberships = signal<Membership[]>([]);
  readonly selectedClubId = signal<number | null>(null);
  readonly editingClubId = signal<number | null>(null);

  readonly events = signal<EventModel[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly editingEventId = signal<number | null>(null);
  readonly selectedEvent = signal<EventModel | null>(null);
  readonly eventRegistrations = signal<Registration[]>([]);
  readonly allRegistrations = signal<Registration[]>([]);
  readonly feedbacks = signal<FeedbackResponse[]>([]);

  readonly buildings = signal<Building[]>([]);
  readonly venues = signal<Venue[]>([]);
  readonly bookings = signal<VenueBooking[]>([]);
  readonly selectedBuildingId = signal<number | null>(null);

  readonly tickets = signal<Ticket[]>([]);
  readonly ticketSearch = signal('');
  readonly scannedTicket = signal<Ticket | null>(null);

  readonly confirmDeleteEventId = signal<number | null>(null);
  readonly confirmDeleteMemberId = signal<number | null>(null);
  readonly confirmReleaseBookingId = signal<number | null>(null);

  readonly clubCategoryOptions = [
    { value: 'TECH', icon: 'fa-solid fa-microchip' },
    { value: 'SPORT', icon: 'fa-solid fa-futbol' },
    { value: 'CULTURE', icon: 'fa-solid fa-masks-theater' },
  ];

  readonly totalRegistrations = computed(() => this.allRegistrations().length);
  readonly confirmedRegistrations = computed(
    () => this.allRegistrations().filter((r) => r.status === 'CONFIRMED').length
  );
  readonly waitlistedCount = computed(
    () => this.allRegistrations().filter((r) => r.status === 'WAITLISTED').length
  );
  readonly activeEventsCount = computed(
    () => this.events().filter((e) => e.statut !== 'CANCELLED').length
  );
  readonly cancelledEventsCount = computed(
    () => this.events().filter((e) => e.statut === 'CANCELLED').length
  );
  readonly activeClubsCount = computed(
    () => this.clubs().filter((c) => c.status === 'ACTIVE').length
  );
  readonly pendingClubsCount = computed(
    () => this.clubs().filter((c) => c.status === 'PENDING').length
  );
  readonly confirmedBookingsCount = computed(
    () => this.bookings().filter((b) => b.status === 'CONFIRMED').length
  );
  readonly activeVenuesCount = computed(
    () => this.venues().filter((v) => (v.status ?? 'ACTIVE') === 'ACTIVE').length
  );
  readonly validTicketsCount = computed(
    () => this.tickets().filter((t) => t.status === 'VALID').length
  );
  readonly usedTicketsCount = computed(
    () => this.tickets().filter((t) => t.status === 'USED').length
  );
  readonly cancelledTicketsCount = computed(
    () => this.tickets().filter((t) => t.status === 'CANCELLED').length
  );
  readonly avgFeedbackScore = computed(() => {
    const list = this.feedbacks();
    if (list.length === 0) return '—';
    const avg = list.reduce((a, b) => a + b.note, 0) / list.length;
    return (Math.round(avg * 10) / 10).toFixed(1);
  });
  readonly avgFillRate = computed(() => {
    const withCap = this.events().filter((e) => (e.maxParticipants ?? 0) > 0);
    if (withCap.length === 0) return 0;
    const totalPct = withCap.reduce((acc, ev) => {
      const c = this.allRegistrations().filter(
        (r) => r.eventId === ev.id && r.status === 'CONFIRMED'
      ).length;
      return acc + Math.min(100, (c / (ev.maxParticipants ?? 1)) * 100);
    }, 0);
    return Math.round(totalPct / withCap.length);
  });

  readonly nextEvent = computed(
    () => this.events().find((e) => e.statut !== 'CANCELLED') ?? this.events()[0] ?? null
  );

  readonly filteredEvents = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.eventStatusFilter();
    const cat = this.eventCategoryFilter();
    return this.events().filter((e) => {
      const mText =
        !q ||
        e.nom.toLowerCase().includes(q) ||
        e.lieu.toLowerCase().includes(q) ||
        this.clubName(e.clubId).toLowerCase().includes(q);
      const mSt = !st || (st === 'CANCELLED' ? e.statut === 'CANCELLED' : e.statut !== 'CANCELLED');
      const mCat = cat === null || e.categoryId === cat;
      return mText && mSt && mCat;
    });
  });

  readonly filteredClubs = computed(() => {
    const q = this.search().trim().toLowerCase();
    const cat = this.clubCategoryFilter();
    return this.clubs().filter((c) => {
      const mText =
        !q ||
        c.nom.toLowerCase().includes(q) ||
        c.responsable.toLowerCase().includes(q);
      const mCat = !cat || c.category === cat;
      return mText && mCat;
    });
  });

  readonly filteredMemberships = computed(() => {
    const q = this.search().trim().toLowerCase();
    return !q
      ? this.memberships()
      : this.memberships().filter(
          (m) => m.userId.toLowerCase().includes(q) || m.role.toLowerCase().includes(q)
        );
  });

  readonly filteredBookings = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.bookingStatusFilter();
    return this.bookings().filter((b) => {
      const mText =
        !q ||
        this.venueName(b.venueId).toLowerCase().includes(q) ||
        this.eventName(b.eventId).toLowerCase().includes(q) ||
        this.clubName(b.clubId).toLowerCase().includes(q);
      const mSt = !st || b.status === st;
      return mText && mSt;
    });
  });

  readonly filteredTickets = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.ticketStatusFilter();
    return this.tickets().filter((t) => {
      const mText =
        !q ||
        (t.code ?? '').toLowerCase().includes(q) ||
        (t.qrPayload ?? '').toLowerCase().includes(q);
      const mSt = !st || t.status === st;
      return mText && mSt;
    });
  });

  readonly filteredVenuesForBooking = computed(() => {
    const bId = this.selectedBuildingId();
    return bId ? this.venues().filter((v) => v.buildingId === bId) : this.venues();
  });

  readonly chartData = computed(() => {
    const evs = this.events().slice(0, 6);
    if (evs.length === 0) {
      return { points: [] as ChartPoint[], regLine: '', regArea: '', capLine: '', capArea: '' };
    }
    const items = evs.map((ev) => {
      const regCount = this.eventRegCount(ev.id);
      const capCount = ev.maxParticipants ?? Math.max(20, regCount + 10);
      return { label: ev.nom.slice(0, 12), regCount, capCount };
    });
    const maxY = Math.max(10, ...items.map((i) => Math.max(i.regCount, i.capCount)));
    const n = items.length;
    const points: ChartPoint[] = items.map((it, i) => {
      const x = n === 1 ? 340 : 48 + (i * (632 - 48)) / (n - 1);
      const yReg = 154 - (it.regCount / maxY) * 116;
      const yCap = 154 - (it.capCount / maxY) * 116;
      return { x, yReg, yCap, ...it };
    });
    const buildCurve = (pts: { x: number; y: number }[]) => {
      if (pts.length === 1) return `M 80,${pts[0].y} Q 340,${Math.max(26, pts[0].y - 18)} 600,${pts[0].y}`;
      let d = `M ${pts[0].x},${pts[0].y}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const cx = (pts[i].x + pts[i + 1].x) / 2;
        d += ` C ${cx},${pts[i].y} ${cx},${pts[i + 1].y} ${pts[i + 1].x},${pts[i + 1].y}`;
      }
      return d;
    };
    const firstX = points.length === 1 ? 80 : points[0].x;
    const lastX = points.length === 1 ? 600 : points[points.length - 1].x;
    const regLine = buildCurve(points.map((p) => ({ x: p.x, y: p.yReg })));
    const capLine = buildCurve(points.map((p) => ({ x: p.x, y: p.yCap })));
    return {
      points,
      regLine,
      regArea: `${regLine} L ${lastX},158 L ${firstX},158 Z`,
      capLine,
      capArea: `${capLine} L ${lastX},158 L ${firstX},158 Z`,
    };
  });

  readonly clubForm = this.fb.nonNullable.group({
    nom: ['', [Validators.required, notBlankValidator, Validators.minLength(2), Validators.maxLength(80)]],
    responsable: ['', [Validators.required, notBlankValidator, Validators.minLength(2), Validators.maxLength(80)]],
    category: ['TECH', Validators.required],
    description: ['', [Validators.required, notBlankValidator, Validators.minLength(5), Validators.maxLength(400)]],
  });

  readonly memberForm = this.fb.nonNullable.group({
    clubId: [0, [Validators.required, Validators.min(1)]],
    userId: ['', [Validators.required, notBlankValidator, Validators.minLength(2)]],
    role: ['MEMBER', Validators.required],
  });

  readonly eventForm = this.fb.nonNullable.group({
    nom: ['', [Validators.required, notBlankValidator, Validators.minLength(2), Validators.maxLength(100)]],
    date: ['', Validators.required],
    lieu: ['', [Validators.required, notBlankValidator, Validators.minLength(2), Validators.maxLength(120)]],
    description: ['', [Validators.required, notBlankValidator, Validators.minLength(5), Validators.maxLength(500)]],
    maxParticipants: [50, [Validators.required, Validators.min(1), Validators.max(5000), Validators.pattern(/^\d+$/)]],
    clubId: [0, [Validators.required, Validators.min(1)]],
    categoryId: [0, [Validators.required, Validators.min(1)]],
    venueId: [null as number | null],
  });

  readonly bookingForm = this.fb.nonNullable.group(
    {
      buildingId: [0, [Validators.required, Validators.min(1)]],
      venueId: [0, [Validators.required, Validators.min(1)]],
      eventId: [0, [Validators.required, Validators.min(1)]],
      clubId: [0, [Validators.required, Validators.min(1)]],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
    },
    { validators: dateRangeValidator }
  );

  ngOnInit(): void {
    this.loadData();
  }

  initials(): string {
    const n = this.auth.displayName().trim();
    return n ? n.slice(0, 2).toUpperCase() : 'CM';
  }

  switchSection(next: ClubSection): void {
    this.section.set(next);
    this.search.set('');
    this.closeModal();
    this.confirmDeleteEventId.set(null);
    this.confirmDeleteMemberId.set(null);
    this.confirmReleaseBookingId.set(null);
  }

  sectionLabel(): string {
    const map: Record<ClubSection, string> = {
      overview: 'Espace Club • Tableau de bord',
      events: 'Gestion des Événements',
      clubs: 'Clubs & Membres',
      bookings: 'Salles & Réservations',
      scanner: 'Billetterie & Scan QR',
    };
    return map[this.section()];
  }

  sectionSubtitle(): string {
    const map: Record<ClubSection, string> = {
      overview: 'Pilotez vos événements, réservations de salles et inscriptions en direct',
      events: 'Créez, modifiez, publiez vos événements et gérez la liste d’attente',
      clubs: 'Administrez vos associations et l’équipe de membres',
      bookings: 'Réservez des amphithéâtres ou salles de réunion pour vos activités',
      scanner: 'Validez les billets QR des participants à l’entrée',
    };
    return map[this.section()];
  }

  searchPlaceholder(): string {
    const map: Record<ClubSection, string> = {
      overview: 'Rechercher un événement, club...',
      events: 'Filtrer mes événements...',
      clubs: 'Rechercher un club ou membre...',
      bookings: 'Rechercher une salle ou réservation...',
      scanner: 'Rechercher un billet TKT-...',
    };
    return map[this.section()];
  }

  exportScopeLabel(): string {
    const sec = this.section();
    if (sec === 'clubs') return this.clubTab() === 'members' ? 'Membres' : 'Clubs';
    if (sec === 'bookings') return 'Réservations';
    if (sec === 'scanner') return 'Billets';
    return 'Événements';
  }

  isFieldInvalid(form: AbstractControl, field: string): boolean {
    const c = form.get(field);
    return !!c && c.invalid && (c.dirty || c.touched);
  }

  isFieldValid(form: AbstractControl, field: string): boolean {
    const c = form.get(field);
    return !!c && c.valid && (c.dirty || c.touched);
  }

  clubDuplicateError(): boolean {
    const nom = String(this.clubForm.get('nom')?.value ?? '').trim().toLowerCase();
    if (!nom) return false;
    const editId = this.editingClubId();
    return this.clubs().some((c) => c.id !== editId && c.nom.trim().toLowerCase() === nom);
  }

  clubNameError(): string | null {
    const c = this.clubForm.get('nom');
    if (this.isFieldInvalid(this.clubForm, 'nom')) {
      if (c?.hasError('required') || c?.hasError('blank')) return 'Le nom du club est obligatoire.';
      if (c?.hasError('minlength')) return 'Minimum 2 caractères requis.';
      if (c?.hasError('maxlength')) return 'Maximum 80 caractères autorisés.';
    }
    if ((c?.dirty || c?.touched) && this.clubDuplicateError()) return 'Un club porte déjà ce nom.';
    return null;
  }

  eventNameError(): string | null {
    const c = this.eventForm.get('nom');
    if (!this.isFieldInvalid(this.eventForm, 'nom')) return null;
    if (c?.hasError('required') || c?.hasError('blank')) return "Le nom de l'événement est obligatoire.";
    if (c?.hasError('minlength')) return 'Minimum 2 caractères requis.';
    if (c?.hasError('maxlength')) return 'Maximum 100 caractères autorisés.';
    return null;
  }

  eventCapacityError(): string | null {
    const c = this.eventForm.get('maxParticipants');
    if (!this.isFieldInvalid(this.eventForm, 'maxParticipants')) return null;
    if (c?.hasError('required')) return 'La capacité est obligatoire.';
    if (c?.hasError('pattern')) return 'Saisissez un nombre entier positif.';
    if (c?.hasError('min')) return 'Minimum 1 place.';
    if (c?.hasError('max')) return 'Maximum 5000 places.';
    return null;
  }

  openCreateEvent(): void {
    this.editingEventId.set(null);
    this.eventForm.reset({
      nom: '',
      date: '',
      lieu: '',
      description: '',
      maxParticipants: 50,
      clubId: this.clubs()[0]?.id ?? 0,
      categoryId: this.categories()[0]?.id ?? 0,
      venueId: null,
    });
    this.activeModal.set('event');
  }

  editEvent(ev: EventModel): void {
    if (!ev.id) return;
    this.editingEventId.set(ev.id);
    this.eventForm.reset({
      nom: ev.nom,
      date: ev.date,
      lieu: ev.lieu,
      description: ev.description,
      maxParticipants: ev.maxParticipants ?? 50,
      clubId: ev.clubId ?? 0,
      categoryId: ev.categoryId ?? 0,
      venueId: ev.venueId ?? null,
    });
    this.activeModal.set('event');
  }

  openCreateClub(): void {
    this.editingClubId.set(null);
    this.clubForm.reset({
      nom: '',
      responsable: this.auth.displayName(),
      category: 'TECH',
      description: '',
    });
    this.activeModal.set('club');
  }

  editClub(c: Club): void {
    if (!c.id) return;
    this.editingClubId.set(c.id);
    this.clubForm.reset({
      nom: c.nom,
      responsable: c.responsable,
      category: c.category,
      description: c.description,
    });
    this.activeModal.set('club');
  }

  openCreateMember(): void {
    this.memberForm.reset({
      clubId: this.selectedClubId() ?? this.clubs()[0]?.id ?? 0,
      userId: '',
      role: 'MEMBER',
    });
    this.activeModal.set('member');
  }

  openCreateBooking(): void {
    const defaultBld = this.buildings()[0]?.id ?? 0;
    this.selectedBuildingId.set(defaultBld || null);
    this.bookingForm.reset({
      buildingId: defaultBld,
      venueId: 0,
      eventId: this.events()[0]?.id ?? 0,
      clubId: this.clubs()[0]?.id ?? 0,
      startDate: '',
      endDate: '',
    });
    this.activeModal.set('booking');
  }

  openRegistrationsModal(ev: EventModel): void {
    if (!ev.id) return;
    this.selectedEvent.set(ev);
    this.eventRegistrations.set([]);
    this.activeModal.set('registrations');
    this.registrationService.getRegistrationsByEvent(ev.id).subscribe((list) => {
      this.eventRegistrations.set(list);
    });
  }

  closeModal(): void {
    this.activeModal.set(null);
    this.editingEventId.set(null);
    this.editingClubId.set(null);
  }

  viewClubMembersTab(clubId: number): void {
    this.selectClubMembers(clubId);
    this.clubTab.set('members');
  }

  clubName(clubId?: number | null): string {
    if (!clubId) return '—';
    return this.clubs().find((c) => c.id === clubId)?.nom ?? `Club #${clubId}`;
  }

  categoryLabel(categoryId?: number | null): string {
    if (!categoryId) return 'Général';
    return this.categories().find((c) => c.id === categoryId)?.label ?? `Cat. #${categoryId}`;
  }

  venueName(venueId: number): string {
    return this.venues().find((v) => v.id === venueId)?.name ?? `Salle #${venueId}`;
  }

  eventName(eventId: number): string {
    return this.events().find((e) => e.id === eventId)?.nom ?? `Événement #${eventId}`;
  }

  eventRegCount(eventId?: number): number {
    if (!eventId) return 0;
    return this.allRegistrations().filter((r) => r.eventId === eventId && r.status !== 'CANCELLED').length;
  }

  eventFillPct(ev: EventModel): number {
    const max = ev.maxParticipants;
    if (!max || max <= 0) return 20;
    return Math.min(100, Math.round((this.eventRegCount(ev.id) / max) * 100));
  }

  loadData(): void {
    this.loading.set(true);
    forkJoin({
      clubs: this.clubService.getAllClubs().pipe(catchError(() => of([]))),
      events: this.eventService.getAllEvents().pipe(catchError(() => of([]))),
      categories: this.eventService.getAllCategories().pipe(catchError(() => of([]))),
      buildings: this.venueService.getAllBuildings().pipe(catchError(() => of([]))),
      venues: this.venueService.getAllVenues().pipe(catchError(() => of([]))),
      bookings: this.venueService.getAllBookings().pipe(catchError(() => of([]))),
      tickets: this.registrationService.getAllTickets().pipe(catchError(() => of([]))),
      registrations: this.registrationService.getAllRegistrations().pipe(catchError(() => of([]))),
      feedbacks: this.feedbackService.getAllFeedbacks().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ clubs, events, categories, buildings, venues, bookings, tickets, registrations, feedbacks }) => {
        this.clubs.set(clubs);
        this.events.set(events);
        this.categories.set(categories);
        this.buildings.set(buildings);
        this.venues.set(venues);
        this.bookings.set(bookings);
        this.tickets.set(tickets);
        this.allRegistrations.set(registrations);
        this.feedbacks.set(feedbacks);
        if (clubs.length > 0 && clubs[0].id) {
          const targetClubId = this.selectedClubId() ?? clubs[0].id;
          this.selectClubMembers(targetClubId);
        }
        if (buildings.length > 0 && buildings[0].id && !this.selectedBuildingId()) {
          this.selectedBuildingId.set(buildings[0].id);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  saveClub(): void {
    this.clubForm.markAllAsTouched();
    if (this.clubForm.invalid) {
      this.notifications.warning('Veuillez corriger les champs du formulaire club.');
      return;
    }
    if (this.clubDuplicateError()) {
      this.notifications.warning('Un club portant ce nom existe déjà.');
      return;
    }
    const raw = this.clubForm.getRawValue();
    const uid = this.auth.currentUser()?.id ?? 'manager';
    const editId = this.editingClubId();
    const payload = {
      ...raw,
      nom: raw.nom.trim(),
      responsable: raw.responsable.trim(),
      description: raw.description.trim(),
      ownerUserId: uid,
    };

    this.saving.set(true);
    if (editId) {
      this.clubService.updateClub(editId, payload).subscribe({
        next: () => {
          this.saving.set(false);
          this.notifications.success('Club mis à jour avec succès.');
          this.closeModal();
          this.loadData();
        },
        error: () => this.saving.set(false),
      });
    } else {
      this.clubService.createClub({ ...payload, status: 'PENDING' }).subscribe({
        next: (created) => {
          if (created.id) {
            this.clubService
              .createValidation({ clubId: created.id, submittedBy: uid, decision: 'PENDING' })
              .pipe(catchError(() => of(null)))
              .subscribe();
          }
          this.saving.set(false);
          this.notifications.success('Club créé et demande de validation soumise.');
          this.closeModal();
          this.loadData();
        },
        error: () => this.saving.set(false),
      });
    }
  }

  selectClubMembers(clubId: number): void {
    this.selectedClubId.set(clubId);
    this.clubService.getMembershipsByClub(clubId).subscribe((list) => this.memberships.set(list));
  }

  addMember(): void {
    this.memberForm.markAllAsTouched();
    if (this.memberForm.invalid) {
      this.notifications.warning('Veuillez renseigner le club et l’identifiant utilisateur.');
      return;
    }
    const val = this.memberForm.getRawValue();
    this.saving.set(true);
    this.clubService.createMembership({ ...val, userId: val.userId.trim() }).subscribe({
      next: () => {
        this.saving.set(false);
        this.notifications.success('Membre ajouté au club.');
        this.closeModal();
        this.selectClubMembers(val.clubId);
      },
      error: () => this.saving.set(false),
    });
  }

  deleteMember(id: number): void {
    this.confirmDeleteMemberId.set(null);
    this.clubService.deleteMembership(id).subscribe(() => {
      this.notifications.success('Membre retiré du club.');
      if (this.selectedClubId()) {
        this.selectClubMembers(this.selectedClubId()!);
      }
    });
  }

  saveEvent(): void {
    this.eventForm.markAllAsTouched();
    if (this.eventForm.invalid) {
      this.notifications.warning('Veuillez corriger les champs de l’événement.');
      return;
    }
    const raw = this.eventForm.getRawValue();
    const payload = {
      ...raw,
      nom: raw.nom.trim(),
      lieu: raw.lieu.trim(),
      description: raw.description.trim(),
    };
    const editId = this.editingEventId();
    this.saving.set(true);
    if (editId) {
      this.eventService.updateEvent(editId, payload).subscribe({
        next: () => {
          this.saving.set(false);
          this.notifications.success('Événement modifié avec succès.');
          this.closeModal();
          this.loadData();
        },
        error: () => this.saving.set(false),
      });
    } else {
      this.eventService.createEvent({ ...payload, statut: 'OUVERT' }).subscribe({
        next: () => {
          this.saving.set(false);
          this.notifications.success('Événement créé avec succès.');
          this.closeModal();
          this.loadData();
        },
        error: () => this.saving.set(false),
      });
    }
  }

  publishEvent(id: number): void {
    this.eventService.publishEvent(id).subscribe(() => {
      this.notifications.success('Événement publié.');
      this.loadData();
    });
  }

  cancelEvent(id: number): void {
    this.eventService.cancelEvent(id).subscribe(() => {
      this.notifications.warning('Événement annulé.');
      this.loadData();
    });
  }

  deleteEvent(id: number): void {
    this.confirmDeleteEventId.set(null);
    this.eventService.deleteEvent(id).subscribe({
      next: () => {
        this.notifications.success('Événement supprimé.');
        this.loadData();
      },
      error: () => this.notifications.warning('Impossible de supprimer cet événement.'),
    });
  }

  promote(regId: number): void {
    const sel = this.selectedEvent();
    this.registrationService.promoteRegistration(regId).subscribe(() => {
      this.notifications.success('Participant promu et billet QR généré.');
      if (sel?.id) {
        this.openRegistrationsModal(sel);
      }
      this.loadData();
    });
  }

  onBuildingSelectChange(): void {
    const bId = Number(this.bookingForm.get('buildingId')?.value ?? 0);
    this.selectedBuildingId.set(bId || null);
    this.bookingForm.patchValue({ venueId: 0 });
  }

  createBooking(): void {
    this.bookingForm.markAllAsTouched();
    if (this.bookingForm.invalid) {
      this.notifications.warning('Vérifiez la salle et les dates de réservation.');
      return;
    }
    const raw = this.bookingForm.getRawValue();
    const uid = this.auth.currentUser()?.id ?? 'manager';
    this.saving.set(true);
    this.venueService
      .createBooking({
        venueId: raw.venueId,
        eventId: raw.eventId,
        clubId: raw.clubId,
        requestedBy: uid,
        startDate: raw.startDate.length === 16 ? `${raw.startDate}:00` : raw.startDate,
        endDate: raw.endDate.length === 16 ? `${raw.endDate}:00` : raw.endDate,
        status: 'CONFIRMED',
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.notifications.success('Salle réservée avec succès.');
          this.closeModal();
          this.loadData();
        },
        error: () => this.saving.set(false),
      });
  }

  releaseBooking(id: number): void {
    this.confirmReleaseBookingId.set(null);
    this.venueService.releaseBooking(id).subscribe(() => {
      this.notifications.success('Réservation libérée.');
      this.loadData();
    });
  }

  validateAndCheckInByCode(): void {
    const query = this.ticketSearch().trim();
    if (!query) {
      this.notifications.warning('Saisissez un code billet ou payload QR.');
      return;
    }
    const found = this.tickets().find(
      (t) =>
        t.code?.toLowerCase() === query.toLowerCase() ||
        t.qrPayload?.toLowerCase() === query.toLowerCase() ||
        String(t.id) === query
    );
    if (!found || !found.id) {
      this.scannedTicket.set(null);
      this.notifications.error(`Aucun billet trouvé pour "${query}".`);
      return;
    }
    this.scannedTicket.set(found);
    if (found.status !== 'VALID') {
      this.notifications.warning(`Billet déjà ${found.status} : check-in impossible.`);
      return;
    }
    this.checkInById(found.id);
  }

  checkInById(id: number): void {
    const managerId = this.auth.currentUser()?.id ?? 'manager-1';
    this.registrationService.checkInTicket(id, managerId).subscribe((updated) => {
      this.scannedTicket.set(updated);
      this.notifications.success(`Billet ${updated.code} validé (check-in effectué) !`);
      this.loadData();
    });
  }

  exportCsv(): void {
    const sec = this.section();
    let filename = 'espace-club-export.csv';
    let rows: string[][] = [];

    if (sec === 'clubs') {
      if (this.clubTab() === 'members') {
        filename = 'espace-club-membres.csv';
        rows = [
          ['Utilisateur', 'Club', 'Role'],
          ...this.filteredMemberships().map((m) => [m.userId, this.clubName(m.clubId), m.role]),
        ];
      } else {
        filename = 'espace-club-annuaire.csv';
        rows = [
          ['ID', 'Nom', 'Categorie', 'Responsable', 'Statut'],
          ...this.filteredClubs().map((c) => [
            String(c.id ?? ''),
            c.nom,
            c.category,
            c.responsable,
            c.status ?? 'ACTIVE',
          ]),
        ];
      }
    } else if (sec === 'bookings') {
      filename = 'espace-club-reservations.csv';
      rows = [
        ['ID', 'Salle', 'Evenement', 'Club', 'Debut', 'Fin', 'Statut'],
        ...this.filteredBookings().map((b) => [
          String(b.id ?? ''),
          this.venueName(b.venueId),
          this.eventName(b.eventId),
          this.clubName(b.clubId),
          b.startDate,
          b.endDate,
          b.status ?? 'CONFIRMED',
        ]),
      ];
    } else if (sec === 'scanner') {
      filename = 'espace-club-billets.csv';
      rows = [
        ['ID', 'Code', 'QR Payload', 'Statut'],
        ...this.filteredTickets().map((t) => [
          String(t.id ?? ''),
          t.code ?? '',
          t.qrPayload ?? '',
          t.status ?? 'VALID',
        ]),
      ];
    } else {
      filename = sec === 'overview' ? 'espace-club-overview.csv' : 'espace-club-evenements.csv';
      rows = [
        ['ID', 'Nom', 'Categorie', 'Date', 'Lieu', 'Club', 'Inscrits', 'Capacite', 'Statut'],
        ...this.filteredEvents().map((e) => [
          String(e.id ?? ''),
          e.nom,
          this.categoryLabel(e.categoryId),
          e.date,
          e.lieu,
          this.clubName(e.clubId),
          String(this.eventRegCount(e.id)),
          String(e.maxParticipants ?? ''),
          e.statut ?? 'OUVERT',
        ]),
      ];
    }

    const csv = rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    this.notifications.success(`Export "${filename}" téléchargé (${rows.length - 1} ligne(s)).`);
  }
}
