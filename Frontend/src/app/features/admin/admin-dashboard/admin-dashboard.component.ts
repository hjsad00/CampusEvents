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
import { catchError, switchMap } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { Club, ValidationRequest } from '../../../core/models/club.model';
import { Category, EventModel } from '../../../core/models/event.model';
import { Registration } from '../../../core/models/registration.model';
import { Building, Venue, VenueBooking } from '../../../core/models/venue.model';
import { ClubService } from '../../../core/services/club.service';
import { EventService } from '../../../core/services/event.service';
import { NotificationService } from '../../../core/services/notification.service';
import { RegistrationService } from '../../../core/services/registration.service';
import { VenueService } from '../../../core/services/venue.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { MlDashboardComponent } from '../../ml/ml-dashboard/ml-dashboard.component';

type AdminSection = 'overview' | 'events' | 'clubs' | 'venues' | 'categories' | 'ml';
type AdminModalKind = 'venue' | 'building' | 'category' | null;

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

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatMenuModule,
    MatDividerModule,
    PageLoaderComponent,
    StatusBadgeComponent,
    MlDashboardComponent,
  ],
  template: `
    <div class="adm-shell">
      <!-- DEDICATED ADMIN TOPBAR (NO AJOUTER SALLE) -->
      <header class="adm-topbar">
        <div class="adm-top-left">
          <a routerLink="/admin" (click)="switchSection('overview')" class="adm-brand" title="Contrôle Admin">
            <img src="images/campus-logo.png" alt="Logo CampusEvents" />
            <span class="ce-gradient-text">CAMPUS EVENTS</span>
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
          <button
            type="button"
            class="adm-icon-btn"
            title="Demandes en attente"
            (click)="switchSection('clubs'); clubTab.set('validations')"
          >
            <i class="fa-regular fa-bell"></i>
            @if (pendingValidationsCount() > 0) {
              <span class="notif-dot">{{ pendingValidationsCount() }}</span>
            }
          </button>

          <button type="button" class="adm-profile-btn" [matMenuTriggerFor]="admMenu">
            <span class="adm-avatar">
              {{ initials() }}
              <span class="online-dot"></span>
            </span>
            <span class="adm-name">{{ auth.displayName() }}</span>
            <i class="fa-solid fa-chevron-down caret"></i>
          </button>

          <mat-menu #admMenu="matMenu" xPosition="before">
            <a mat-menu-item routerLink="/profile">
              <i class="fa-solid fa-id-badge menu-ic"></i>
              <span>Mon profil</span>
            </a>
            <button mat-menu-item (click)="loadAll()">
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
        <!-- LEFT GLASS SIDEBAR -->
        <aside class="adm-sidebar">
          <nav class="adm-nav" aria-label="Navigation Administrateur">
            <button type="button" class="adm-nav-item" [class.active]="section() === 'overview'" (click)="switchSection('overview')">
              <i class="fa-solid fa-table-cells-large"></i>
              <span>Overview</span>
            </button>
            <button type="button" class="adm-nav-item" [class.active]="section() === 'events'" (click)="switchSection('events')">
              <i class="fa-regular fa-calendar"></i>
              <span>Événements</span>
              <span class="nav-cnt">{{ events().length }}</span>
            </button>
            <button type="button" class="adm-nav-item" [class.active]="section() === 'clubs'" (click)="switchSection('clubs')">
              <i class="fa-solid fa-users"></i>
              <span>Clubs</span>
              @if (pendingValidationsCount() > 0) {
                <span class="nav-badge-warn">{{ pendingValidationsCount() }}</span>
              }
            </button>
            <button type="button" class="adm-nav-item" [class.active]="section() === 'venues'" (click)="switchSection('venues')">
              <i class="fa-solid fa-building"></i>
              <span>Salles</span>
              <span class="nav-cnt">{{ venues().length }}</span>
            </button>
            <button type="button" class="adm-nav-item" [class.active]="section() === 'categories'" (click)="switchSection('categories')">
              <i class="fa-solid fa-tags"></i>
              <span>Catégories</span>
              <span class="nav-cnt">{{ categories().length }}</span>
            </button>
            <button type="button" class="adm-nav-item" [class.active]="section() === 'ml'" (click)="switchSection('ml')">
              <i class="fa-solid fa-brain"></i>
              <span>IA / Analytics</span>
            </button>
          </nav>

          <div class="adm-side-bottom">
            <div class="quota-card">
              <div class="quota-head">
                <span>Salles actives</span>
                <strong>{{ activeVenuesPct() }}%</strong>
              </div>
              <div class="quota-track">
                <div class="quota-fill" [style.width.%]="activeVenuesPct()"></div>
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
              <button type="button" class="adm-glass-btn" (click)="loadAll()" [disabled]="loading()">
                <i class="fa-solid fa-rotate"></i>
                Actualiser
              </button>
            </div>
          </div>

          @if (loading() && section() !== 'ml') {
            <app-page-loader label="Chargement du centre de contrôle..." />
          } @else {
            <!-- ================= 1. OVERVIEW ================= -->
            @if (section() === 'overview') {
              <div class="adm-kpi-row">
                <button type="button" class="adm-kpi" (click)="switchSection('events')">
                  <div class="kpi-top">
                    <div>
                      <span class="kpi-lbl">Total Événements</span>
                      <strong class="kpi-val">{{ events().length }}</strong>
                    </div>
                    <span class="kpi-ic purple"><i class="fa-regular fa-calendar"></i></span>
                  </div>
                  <div class="kpi-foot">
                    <span class="trend-up">{{ publishedEventsCount() }} ouverts / publiés</span>
                    <svg class="spark" viewBox="0 0 60 20" aria-hidden="true">
                      <path d="M2,16 Q16,14 28,9 T58,3" fill="none" stroke="#c084fc" stroke-width="2" />
                    </svg>
                  </div>
                </button>

                <button type="button" class="adm-kpi" (click)="switchSection('clubs')">
                  <div class="kpi-top">
                    <div>
                      <span class="kpi-lbl">Clubs Actifs</span>
                      <strong class="kpi-val">{{ activeClubsCount() }}</strong>
                    </div>
                    <span class="kpi-ic pink"><i class="fa-solid fa-users"></i></span>
                  </div>
                  <div class="kpi-foot">
                    <span class="trend-up">{{ clubs().length }} au total</span>
                  </div>
                </button>

                <button type="button" class="adm-kpi" (click)="switchSection('venues')">
                  <div class="kpi-top">
                    <div>
                      <span class="kpi-lbl">Salles &amp; Réservations</span>
                      <strong class="kpi-val">{{ venues().length }}</strong>
                    </div>
                    <span class="kpi-ic orange"><i class="fa-solid fa-building"></i></span>
                  </div>
                  <div class="kpi-foot">
                    <span class="trend-soft">{{ bookings().length }} réservation(s)</span>
                  </div>
                </button>

                <button type="button" class="adm-kpi" (click)="switchSection('clubs'); clubTab.set('validations')">
                  <div class="kpi-top">
                    <div>
                      <span class="kpi-lbl">En attente d'approbation</span>
                      <strong class="kpi-val">{{ pendingValidationsCount() }}</strong>
                    </div>
                    <span class="kpi-ic amber"><i class="fa-solid fa-circle-exclamation"></i></span>
                  </div>
                  <div class="kpi-foot">
                    <span [class]="pendingValidationsCount() > 0 ? 'trend-warn' : 'trend-up'">
                      {{ pendingValidationsCount() > 0 ? 'Action requise' : 'Tout est validé' }}
                    </span>
                  </div>
                </button>
              </div>

              <div class="adm-mid-grid">
                <section class="adm-panel">
                  <div class="panel-head">
                    <h3>Fréquentation &amp; Capacité des Événements</h3>
                    <span class="panel-sub">{{ confirmedRegistrations() }} inscription(s) confirmée(s)</span>
                  </div>

                  @if (chartData().points.length === 0) {
                    <p class="muted">Ajoutez des événements pour afficher la courbe d'activité.</p>
                  } @else {
                    <svg class="wave-svg" viewBox="0 0 680 188" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="admPurpleFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="#a855f7" stop-opacity="0.45" />
                          <stop offset="100%" stop-color="#a855f7" stop-opacity="0.02" />
                        </linearGradient>
                        <linearGradient id="admOrangeFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="#f97316" stop-opacity="0.42" />
                          <stop offset="100%" stop-color="#f97316" stop-opacity="0.02" />
                        </linearGradient>
                      </defs>

                      <line x1="28" y1="30" x2="652" y2="30" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4 4" />
                      <line x1="28" y1="74" x2="652" y2="74" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4 4" />
                      <line x1="28" y1="118" x2="652" y2="118" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4 4" />
                      <line x1="28" y1="158" x2="652" y2="158" stroke="rgba(255,255,255,0.12)" />

                      <path [attr.d]="chartData().capArea" fill="url(#admOrangeFill)" />
                      <path [attr.d]="chartData().capLine" fill="none" stroke="#fb923c" stroke-width="2.5" />

                      <path [attr.d]="chartData().regArea" fill="url(#admPurpleFill)" />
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
                  <div class="spot-kicker"><i class="fa-solid fa-bolt"></i> Prochain Grand Événement</div>
                  @if (nextEvent(); as ne) {
                    <h3>{{ ne.nom }}</h3>
                    <div class="spot-meta"><i class="fa-regular fa-calendar"></i> {{ ne.date }}</div>
                    <div class="spot-meta"><i class="fa-solid fa-location-dot"></i> {{ ne.lieu }}</div>
                    <div class="spot-stat">
                      <strong>{{ confirmedEventCount(ne.id) }}</strong>
                      <span>/ {{ ne.maxParticipants ?? '∞' }} inscrits</span>
                    </div>
                    <a mat-flat-button class="ce-btn-gradient full-width" [routerLink]="['/events', ne.id]">
                      Ouvrir la fiche
                    </a>
                  } @else {
                    <p class="muted">Aucun événement planifié pour le moment.</p>
                  }

                  @if (pendingValidationsCount() > 0) {
                    <button type="button" class="pending-alert" (click)="switchSection('clubs'); clubTab.set('validations')">
                      <i class="fa-solid fa-shield-halved"></i>
                      <span>{{ pendingValidationsCount() }} club(s) à approuver →</span>
                    </button>
                  }
                </aside>
              </div>

              <section class="adm-panel">
                <div class="panel-head">
                  <h3>Prochains Événements du Campus</h3>
                  <button type="button" class="link-btn" (click)="switchSection('events')">Tout gérer →</button>
                </div>
                <div class="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Événement</th>
                        <th>Organisateur</th>
                        <th>Date</th>
                        <th>Salle / Lieu</th>
                        <th>Participants</th>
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
                          <td>{{ confirmedEventCount(ev.id) }} / {{ ev.maxParticipants ?? '∞' }}</td>
                          <td><app-status-badge [status]="ev.statut || 'OUVERT'" /></td>
                          <td class="btn-row">
                            <a class="icon-act" [routerLink]="['/events', ev.id]" title="Voir"><i class="fa-regular fa-eye"></i></a>
                            @if (ev.statut !== 'CANCELLED' && ev.id) {
                              <button type="button" class="icon-act danger" (click)="cancelEvent(ev.id)" title="Annuler"><i class="fa-solid fa-ban"></i></button>
                            }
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
                <div class="adm-mini-stat"><span>Total</span><strong>{{ events().length }}</strong></div>
                <div class="adm-mini-stat"><span>Ouverts / Publiés</span><strong>{{ publishedEventsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Annulés</span><strong>{{ cancelledEventsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Inscrits confirmés</span><strong>{{ confirmedRegistrations() }}</strong></div>
              </div>

              <div class="toolbar-split">
                <div class="ce-chips-row" style="margin: 0">
                  <button type="button" class="ce-chip" [class.active]="eventStatusFilter() === ''" (click)="eventStatusFilter.set('')">Tous ({{ events().length }})</button>
                  <button type="button" class="ce-chip" [class.active]="eventStatusFilter() === 'OPEN'" (click)="eventStatusFilter.set('OPEN')">Ouverts / Publiés</button>
                  <button type="button" class="ce-chip" [class.active]="eventStatusFilter() === 'CANCELLED'" (click)="eventStatusFilter.set('CANCELLED')">Annulés</button>
                </div>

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
                              <div><strong>{{ confirmedEventCount(ev.id) }}</strong> / {{ ev.maxParticipants ?? '∞' }}</div>
                              <div class="mini-bar"><div class="mini-fill" [style.width.%]="eventFillPct(ev)"></div></div>
                            </td>
                            <td><app-status-badge [status]="ev.statut || 'OUVERT'" /></td>
                            <td class="btn-row">
                              <a class="icon-act" [routerLink]="['/events', ev.id]" title="Voir la fiche"><i class="fa-regular fa-eye"></i></a>
                              @if (ev.statut !== 'PUBLISHED' && ev.statut !== 'OPEN' && ev.id) {
                                <button mat-flat-button class="ce-btn-gradient btn-sm" (click)="publishEvent(ev.id)">Publier</button>
                              }
                              @if (ev.statut !== 'CANCELLED' && ev.id) {
                                <button mat-stroked-button color="warn" class="btn-sm" (click)="cancelEvent(ev.id)">Annuler</button>
                              }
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

            <!-- ================= 3. CLUBS ================= -->
            @if (section() === 'clubs') {
              <div class="adm-mini-stats">
                <div class="adm-mini-stat"><span>Clubs Actifs</span><strong>{{ activeClubsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>En attente</span><strong>{{ pendingClubsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Suspendus</span><strong>{{ suspendedClubsCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Validations en file</span><strong>{{ pendingValidationsCount() }}</strong></div>
              </div>

              <div class="toolbar-split">
                <div class="ce-chips-row" style="margin: 0">
                  <button type="button" class="ce-chip" [class.active]="clubTab() === 'validations'" (click)="clubTab.set('validations')">Demandes ({{ validations().length }})</button>
                  <button type="button" class="ce-chip" [class.active]="clubTab() === 'all'" (click)="clubTab.set('all')">Annuaire ({{ clubs().length }})</button>
                </div>

                @if (clubTab() === 'all') {
                  <div class="ce-sort-pill">
                    <i class="fa-solid fa-filter"></i>
                    <span class="ce-sort-label">Statut :</span>
                    <select [ngModel]="clubStatusFilter()" (ngModelChange)="clubStatusFilter.set($event)">
                      <option value="">Tous</option>
                      <option value="ACTIVE">Actifs</option>
                      <option value="PENDING">En attente</option>
                      <option value="SUSPENDED">Suspendus</option>
                    </select>
                  </div>
                }
              </div>

              @if (clubTab() === 'validations') {
                <div class="val-cards-grid">
                  @if (orderedValidations().length === 0) {
                    <div class="adm-panel"><p class="muted">Aucune demande de validation trouvée.</p></div>
                  } @else {
                    @for (vr of orderedValidations(); track vr.id) {
                      <article class="adm-panel val-card">
                        <div class="val-card-top">
                          <span class="tag-mini">{{ clubCategory(vr.clubId) }}</span>
                          <app-status-badge [status]="vr.decision || 'PENDING'" />
                        </div>
                        <h4>{{ clubName(vr.clubId) }}</h4>
                        <p class="muted">Soumis par <strong>{{ vr.submittedBy }}</strong></p>
                        <p class="val-desc">{{ clubDescription(vr.clubId) || vr.comment || 'En attente de validation.' }}</p>
                        @if (vr.decision === 'PENDING' && vr.id) {
                          <div class="btn-row" style="margin-top: auto; padding-top: 8px">
                            <button mat-flat-button class="ce-btn-gradient btn-sm" (click)="approveValidation(vr)">
                              <i class="fa-solid fa-check"></i> Approuver
                            </button>
                            <button mat-stroked-button class="btn-sm" (click)="rejectValidation(vr)">
                              <i class="fa-solid fa-xmark"></i> Rejeter
                            </button>
                          </div>
                        }
                      </article>
                    }
                  }
                </div>
              } @else {
                <section class="adm-panel">
                  @if (filteredClubs().length === 0) {
                    <p class="muted">Aucun club correspondant.</p>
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
                                <a class="icon-act" [routerLink]="['/clubs', c.id]" title="Voir fiche"><i class="fa-regular fa-eye"></i></a>
                                @if (c.status !== 'ACTIVE' && c.id) {
                                  <button mat-flat-button class="ce-btn-gradient btn-sm" (click)="validateClub(c.id)">Activer</button>
                                }
                                @if (c.status !== 'SUSPENDED' && c.id) {
                                  <button mat-stroked-button color="warn" class="btn-sm" (click)="suspendClub(c.id)">Suspendre</button>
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

            <!-- ================= 4. VENUES & BUILDINGS (FULL WIDTH + BUTTON TO OPEN FORM MODAL) ================= -->
            @if (section() === 'venues') {
              <div class="adm-mini-stats">
                <div class="adm-mini-stat"><span>Total Salles</span><strong>{{ venues().length }}</strong></div>
                <div class="adm-mini-stat"><span>Salles Actives</span><strong>{{ activeVenuesCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Maintenance / Fermées</span><strong>{{ venues().length - activeVenuesCount() }}</strong></div>
                <div class="adm-mini-stat"><span>Bâtiments</span><strong>{{ buildings().length }}</strong></div>
              </div>

              <div class="toolbar-split">
                <div class="ce-chips-row" style="margin: 0">
                  <button type="button" class="ce-chip" [class.active]="venueTab() === 'venues'" (click)="venueTab.set('venues')">Salles ({{ venues().length }})</button>
                  <button type="button" class="ce-chip" [class.active]="venueTab() === 'buildings'" (click)="venueTab.set('buildings')">Bâtiments ({{ buildings().length }})</button>
                </div>

                <div class="toolbar-right">
                  @if (venueTab() === 'venues') {
                    <div class="ce-sort-pill">
                      <i class="fa-solid fa-layer-group"></i>
                      <span class="ce-sort-label">Type :</span>
                      <select [ngModel]="venueTypeFilter()" (ngModelChange)="venueTypeFilter.set($event)">
                        <option value="">Tous</option>
                        <option value="AMPHI">AMPHI</option>
                        <option value="SALLE">SALLE</option>
                        <option value="LABO">LABO</option>
                        <option value="TERRAIN">TERRAIN</option>
                      </select>
                    </div>
                    <button mat-flat-button class="ce-btn-gradient" (click)="openCreateVenue()">
                      <i class="fa-solid fa-plus"></i>
                      Ajouter une salle
                    </button>
                  } @else {
                    <button mat-flat-button class="ce-btn-gradient" (click)="openCreateBuilding()">
                      <i class="fa-solid fa-plus"></i>
                      Ajouter un bâtiment
                    </button>
                  }
                </div>
              </div>

              @if (venueTab() === 'venues') {
                <section class="adm-panel">
                  @if (filteredVenues().length === 0) {
                    <p class="muted">Aucune salle trouvée.</p>
                  } @else {
                    <div class="table-wrap">
                      <table>
                        <thead><tr><th>Salle</th><th>Bâtiment</th><th>Type</th><th>Capacité</th><th>Statut</th><th>Actions</th></tr></thead>
                        <tbody>
                          @for (v of filteredVenues(); track v.id) {
                            <tr>
                              <td><strong>{{ v.name }}</strong></td>
                              <td class="muted">{{ buildingName(v.buildingId) }}</td>
                              <td><span class="tag-mini">{{ v.type }}</span></td>
                              <td><strong>{{ v.capacity }}</strong> places</td>
                              <td><app-status-badge [status]="v.status || 'ACTIVE'" /></td>
                              <td class="btn-row">
                                <a class="icon-act" [routerLink]="['/venues', v.id]" title="Voir fiche"><i class="fa-regular fa-eye"></i></a>
                                <button type="button" class="icon-act" (click)="editVenue(v)" title="Modifier"><i class="fa-solid fa-pen"></i></button>
                                @if (v.id && confirmDeleteVenueId() === v.id) {
                                  <span class="confirm-pill">
                                    Supprimer ?
                                    <button type="button" class="icon-act danger" (click)="deleteVenue(v.id)" title="Confirmer"><i class="fa-solid fa-check"></i></button>
                                    <button type="button" class="icon-act" (click)="confirmDeleteVenueId.set(null)" title="Annuler"><i class="fa-solid fa-xmark"></i></button>
                                  </span>
                                } @else if (v.id) {
                                  <button type="button" class="icon-act danger" (click)="confirmDeleteVenueId.set(v.id)" title="Supprimer"><i class="fa-solid fa-trash"></i></button>
                                }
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
                  @if (filteredBuildings().length === 0) {
                    <p class="muted">Aucun bâtiment trouvé.</p>
                  } @else {
                    <div class="table-wrap">
                      <table>
                        <thead><tr><th>Bâtiment</th><th>Adresse</th><th>Étages</th><th>Salles</th><th>Actions</th></tr></thead>
                        <tbody>
                          @for (b of filteredBuildings(); track b.id) {
                            <tr>
                              <td><strong>{{ b.name }}</strong></td>
                              <td class="muted">{{ b.address }}</td>
                              <td>{{ b.floors }}</td>
                              <td><span class="tag-mini">{{ countVenuesInBuilding(b.id) }} salle(s)</span></td>
                              <td class="btn-row">
                                <button type="button" class="icon-act" (click)="editBuilding(b)" title="Modifier"><i class="fa-solid fa-pen"></i></button>
                                @if (b.id && confirmDeleteBuildingId() === b.id) {
                                  <span class="confirm-pill">
                                    Supprimer ?
                                    <button type="button" class="icon-act danger" (click)="deleteBuilding(b.id)" title="Confirmer"><i class="fa-solid fa-check"></i></button>
                                    <button type="button" class="icon-act" (click)="confirmDeleteBuildingId.set(null)" title="Annuler"><i class="fa-solid fa-xmark"></i></button>
                                  </span>
                                } @else if (b.id) {
                                  <button type="button" class="icon-act danger" (click)="confirmDeleteBuildingId.set(b.id)" title="Supprimer"><i class="fa-solid fa-trash"></i></button>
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

            <!-- ================= 5. CATEGORIES (FULL WIDTH + BUTTON TO OPEN FORM MODAL) ================= -->
            @if (section() === 'categories') {
              <div class="toolbar-split">
                <div class="adm-mini-stats" style="flex: 1">
                  <div class="adm-mini-stat"><span>Catégories</span><strong>{{ categories().length }}</strong></div>
                  <div class="adm-mini-stat"><span>Événements classés</span><strong>{{ categorizedEventsCount() }}</strong></div>
                </div>
                <button mat-flat-button class="ce-btn-gradient" (click)="openCreateCategory()">
                  <i class="fa-solid fa-plus"></i>
                  Ajouter une catégorie
                </button>
              </div>

              <section class="adm-panel">
                @if (filteredCategories().length === 0) {
                  <p class="muted">Aucune catégorie enregistrée.</p>
                } @else {
                  <div class="table-wrap">
                    <table>
                      <thead><tr><th>Libellé</th><th>Événements associés</th><th>Actions</th></tr></thead>
                      <tbody>
                        @for (cat of filteredCategories(); track cat.id) {
                          <tr>
                            <td><span class="tag-mini">{{ cat.label }}</span></td>
                            <td class="muted">{{ countEventsInCategory(cat.id) }} événement(s)</td>
                            <td class="btn-row">
                              <button type="button" class="icon-act" (click)="editCategory(cat)" title="Modifier"><i class="fa-solid fa-pen"></i></button>
                              @if (cat.id && confirmDeleteCategoryId() === cat.id) {
                                <span class="confirm-pill">
                                  Supprimer ?
                                  <button type="button" class="icon-act danger" (click)="deleteCategory(cat.id)" title="Confirmer"><i class="fa-solid fa-check"></i></button>
                                  <button type="button" class="icon-act" (click)="confirmDeleteCategoryId.set(null)" title="Annuler"><i class="fa-solid fa-xmark"></i></button>
                                </span>
                              } @else if (cat.id) {
                                <button type="button" class="icon-act danger" (click)="confirmDeleteCategoryId.set(cat.id)" title="Supprimer"><i class="fa-solid fa-trash"></i></button>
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

            <!-- ================= 6. ML ANALYTICS ================= -->
            @if (section() === 'ml') {
              <app-ml-dashboard />
            }
          }
        </main>
      </div>

      <!-- ================= ENHANCED GLASS FORM MODAL (ADD / EDIT) ================= -->
      @if (activeModal(); as modalKind) {
        <div class="adm-modal-backdrop" (click)="closeModal()" (keyup.escape)="closeModal()">
          <div class="adm-modal" (click)="$event.stopPropagation()">
            @if (modalKind === 'venue') {
              <div class="adm-modal-head">
                <div class="adm-modal-title-group">
                  <span class="modal-badge-ic"><i class="fa-solid fa-door-open"></i></span>
                  <div>
                    <h3>{{ editingVenueId() ? 'Modifier la salle' : 'Nouvelle salle' }}</h3>
                    <p class="adm-modal-sub">Capacité, catégorie d'espace et bâtiment associé</p>
                  </div>
                </div>
                <button type="button" class="adm-modal-close" (click)="closeModal()" aria-label="Fermer"><i class="fa-solid fa-xmark"></i></button>
              </div>
              <form [formGroup]="venueForm" (ngSubmit)="saveVenue()">
                <div class="ce-filter-field">
                  <div class="adm-lbl-row">
                    <label for="mVN">Nom de la salle *</label>
                    <span class="adm-char-cnt">{{ (venueForm.value.name ?? '').length }}/80</span>
                  </div>
                  <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(venueForm, 'name') || venueDuplicateError()" [class.is-valid]="isFieldValid(venueForm, 'name') && !venueDuplicateError()">
                    <i class="fa-solid fa-signature"></i>
                    <input id="mVN" formControlName="name" placeholder="Ex : Amphi Pasteur" />
                    @if (isFieldValid(venueForm, 'name') && !venueDuplicateError()) {
                      <i class="fa-solid fa-circle-check ok-ic"></i>
                    }
                  </div>
                  @if (venueNameError(); as msg) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> {{ msg }}</small>
                  }
                </div>

                <div class="ce-filter-field">
                  <label>Type d'espace *</label>
                  <div class="adm-choice-grid">
                    @for (t of venueTypeOptions; track t.value) {
                      <button type="button" class="adm-choice-btn" [class.active]="venueForm.value.type === t.value" (click)="venueForm.patchValue({ type: t.value })">
                        <i [class]="t.icon"></i>
                        <span>{{ t.value }}</span>
                      </button>
                    }
                  </div>
                </div>

                <div class="form-grid-2">
                  <div class="ce-filter-field">
                    <label for="mVC">Capacité (places) *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(venueForm, 'capacity')" [class.is-valid]="isFieldValid(venueForm, 'capacity')">
                      <i class="fa-solid fa-users"></i>
                      <input id="mVC" type="number" formControlName="capacity" placeholder="120" />
                    </div>
                    @if (venueCapacityError(); as msg) {
                      <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> {{ msg }}</small>
                    }
                  </div>

                  <div class="ce-filter-field">
                    <label for="mVB">Bâtiment *</label>
                    <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(venueForm, 'buildingId')" [class.is-valid]="isFieldValid(venueForm, 'buildingId')">
                      <i class="fa-solid fa-building"></i>
                      <select id="mVB" formControlName="buildingId">
                        <option [ngValue]="0" disabled>Choisir...</option>
                        @for (b of buildings(); track b.id) {
                          <option [ngValue]="b.id">{{ b.name }}</option>
                        }
                      </select>
                    </div>
                    @if (isFieldInvalid(venueForm, 'buildingId')) {
                      <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> Sélectionnez un bâtiment.</small>
                    }
                  </div>
                </div>

                <div class="ce-filter-field">
                  <label>Disponibilité *</label>
                  <div class="adm-choice-grid cols-3">
                    <button type="button" class="adm-choice-btn" [class.active]="venueForm.value.status === 'ACTIVE'" (click)="venueForm.patchValue({ status: 'ACTIVE' })">
                      <span class="status-dot s-active"></span>
                      <span>ACTIVE</span>
                    </button>
                    <button type="button" class="adm-choice-btn" [class.active]="venueForm.value.status === 'MAINTENANCE'" (click)="venueForm.patchValue({ status: 'MAINTENANCE' })">
                      <span class="status-dot s-maint"></span>
                      <span>MAINTENANCE</span>
                    </button>
                    <button type="button" class="adm-choice-btn" [class.active]="venueForm.value.status === 'CLOSED'" (click)="venueForm.patchValue({ status: 'CLOSED' })">
                      <span class="status-dot s-closed"></span>
                      <span>CLOSED</span>
                    </button>
                  </div>
                </div>

                <div class="modal-actions">
                  <button mat-stroked-button type="button" (click)="closeModal()" [disabled]="saving()">Annuler</button>
                  <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="saving()">
                    <i [class]="saving() ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
                    {{ saving() ? 'Enregistrement...' : (editingVenueId() ? 'Mettre à jour' : 'Créer la salle') }}
                  </button>
                </div>
              </form>
            }

            @if (modalKind === 'building') {
              <div class="adm-modal-head">
                <div class="adm-modal-title-group">
                  <span class="modal-badge-ic"><i class="fa-solid fa-building"></i></span>
                  <div>
                    <h3>{{ editingBuildingId() ? 'Modifier le bâtiment' : 'Nouveau bâtiment' }}</h3>
                    <p class="adm-modal-sub">Renseignez la localisation et le nombre d'étages</p>
                  </div>
                </div>
                <button type="button" class="adm-modal-close" (click)="closeModal()" aria-label="Fermer"><i class="fa-solid fa-xmark"></i></button>
              </div>
              <form [formGroup]="buildingForm" (ngSubmit)="saveBuilding()">
                <div class="ce-filter-field">
                  <div class="adm-lbl-row">
                    <label for="mBN">Nom du bâtiment *</label>
                    <span class="adm-char-cnt">{{ (buildingForm.value.name ?? '').length }}/80</span>
                  </div>
                  <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(buildingForm, 'name') || buildingDuplicateError()" [class.is-valid]="isFieldValid(buildingForm, 'name') && !buildingDuplicateError()">
                    <i class="fa-solid fa-building"></i>
                    <input id="mBN" formControlName="name" placeholder="Ex : Bloc Sciences" />
                    @if (isFieldValid(buildingForm, 'name') && !buildingDuplicateError()) {
                      <i class="fa-solid fa-circle-check ok-ic"></i>
                    }
                  </div>
                  @if (buildingNameError(); as msg) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> {{ msg }}</small>
                  }
                </div>

                <div class="ce-filter-field">
                  <div class="adm-lbl-row">
                    <label for="mBA">Adresse *</label>
                    <span class="adm-char-cnt">{{ (buildingForm.value.address ?? '').length }}/160</span>
                  </div>
                  <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(buildingForm, 'address')" [class.is-valid]="isFieldValid(buildingForm, 'address')">
                    <i class="fa-solid fa-location-dot"></i>
                    <input id="mBA" formControlName="address" placeholder="Ex : Avenue de l'Université" />
                    @if (isFieldValid(buildingForm, 'address')) {
                      <i class="fa-solid fa-circle-check ok-ic"></i>
                    }
                  </div>
                  @if (buildingAddressError(); as msg) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> {{ msg }}</small>
                  }
                </div>

                <div class="ce-filter-field">
                  <label for="mBF">Nombre d'étages *</label>
                  <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(buildingForm, 'floors')" [class.is-valid]="isFieldValid(buildingForm, 'floors')">
                    <i class="fa-solid fa-layer-group"></i>
                    <input id="mBF" type="number" formControlName="floors" />
                  </div>
                  @if (buildingFloorsError(); as msg) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> {{ msg }}</small>
                  }
                </div>

                <div class="modal-actions">
                  <button mat-stroked-button type="button" (click)="closeModal()" [disabled]="saving()">Annuler</button>
                  <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="saving()">
                    <i [class]="saving() ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
                    {{ saving() ? 'Enregistrement...' : (editingBuildingId() ? 'Mettre à jour' : 'Ajouter le bâtiment') }}
                  </button>
                </div>
              </form>
            }

            @if (modalKind === 'category') {
              <div class="adm-modal-head">
                <div class="adm-modal-title-group">
                  <span class="modal-badge-ic"><i class="fa-solid fa-tags"></i></span>
                  <div>
                    <h3>{{ editingCategoryId() ? 'Modifier la catégorie' : 'Nouvelle catégorie' }}</h3>
                    <p class="adm-modal-sub">Thématique affichée dans le catalogue des événements</p>
                  </div>
                </div>
                <button type="button" class="adm-modal-close" (click)="closeModal()" aria-label="Fermer"><i class="fa-solid fa-xmark"></i></button>
              </div>
              <form [formGroup]="categoryForm" (ngSubmit)="saveCategory()">
                <div class="ce-filter-field">
                  <div class="adm-lbl-row">
                    <label for="mCL">Libellé *</label>
                    <span class="adm-char-cnt">{{ (categoryForm.value.label ?? '').length }}/50</span>
                  </div>
                  <div class="adm-field-box" [class.is-invalid]="isFieldInvalid(categoryForm, 'label') || categoryDuplicateError()" [class.is-valid]="isFieldValid(categoryForm, 'label') && !categoryDuplicateError()">
                    <i class="fa-solid fa-tag"></i>
                    <input id="mCL" formControlName="label" placeholder="Ex : Hackathon & Tech" />
                    @if (isFieldValid(categoryForm, 'label') && !categoryDuplicateError()) {
                      <i class="fa-solid fa-circle-check ok-ic"></i>
                    }
                  </div>
                  @if (categoryLabelError(); as msg) {
                    <small class="field-err"><i class="fa-solid fa-circle-exclamation"></i> {{ msg }}</small>
                  }
                </div>
                <div class="modal-actions">
                  <button mat-stroked-button type="button" (click)="closeModal()" [disabled]="saving()">Annuler</button>
                  <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="saving()">
                    <i [class]="saving() ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
                    {{ saving() ? 'Enregistrement...' : (editingCategoryId() ? 'Mettre à jour' : 'Créer la catégorie') }}
                  </button>
                </div>
              </form>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .online-dot { position: absolute; right: -1px; bottom: -1px; width: 8px; height: 8px; border-radius: 50%; background: #22c55e; border: 2px solid #0d1222; }
      .caret { font-size: 0.7rem; color: #94a3b8; }
      .menu-ic { margin-right: 8px; color: #c084fc; }
      .head-actions, .toolbar-right { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
      .toolbar-split { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; }
      .kpi-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
      .kpi-lbl { display: block; font-size: 0.78rem; color: #94a3b8; margin-bottom: 6px; }
      .kpi-val { font-size: 1.75rem; font-weight: 800; color: #ffffff; }
      .kpi-ic { width: 34px; height: 34px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; color: #ffffff; font-size: 0.9rem; }
      .kpi-ic.purple { background: #7c3aed; }
      .kpi-ic.pink { background: #db2777; }
      .kpi-ic.orange { background: #ea580c; }
      .kpi-ic.amber { background: #d97706; }
      .kpi-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; font-size: 0.76rem; }
      .trend-up { color: #4ade80; font-weight: 600; }
      .trend-soft { color: #93c5fd; font-weight: 600; }
      .trend-warn { color: #fb923c; font-weight: 600; }
      .spark { width: 58px; height: 18px; }
      .panel-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 10px; }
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
      .pending-alert { margin-top: auto; padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(249, 115, 22, 0.35); background: rgba(249, 115, 22, 0.14); color: #fdba74; font-family: inherit; font-size: 0.8rem; font-weight: 600; display: flex; align-items: center; gap: 8px; cursor: pointer; }
      .link-btn { background: transparent; border: none; color: #c084fc; font-weight: 600; font-size: 0.84rem; cursor: pointer; font-family: inherit; }
      .val-cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
      .val-card { display: flex; flex-direction: column; gap: 8px; }
      .val-card-top { display: flex; justify-content: space-between; align-items: center; }
      .val-card h4 { margin: 2px 0 0; font-size: 1.05rem; color: #ffffff; }
      .val-desc { margin: 0; font-size: 0.84rem; color: #cbd5e1; line-height: 1.45; }
      .clip-txt { max-width: 280px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .tag-mini { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; background: rgba(168, 85, 247, 0.2); color: #e9d5ff; }
      .btn-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .btn-sm { height: 30px !important; padding: 0 11px !important; font-size: 0.78rem !important; border-radius: 8px !important; }
      .icon-act { width: 30px; height: 30px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.05); color: #c084fc; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; text-decoration: none; }
      .icon-act.danger { color: #f87171; }
      .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 16px; }
      .mini-bar { height: 5px; width: 90px; border-radius: 999px; background: rgba(255, 255, 255, 0.1); overflow: hidden; margin-top: 4px; }
      .mini-fill { height: 100%; background: var(--ce-gradient); border-radius: 999px; }
    `,
  ],
})
export class AdminDashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly clubService = inject(ClubService);
  private readonly eventService = inject(EventService);
  private readonly venueService = inject(VenueService);
  private readonly registrationService = inject(RegistrationService);
  private readonly notifications = inject(NotificationService);

  readonly section = signal<AdminSection>('overview');
  readonly activeModal = signal<AdminModalKind>(null);
  readonly saving = signal(false);

  readonly venueTypeOptions = [
    { value: 'AMPHI', icon: 'fa-solid fa-landmark' },
    { value: 'SALLE', icon: 'fa-solid fa-door-open' },
    { value: 'LABO', icon: 'fa-solid fa-flask' },
    { value: 'TERRAIN', icon: 'fa-solid fa-futbol' },
  ];
  readonly clubTab = signal<'validations' | 'all'>('validations');
  readonly venueTab = signal<'venues' | 'buildings'>('venues');
  readonly eventStatusFilter = signal('');
  readonly eventCategoryFilter = signal<number | null>(null);
  readonly clubStatusFilter = signal('');
  readonly venueTypeFilter = signal('');
  readonly search = signal('');
  readonly loading = signal(true);

  readonly clubs = signal<Club[]>([]);
  readonly validations = signal<ValidationRequest[]>([]);
  readonly events = signal<EventModel[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly buildings = signal<Building[]>([]);
  readonly venues = signal<Venue[]>([]);
  readonly bookings = signal<VenueBooking[]>([]);
  readonly registrations = signal<Registration[]>([]);

  readonly editingBuildingId = signal<number | null>(null);
  readonly editingVenueId = signal<number | null>(null);
  readonly editingCategoryId = signal<number | null>(null);

  readonly confirmDeleteEventId = signal<number | null>(null);
  readonly confirmDeleteVenueId = signal<number | null>(null);
  readonly confirmDeleteBuildingId = signal<number | null>(null);
  readonly confirmDeleteCategoryId = signal<number | null>(null);

  readonly activeClubsCount = computed(() => this.clubs().filter((c) => c.status === 'ACTIVE').length);
  readonly pendingClubsCount = computed(() => this.clubs().filter((c) => c.status === 'PENDING').length);
  readonly suspendedClubsCount = computed(() => this.clubs().filter((c) => c.status === 'SUSPENDED').length);
  readonly publishedEventsCount = computed(() => this.events().filter((e) => e.statut !== 'CANCELLED').length);
  readonly cancelledEventsCount = computed(() => this.events().filter((e) => e.statut === 'CANCELLED').length);
  readonly pendingValidationsCount = computed(() => this.validations().filter((v) => v.decision === 'PENDING').length);
  readonly confirmedRegistrations = computed(() => this.registrations().filter((r) => r.status === 'CONFIRMED').length);
  readonly activeVenuesCount = computed(() => this.venues().filter((v) => (v.status ?? 'ACTIVE') === 'ACTIVE').length);
  readonly categorizedEventsCount = computed(() => this.events().filter((e) => !!e.categoryId).length);

  readonly activeVenuesPct = computed(() => {
    const total = this.venues().length;
    return total === 0 ? 0 : Math.round((this.activeVenuesCount() / total) * 100);
  });

  readonly nextEvent = computed(() =>
    this.events().find((e) => e.statut !== 'CANCELLED') ?? this.events()[0] ?? null
  );

  readonly orderedValidations = computed(() => {
    const q = this.search().trim().toLowerCase();
    const list = this.validations().filter((v) => !q || this.clubName(v.clubId).toLowerCase().includes(q) || (v.submittedBy ?? '').toLowerCase().includes(q));
    return [...list].sort((a, b) => (a.decision === 'PENDING' ? 0 : 1) - (b.decision === 'PENDING' ? 0 : 1));
  });

  readonly filteredClubs = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.clubStatusFilter();
    return this.clubs().filter((c) => {
      const mText = !q || c.nom.toLowerCase().includes(q) || c.responsable.toLowerCase().includes(q);
      const mSt = !st || c.status === st;
      return mText && mSt;
    });
  });

  readonly filteredEvents = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.eventStatusFilter();
    const cat = this.eventCategoryFilter();
    return this.events().filter((e) => {
      const mText = !q || e.nom.toLowerCase().includes(q) || e.lieu.toLowerCase().includes(q) || this.clubName(e.clubId).toLowerCase().includes(q);
      const mSt = !st || (st === 'CANCELLED' ? e.statut === 'CANCELLED' : e.statut !== 'CANCELLED');
      const mCat = cat === null || e.categoryId === cat;
      return mText && mSt && mCat;
    });
  });

  readonly filteredVenues = computed(() => {
    const q = this.search().trim().toLowerCase();
    const vt = this.venueTypeFilter();
    return this.venues().filter((v) => {
      const mText = !q || v.name.toLowerCase().includes(q) || this.buildingName(v.buildingId).toLowerCase().includes(q);
      const mType = !vt || v.type === vt;
      return mText && mType;
    });
  });

  readonly filteredBuildings = computed(() => {
    const q = this.search().trim().toLowerCase();
    return !q ? this.buildings() : this.buildings().filter((b) => b.name.toLowerCase().includes(q) || b.address.toLowerCase().includes(q));
  });

  readonly filteredCategories = computed(() => {
    const q = this.search().trim().toLowerCase();
    return !q ? this.categories() : this.categories().filter((c) => c.label.toLowerCase().includes(q));
  });

  readonly chartData = computed(() => {
    const evs = this.events().slice(0, 6);
    if (evs.length === 0) {
      return { points: [] as ChartPoint[], regLine: '', regArea: '', capLine: '', capArea: '' };
    }
    const items = evs.map((ev) => {
      const regCount = this.registrations().filter((r) => r.eventId === ev.id && r.status !== 'CANCELLED').length;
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

  readonly buildingForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, notBlankValidator, Validators.minLength(2), Validators.maxLength(80)]],
    address: ['', [Validators.required, notBlankValidator, Validators.minLength(4), Validators.maxLength(160)]],
    floors: [1, [Validators.required, Validators.min(1), Validators.max(50), Validators.pattern(/^\d+$/)]],
  });
  readonly venueForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, notBlankValidator, Validators.minLength(2), Validators.maxLength(80)]],
    type: ['SALLE', Validators.required],
    capacity: [30, [Validators.required, Validators.min(1), Validators.max(5000), Validators.pattern(/^\d+$/)]],
    status: ['ACTIVE', Validators.required],
    buildingId: [0, [Validators.required, Validators.min(1)]],
  });
  readonly categoryForm = this.fb.nonNullable.group({
    label: ['', [Validators.required, notBlankValidator, Validators.minLength(3), Validators.maxLength(50)]],
  });

  ngOnInit(): void {
    this.loadAll();
  }

  initials(): string {
    const n = this.auth.displayName().trim();
    return n ? n.slice(0, 2).toUpperCase() : 'AD';
  }

  switchSection(next: AdminSection): void {
    this.section.set(next);
    this.search.set('');
    this.closeModal();
    this.confirmDeleteEventId.set(null);
    this.confirmDeleteVenueId.set(null);
    this.confirmDeleteBuildingId.set(null);
    this.confirmDeleteCategoryId.set(null);
  }

  openCreateVenue(): void {
    this.editingVenueId.set(null);
    this.venueForm.reset({ name: '', type: 'SALLE', capacity: 30, status: 'ACTIVE', buildingId: this.buildings()[0]?.id ?? 0 });
    this.activeModal.set('venue');
  }

  openCreateBuilding(): void {
    this.editingBuildingId.set(null);
    this.buildingForm.reset({ name: '', address: '', floors: 1 });
    this.activeModal.set('building');
  }

  openCreateCategory(): void {
    this.editingCategoryId.set(null);
    this.categoryForm.reset({ label: '' });
    this.activeModal.set('category');
  }

  closeModal(): void {
    this.activeModal.set(null);
    this.editingVenueId.set(null);
    this.editingBuildingId.set(null);
    this.editingCategoryId.set(null);
  }

  sectionLabel(): string {
    const map: Record<AdminSection, string> = {
      overview: 'Événements & Dashboard',
      events: 'Gestion des Événements',
      clubs: 'Clubs & Validations',
      venues: 'Salles & Bâtiments',
      categories: 'Catégories',
      ml: 'IA & Prédictions ML',
    };
    return map[this.section()];
  }

  sectionSubtitle(): string {
    const map: Record<AdminSection, string> = {
      overview: 'Vue globale, fréquentation et indicateurs du campus',
      events: 'Publiez, annulez ou supervisez les événements et inscriptions',
      clubs: 'Approuvez les demandes associatives et gérez les statuts',
      venues: 'Administrez les salles, amphithéâtres et bâtiments',
      categories: 'Organisez les thématiques des activités étudiantes',
      ml: 'Modèles scikit-learn et prédictions de participation',
    };
    return map[this.section()];
  }

  exportScopeLabel(): string {
    const sec = this.section();
    if (sec === 'clubs') return this.clubTab() === 'validations' ? 'Validations' : 'Clubs';
    if (sec === 'venues') return this.venueTab() === 'venues' ? 'Salles' : 'Bâtiments';
    if (sec === 'categories') return 'Catégories';
    if (sec === 'ml') return 'Analytics IA';
    return 'Événements';
  }

  searchPlaceholder(): string {
    const map: Record<AdminSection, string> = {
      overview: 'Rechercher un événement, club...',
      events: 'Filtrer les événements...',
      clubs: 'Rechercher un club ou responsable...',
      venues: 'Rechercher une salle ou bâtiment...',
      categories: 'Rechercher une catégorie...',
      ml: 'Rechercher...',
    };
    return map[this.section()];
  }

  isFieldInvalid(form: AbstractControl, field: string): boolean {
    const c = form.get(field);
    return !!c && c.invalid && (c.dirty || c.touched);
  }

  isFieldValid(form: AbstractControl, field: string): boolean {
    const c = form.get(field);
    return !!c && c.valid && (c.dirty || c.touched);
  }

  venueDuplicateError(): boolean {
    const name = String(this.venueForm.get('name')?.value ?? '').trim().toLowerCase();
    const bId = Number(this.venueForm.get('buildingId')?.value ?? 0);
    if (!name || !bId) return false;
    const editId = this.editingVenueId();
    return this.venues().some((v) => v.id !== editId && v.buildingId === bId && v.name.trim().toLowerCase() === name);
  }

  buildingDuplicateError(): boolean {
    const name = String(this.buildingForm.get('name')?.value ?? '').trim().toLowerCase();
    if (!name) return false;
    const editId = this.editingBuildingId();
    return this.buildings().some((b) => b.id !== editId && b.name.trim().toLowerCase() === name);
  }

  categoryDuplicateError(): boolean {
    const label = String(this.categoryForm.get('label')?.value ?? '').trim().toLowerCase();
    if (!label) return false;
    const editId = this.editingCategoryId();
    return this.categories().some((c) => c.id !== editId && c.label.trim().toLowerCase() === label);
  }

  venueNameError(): string | null {
    const c = this.venueForm.get('name');
    if (this.isFieldInvalid(this.venueForm, 'name')) {
      if (c?.hasError('required') || c?.hasError('blank')) return 'Le nom de la salle est obligatoire.';
      if (c?.hasError('minlength')) return 'Minimum 2 caractères requis.';
      if (c?.hasError('maxlength')) return 'Maximum 80 caractères autorisés.';
    }
    if ((c?.dirty || c?.touched) && this.venueDuplicateError()) return 'Cette salle existe déjà dans ce bâtiment.';
    return null;
  }

  venueCapacityError(): string | null {
    const c = this.venueForm.get('capacity');
    if (!this.isFieldInvalid(this.venueForm, 'capacity')) return null;
    if (c?.hasError('required')) return 'La capacité est obligatoire.';
    if (c?.hasError('pattern')) return 'Saisissez un nombre entier positif.';
    if (c?.hasError('min')) return 'Capacité minimale : 1 place.';
    if (c?.hasError('max')) return 'Capacité maximale : 5000 places.';
    return null;
  }

  buildingNameError(): string | null {
    const c = this.buildingForm.get('name');
    if (this.isFieldInvalid(this.buildingForm, 'name')) {
      if (c?.hasError('required') || c?.hasError('blank')) return 'Le nom du bâtiment est obligatoire.';
      if (c?.hasError('minlength')) return 'Minimum 2 caractères requis.';
      if (c?.hasError('maxlength')) return 'Maximum 80 caractères autorisés.';
    }
    if ((c?.dirty || c?.touched) && this.buildingDuplicateError()) return 'Un bâtiment porte déjà ce nom.';
    return null;
  }

  buildingAddressError(): string | null {
    const c = this.buildingForm.get('address');
    if (!this.isFieldInvalid(this.buildingForm, 'address')) return null;
    if (c?.hasError('required') || c?.hasError('blank')) return "L'adresse est obligatoire.";
    if (c?.hasError('minlength')) return "L'adresse doit contenir au moins 4 caractères.";
    if (c?.hasError('maxlength')) return 'Maximum 160 caractères autorisés.';
    return null;
  }

  buildingFloorsError(): string | null {
    const c = this.buildingForm.get('floors');
    if (!this.isFieldInvalid(this.buildingForm, 'floors')) return null;
    if (c?.hasError('required')) return "Le nombre d'étages est obligatoire.";
    if (c?.hasError('pattern')) return 'Saisissez un nombre entier valide.';
    if (c?.hasError('min')) return 'Minimum 1 étage.';
    if (c?.hasError('max')) return 'Maximum 50 étages.';
    return null;
  }

  categoryLabelError(): string | null {
    const c = this.categoryForm.get('label');
    if (this.isFieldInvalid(this.categoryForm, 'label')) {
      if (c?.hasError('required') || c?.hasError('blank')) return 'Le libellé de catégorie est obligatoire.';
      if (c?.hasError('minlength')) return 'Minimum 3 caractères requis.';
      if (c?.hasError('maxlength')) return 'Maximum 50 caractères autorisés.';
    }
    if ((c?.dirty || c?.touched) && this.categoryDuplicateError()) return 'Cette catégorie existe déjà.';
    return null;
  }

  clubName(clubId?: number | null): string {
    if (!clubId) return '—';
    return this.clubs().find((c) => c.id === clubId)?.nom ?? `Club #${clubId}`;
  }
  clubDescription(clubId: number): string {
    return this.clubs().find((c) => c.id === clubId)?.description ?? '';
  }
  clubCategory(clubId: number): string {
    return this.clubs().find((c) => c.id === clubId)?.category ?? 'TECH';
  }
  categoryLabel(categoryId?: number | null): string {
    if (!categoryId) return 'Général';
    return this.categories().find((c) => c.id === categoryId)?.label ?? `Cat. #${categoryId}`;
  }
  buildingName(buildingId: number): string {
    return this.buildings().find((b) => b.id === buildingId)?.name ?? `Bâtiment #${buildingId}`;
  }
  confirmedEventCount(eventId?: number): number {
    if (!eventId) return 0;
    return this.registrations().filter((r) => r.eventId === eventId && r.status === 'CONFIRMED').length;
  }
  eventFillPct(ev: EventModel): number {
    const max = ev.maxParticipants;
    if (!max || max <= 0) return 20;
    return Math.min(100, Math.round((this.confirmedEventCount(ev.id) / max) * 100));
  }
  countEventsInCategory(catId?: number): number {
    if (!catId) return 0;
    return this.events().filter((e) => e.categoryId === catId).length;
  }
  countVenuesInBuilding(buildingId?: number): number {
    if (!buildingId) return 0;
    return this.venues().filter((v) => v.buildingId === buildingId).length;
  }

  exportCsv(): void {
    const sec = this.section();
    let filename = 'campusevents-export.csv';
    let rows: string[][] = [];

    if (sec === 'clubs') {
      if (this.clubTab() === 'validations') {
        filename = 'campusevents-validations-clubs.csv';
        rows = [
          ['Club', 'Categorie', 'Soumis par', 'Decision', 'Commentaire'],
          ...this.orderedValidations().map((v) => [
            this.clubName(v.clubId),
            this.clubCategory(v.clubId),
            v.submittedBy ?? '',
            v.decision ?? 'PENDING',
            v.comment ?? '',
          ]),
        ];
      } else {
        filename = 'campusevents-clubs.csv';
        rows = [
          ['ID', 'Nom', 'Categorie', 'Responsable', 'Description', 'Statut'],
          ...this.filteredClubs().map((c) => [
            String(c.id ?? ''),
            c.nom,
            c.category,
            c.responsable,
            c.description ?? '',
            c.status ?? 'ACTIVE',
          ]),
        ];
      }
    } else if (sec === 'venues') {
      if (this.venueTab() === 'buildings') {
        filename = 'campusevents-batiments.csv';
        rows = [
          ['ID', 'Nom', 'Adresse', 'Etages', 'Nombre Salles'],
          ...this.filteredBuildings().map((b) => [
            String(b.id ?? ''),
            b.name,
            b.address,
            String(b.floors),
            String(this.countVenuesInBuilding(b.id)),
          ]),
        ];
      } else {
        filename = 'campusevents-salles.csv';
        rows = [
          ['ID', 'Nom', 'Type', 'Capacite', 'Batiment', 'Statut'],
          ...this.filteredVenues().map((v) => [
            String(v.id ?? ''),
            v.name,
            v.type,
            String(v.capacity),
            this.buildingName(v.buildingId),
            v.status ?? 'ACTIVE',
          ]),
        ];
      }
    } else if (sec === 'categories') {
      filename = 'campusevents-categories.csv';
      rows = [
        ['ID', 'Libelle', 'Evenements associes'],
        ...this.filteredCategories().map((cat) => [
          String(cat.id ?? ''),
          cat.label,
          String(this.countEventsInCategory(cat.id)),
        ]),
      ];
    } else if (sec === 'ml') {
      filename = 'campusevents-ia-frequentation.csv';
      rows = [
        ['Evenement', 'Date', 'Inscrits', 'Capacite', 'Taux (%)'],
        ...this.events().map((e) => [
          e.nom,
          e.date,
          String(this.confirmedEventCount(e.id)),
          String(e.maxParticipants ?? ''),
          String(this.eventFillPct(e)),
        ]),
      ];
    } else {
      filename = sec === 'overview' ? 'campusevents-overview.csv' : 'campusevents-evenements.csv';
      rows = [
        ['ID', 'Nom', 'Categorie', 'Date', 'Lieu', 'Club', 'Inscrits', 'Capacite', 'Statut'],
        ...this.filteredEvents().map((e) => [
          String(e.id ?? ''),
          e.nom,
          this.categoryLabel(e.categoryId),
          e.date,
          e.lieu,
          this.clubName(e.clubId),
          String(this.confirmedEventCount(e.id)),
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

  loadAll(): void {
    this.loading.set(true);
    forkJoin({
      clubs: this.clubService.getAllClubs().pipe(catchError(() => of([]))),
      validations: this.clubService.getAllValidations().pipe(catchError(() => of([]))),
      events: this.eventService.getAllEvents().pipe(catchError(() => of([]))),
      categories: this.eventService.getAllCategories().pipe(catchError(() => of([]))),
      buildings: this.venueService.getAllBuildings().pipe(catchError(() => of([]))),
      venues: this.venueService.getAllVenues().pipe(catchError(() => of([]))),
      bookings: this.venueService.getAllBookings().pipe(catchError(() => of([]))),
      registrations: this.registrationService.getAllRegistrations().pipe(catchError(() => of([]))),
    }).subscribe({
      next: (res) => {
        this.clubs.set(res.clubs);
        this.validations.set(res.validations);
        this.events.set(res.events);
        this.categories.set(res.categories);
        this.buildings.set(res.buildings);
        this.venues.set(res.venues);
        this.bookings.set(res.bookings);
        this.registrations.set(res.registrations);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  approveValidation(vr: ValidationRequest): void {
    if (!vr.id) return;
    const adminId = this.auth.currentUser()?.id ?? 'admin';
    this.clubService
      .approveValidation(vr.id, adminId)
      .pipe(switchMap(() => this.clubService.validateClub(vr.clubId).pipe(catchError(() => of(null)))))
      .subscribe(() => {
        this.notifications.success('Demande approuvée et club activé.');
        this.loadAll();
      });
  }

  rejectValidation(vr: ValidationRequest): void {
    if (!vr.id) return;
    const adminId = this.auth.currentUser()?.id ?? 'admin';
    this.clubService.rejectValidation(vr.id, adminId, 'Demande refusée par administration').subscribe(() => {
      this.notifications.warning('Demande rejetée.');
      this.loadAll();
    });
  }

  validateClub(id: number): void {
    this.clubService.validateClub(id).subscribe(() => {
      this.notifications.success('Club activé.');
      this.loadAll();
    });
  }
  suspendClub(id: number): void {
    this.clubService.suspendClub(id).subscribe(() => {
      this.notifications.warning('Club suspendu.');
      this.loadAll();
    });
  }
  publishEvent(id: number): void {
    this.eventService.publishEvent(id).subscribe(() => {
      this.notifications.success('Événement publié.');
      this.loadAll();
    });
  }
  cancelEvent(id: number): void {
    this.eventService.cancelEvent(id).subscribe(() => {
      this.notifications.warning('Événement annulé.');
      this.loadAll();
    });
  }
  deleteEvent(id: number): void {
    this.confirmDeleteEventId.set(null);
    this.eventService.deleteEvent(id).subscribe({
      next: () => {
        this.notifications.success('Événement supprimé.');
        this.loadAll();
      },
      error: () => this.notifications.warning('Impossible de supprimer cet événement (vérifiez les inscriptions associées).'),
    });
  }

  saveBuilding(): void {
    this.buildingForm.markAllAsTouched();
    if (this.buildingForm.invalid) {
      this.notifications.warning('Veuillez corriger les champs du bâtiment.');
      return;
    }
    if (this.buildingDuplicateError()) {
      this.notifications.warning('Un bâtiment portant ce nom existe déjà.');
      return;
    }
    const raw = this.buildingForm.getRawValue();
    const payload = { ...raw, name: raw.name.trim(), address: raw.address.trim() };
    const id = this.editingBuildingId();
    this.saving.set(true);
    (id ? this.venueService.updateBuilding(id, payload) : this.venueService.createBuilding(payload)).subscribe({
      next: () => {
        this.saving.set(false);
        this.notifications.success(id ? 'Bâtiment modifié avec succès.' : 'Bâtiment ajouté avec succès.');
        this.closeModal();
        this.loadAll();
      },
      error: () => this.saving.set(false),
    });
  }
  editBuilding(b: Building): void {
    if (!b.id) return;
    this.editingBuildingId.set(b.id);
    this.buildingForm.reset({ name: b.name, address: b.address, floors: b.floors });
    this.activeModal.set('building');
  }
  deleteBuilding(id: number): void {
    this.confirmDeleteBuildingId.set(null);
    if (this.countVenuesInBuilding(id) > 0) {
      this.notifications.warning('Suppression impossible : ce bâtiment contient encore des salles.');
      return;
    }
    this.venueService.deleteBuilding(id).subscribe(() => {
      this.notifications.success('Bâtiment supprimé.');
      this.loadAll();
    });
  }

  saveVenue(): void {
    this.venueForm.markAllAsTouched();
    if (this.venueForm.invalid) {
      this.notifications.warning('Veuillez corriger les erreurs du formulaire salle.');
      return;
    }
    if (this.venueDuplicateError()) {
      this.notifications.warning('Une salle portant ce nom existe déjà dans ce bâtiment.');
      return;
    }
    const raw = this.venueForm.getRawValue();
    const payload = { ...raw, name: raw.name.trim() };
    const id = this.editingVenueId();
    this.saving.set(true);
    (id ? this.venueService.updateVenue(id, payload) : this.venueService.createVenue(payload)).subscribe({
      next: () => {
        this.saving.set(false);
        this.notifications.success(id ? 'Salle modifiée avec succès.' : 'Salle ajoutée avec succès.');
        this.closeModal();
        this.loadAll();
      },
      error: () => this.saving.set(false),
    });
  }
  editVenue(v: Venue): void {
    if (!v.id) return;
    this.editingVenueId.set(v.id);
    this.venueForm.reset({ name: v.name, type: v.type, capacity: v.capacity, status: v.status ?? 'ACTIVE', buildingId: v.buildingId });
    this.activeModal.set('venue');
  }
  deleteVenue(id: number): void {
    this.confirmDeleteVenueId.set(null);
    this.venueService.deleteVenue(id).subscribe({
      next: () => {
        this.notifications.success('Salle supprimée.');
        this.loadAll();
      },
      error: () => this.notifications.warning('Suppression impossible : cette salle est liée à des réservations.'),
    });
  }

  saveCategory(): void {
    this.categoryForm.markAllAsTouched();
    if (this.categoryForm.invalid) {
      this.notifications.warning('Veuillez saisir un libellé de catégorie valide.');
      return;
    }
    if (this.categoryDuplicateError()) {
      this.notifications.warning('Cette catégorie existe déjà.');
      return;
    }
    const raw = this.categoryForm.getRawValue();
    const payload = { label: raw.label.trim() };
    const id = this.editingCategoryId();
    this.saving.set(true);
    (id ? this.eventService.updateCategory(id, payload) : this.eventService.createCategory(payload)).subscribe({
      next: () => {
        this.saving.set(false);
        this.notifications.success(id ? 'Catégorie modifiée avec succès.' : 'Catégorie créée avec succès.');
        this.closeModal();
        this.loadAll();
      },
      error: () => this.saving.set(false),
    });
  }
  editCategory(cat: Category): void {
    if (!cat.id) return;
    this.editingCategoryId.set(cat.id);
    this.categoryForm.reset({ label: cat.label });
    this.activeModal.set('category');
  }
  deleteCategory(id: number): void {
    this.confirmDeleteCategoryId.set(null);
    if (this.countEventsInCategory(id) > 0) {
      this.notifications.warning('Suppression refusée : cette catégorie est encore utilisée par des événements.');
      return;
    }
    this.eventService.deleteCategory(id).subscribe(() => {
      this.notifications.success('Catégorie supprimée.');
      this.loadAll();
    });
  }
}
