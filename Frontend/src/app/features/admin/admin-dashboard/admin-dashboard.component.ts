import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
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

type AdminSection = 'overview' | 'clubs' | 'events' | 'venues' | 'categories';

interface CategorySlice {
  label: string;
  count: number;
  pct: number;
  color: string;
}

interface BarStat {
  label: string;
  count: number;
  heightPct: number;
  alt: boolean;
}

const CHART_COLORS = ['#c21875', '#f59e0b', '#2563eb', '#7c3aed', '#0d9488', '#64748b'];

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="dashboard-shell">
      <!-- LOGICAL GROUPED ADMIN SIDEBAR -->
      <aside class="dashboard-sidebar">
        <div class="side-group-label">Pilotage</div>
        <button class="sidebar-item" [class.active]="section() === 'overview'" (click)="switchSection('overview')">
          <span class="sidebar-item-left"><i class="fa-solid fa-table-cells-large"></i> Vue d'ensemble</span>
        </button>
        <button class="sidebar-item" [class.active]="section() === 'clubs'" (click)="switchSection('clubs')">
          <span class="sidebar-item-left"><i class="fa-solid fa-shield-halved"></i> Clubs &amp; Validations</span>
          @if (pendingValidationsCount() > 0) {
            <span class="sidebar-count">{{ pendingValidationsCount() }}</span>
          }
        </button>
        <button class="sidebar-item" [class.active]="section() === 'events'" (click)="switchSection('events')">
          <span class="sidebar-item-left"><i class="fa-regular fa-calendar"></i> Événements</span>
          <span class="side-num">{{ events().length }}</span>
        </button>

        <div class="side-group-label" style="margin-top: 10px">Infrastructures</div>
        <button class="sidebar-item" [class.active]="section() === 'venues'" (click)="switchSection('venues')">
          <span class="sidebar-item-left"><i class="fa-solid fa-building"></i> Salles &amp; Bâtiments</span>
          <span class="side-num">{{ venues().length }}</span>
        </button>
        <button class="sidebar-item" [class.active]="section() === 'categories'" (click)="switchSection('categories')">
          <span class="sidebar-item-left"><i class="fa-solid fa-tags"></i> Catégories</span>
          <span class="side-num">{{ categories().length }}</span>
        </button>

        <div class="side-group-label" style="margin-top: 10px">Intelligence</div>
        <a class="sidebar-item" routerLink="/ml">
          <span class="sidebar-item-left"><i class="fa-solid fa-brain"></i> Prédictions IA</span>
          <i class="fa-solid fa-arrow-up-right-from-square side-ext"></i>
        </a>

        <div class="sidebar-footer">
          <button class="sidebar-item" (click)="loadAll()" [disabled]="loading()">
            <span class="sidebar-item-left"><i class="fa-solid fa-rotate"></i> Actualiser</span>
          </button>
        </div>
      </aside>

      <!-- MAIN ADMIN WORKSPACE -->
      <main class="admin-content">
        <header class="ce-card admin-topbar">
          <div>
            <div class="crumb">Administration › {{ sectionLabel() }}</div>
            <h1>{{ sectionLabel() }}</h1>
          </div>

          <div class="ce-search-field admin-search">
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
        </header>

        @if (loading()) {
          <app-page-loader label="Chargement du tableau de bord administrateur..." />
        } @else {
          <!-- ================= 1. OVERVIEW ================= -->
          @if (section() === 'overview') {
            <div class="stats-grid">
              <button type="button" class="stat-card kpi-click" (click)="switchSection('clubs')">
                <div class="stat-label">Clubs Actifs</div>
                <div class="stat-value">{{ activeClubsCount() }}</div>
                <div class="stat-trend">{{ clubs().length }} clubs enregistrés →</div>
              </button>

              <button type="button" class="stat-card kpi-click" (click)="switchSection('events')">
                <div class="stat-label">Événements</div>
                <div class="stat-value">{{ events().length }}</div>
                <div class="stat-trend">{{ publishedEventsCount() }} ouverts / publiés →</div>
              </button>

              <div class="stat-card">
                <div class="stat-label">Inscriptions</div>
                <div class="stat-value">{{ registrations().length }}</div>
                <div class="stat-trend">{{ confirmedRegistrations() }} confirmées</div>
              </div>

              <button type="button" class="stat-card kpi-click" (click)="switchSection('clubs'); clubTab.set('validations')">
                <div class="stat-label">Validations en attente</div>
                <div class="stat-value" [style.color]="pendingValidationsCount() > 0 ? '#fb923c' : '#4ade80'">
                  {{ pendingValidationsCount() }}
                </div>
                <div class="stat-trend" [style.color]="pendingValidationsCount() > 0 ? '#fb923c' : '#4ade80'">
                  {{ pendingValidationsCount() > 0 ? 'Action requise →' : 'Tout est à jour' }}
                </div>
              </button>
            </div>

            <div class="row-charts">
              <section class="ce-card panel">
                <h3>Répartition par catégorie</h3>
                <div class="donut-layout">
                  <div class="donut-ring" [style.background]="donutBackground()">
                    <div class="donut-hole">
                      <strong>{{ events().length }}</strong>
                      <span>Événements</span>
                    </div>
                  </div>
                  <div class="donut-legend">
                    @for (slice of categorySlices(); track slice.label) {
                      <div class="legend-row">
                        <span class="leg-left">
                          <span class="dot" [style.background]="slice.color"></span>
                          {{ slice.label }}
                        </span>
                        <strong>{{ slice.pct }}%</strong>
                      </div>
                    }
                  </div>
                </div>
              </section>

              <section class="ce-card panel">
                <h3>Top inscriptions par événement</h3>
                @if (barStats().length === 0) {
                  <p class="muted">Aucune donnée d'inscription disponible.</p>
                } @else {
                  <div class="bar-chart">
                    @for (b of barStats(); track b.label) {
                      <div class="bar-col">
                        <span class="bar-val">{{ b.count }}</span>
                        <div class="bar-fill" [class.alt]="b.alt" [style.height.%]="b.heightPct"></div>
                        <span class="bar-lbl" [title]="b.label">{{ b.label }}</span>
                      </div>
                    }
                  </div>
                }
              </section>
            </div>

            <div class="row-charts">
              <section class="ce-card panel">
                <div class="panel-head">
                  <h3>File de validation en attente</h3>
                  <button type="button" class="link-btn" (click)="switchSection('clubs')">Voir tout →</button>
                </div>
                @if (pendingValidations().length === 0) {
                  <p class="muted">Aucune demande en attente de validation.</p>
                } @else {
                  @for (vr of pendingValidations().slice(0, 4); track vr.id) {
                    <div class="val-row">
                      <div>
                        <strong>{{ clubName(vr.clubId) }}</strong>
                        <div class="muted">{{ vr.submittedBy }} • {{ clubCategory(vr.clubId) }}</div>
                      </div>
                      <div class="btn-row">
                        <button mat-flat-button class="ce-btn-gradient btn-sm" (click)="approveValidation(vr)">
                          Approuver
                        </button>
                        <button mat-stroked-button class="btn-sm" (click)="rejectValidation(vr)">
                          Rejeter
                        </button>
                      </div>
                    </div>
                  }
                }
              </section>

              <section class="ce-card panel">
                <div class="panel-head">
                  <h3>Occupation des salles</h3>
                  <button type="button" class="link-btn" (click)="switchSection('venues')">Gérer →</button>
                </div>
                <div class="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Salle</th>
                        <th>Événement</th>
                        <th>Taux</th>
                        <th>Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (row of venueRows().slice(0, 5); track row.id) {
                        <tr>
                          <td><strong>{{ row.name }}</strong></td>
                          <td class="muted">{{ row.eventLabel }}</td>
                          <td>{{ row.occupancy }}</td>
                          <td><app-status-badge [status]="row.status" /></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          }

          <!-- ================= 2. CLUBS & VALIDATIONS ================= -->
          @if (section() === 'clubs') {
            <div class="ce-chips-row">
              <button type="button" class="ce-chip" [class.active]="clubTab() === 'validations'" (click)="clubTab.set('validations')">
                Demandes ({{ validations().length }})
              </button>
              <button type="button" class="ce-chip" [class.active]="clubTab() === 'all'" (click)="clubTab.set('all')">
                Tous les clubs ({{ clubs().length }})
              </button>

              @if (clubTab() === 'all') {
                <span class="chip-sep">|</span>
                <button type="button" class="ce-chip" [class.active]="clubStatusFilter() === ''" (click)="clubStatusFilter.set('')">Tous statuts</button>
                <button type="button" class="ce-chip" [class.active]="clubStatusFilter() === 'ACTIVE'" (click)="clubStatusFilter.set('ACTIVE')">Actifs</button>
                <button type="button" class="ce-chip" [class.active]="clubStatusFilter() === 'PENDING'" (click)="clubStatusFilter.set('PENDING')">En attente</button>
                <button type="button" class="ce-chip" [class.active]="clubStatusFilter() === 'SUSPENDED'" (click)="clubStatusFilter.set('SUSPENDED')">Suspendus</button>
              }
            </div>

            @if (clubTab() === 'validations') {
              <section class="ce-card panel">
                <h3>Demandes de validation des clubs</h3>
                @if (orderedValidations().length === 0) {
                  <p class="muted">Aucune demande trouvée.</p>
                } @else {
                  @for (vr of orderedValidations(); track vr.id) {
                    <div class="val-row">
                      <div>
                        <strong>{{ clubName(vr.clubId) }}</strong>
                        <span class="tag-mini">{{ clubCategory(vr.clubId) }}</span>
                        <div class="muted">Soumis par {{ vr.submittedBy }} • {{ vr.comment || 'En attente de décision' }}</div>
                      </div>
                      <div class="btn-row">
                        <app-status-badge [status]="vr.decision || 'PENDING'" />
                        @if (vr.decision === 'PENDING' && vr.id) {
                          <button mat-flat-button class="ce-btn-gradient btn-sm" (click)="approveValidation(vr)">Approuver</button>
                          <button mat-stroked-button class="btn-sm" (click)="rejectValidation(vr)">Rejeter</button>
                        }
                      </div>
                    </div>
                  }
                }
              </section>
            } @else {
              <section class="ce-card panel">
                <h3>Annuaire administratif des clubs ({{ filteredClubs().length }})</h3>
                <div class="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Club</th>
                        <th>Catégorie</th>
                        <th>Responsable</th>
                        <th>Statut</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (c of filteredClubs(); track c.id) {
                        <tr>
                          <td><strong>{{ c.nom }}</strong></td>
                          <td><span class="tag-mini">{{ c.category }}</span></td>
                          <td class="muted">{{ c.responsable }}</td>
                          <td><app-status-badge [status]="c.status || 'ACTIVE'" /></td>
                          <td class="btn-row">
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
              </section>
            }
          }

          <!-- ================= 3. EVENTS MANAGEMENT ================= -->
          @if (section() === 'events') {
            <div class="ce-chips-row">
              <button type="button" class="ce-chip" [class.active]="eventStatusFilter() === ''" (click)="eventStatusFilter.set('')">
                Tous ({{ events().length }})
              </button>
              <button type="button" class="ce-chip" [class.active]="eventStatusFilter() === 'OPEN'" (click)="eventStatusFilter.set('OPEN')">
                Ouverts / Publiés
              </button>
              <button type="button" class="ce-chip" [class.active]="eventStatusFilter() === 'CANCELLED'" (click)="eventStatusFilter.set('CANCELLED')">
                Annulés
              </button>
            </div>

            <section class="ce-card panel">
              <h3>Supervision des événements ({{ filteredEvents().length }})</h3>
              @if (filteredEvents().length === 0) {
                <p class="muted">Aucun événement correspondant.</p>
              } @else {
                <div class="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Événement</th>
                        <th>Date</th>
                        <th>Lieu &amp; Club</th>
                        <th>Inscrits</th>
                        <th>Statut</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (ev of filteredEvents(); track ev.id) {
                        <tr>
                          <td>
                            <strong>{{ ev.nom }}</strong>
                            <div class="muted">{{ categoryLabel(ev.categoryId) }}</div>
                          </td>
                          <td>{{ ev.date }}</td>
                          <td>
                            <div>{{ ev.lieu }}</div>
                            <div class="muted">{{ clubName(ev.clubId) }}</div>
                          </td>
                          <td>{{ confirmedEventCount(ev.id) }} / {{ ev.maxParticipants ?? '∞' }}</td>
                          <td><app-status-badge [status]="ev.statut || 'OUVERT'" /></td>
                          <td class="btn-row">
                            <a mat-stroked-button class="btn-sm" [routerLink]="['/events', ev.id]">Voir</a>
                            @if (ev.statut !== 'PUBLISHED' && ev.statut !== 'OPEN' && ev.id) {
                              <button mat-flat-button class="ce-btn-gradient btn-sm" (click)="publishEvent(ev.id)">Publier</button>
                            }
                            @if (ev.statut !== 'CANCELLED' && ev.id) {
                              <button mat-stroked-button color="warn" class="btn-sm" (click)="cancelEvent(ev.id)">Annuler</button>
                            }
                            @if (ev.id) {
                              <button mat-stroked-button color="warn" class="btn-sm" (click)="deleteEvent(ev.id)" title="Supprimer">
                                <i class="fa-solid fa-trash"></i>
                              </button>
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

          <!-- ================= 4. VENUES & BUILDINGS ================= -->
          @if (section() === 'venues') {
            <div class="ce-chips-row">
              <button type="button" class="ce-chip" [class.active]="venueTab() === 'venues'" (click)="venueTab.set('venues')">
                <i class="fa-solid fa-door-open"></i> Salles ({{ venues().length }})
              </button>
              <button type="button" class="ce-chip" [class.active]="venueTab() === 'buildings'" (click)="venueTab.set('buildings')">
                <i class="fa-solid fa-building"></i> Bâtiments ({{ buildings().length }})
              </button>
            </div>

            @if (venueTab() === 'venues') {
              <div class="split-crud">
                <section class="ce-card panel">
                  <h3>{{ editingVenueId() ? 'Modifier la salle' : 'Nouvelle salle' }}</h3>
                  <form [formGroup]="venueForm" (ngSubmit)="saveVenue()" class="stack-form">
                    <div class="ce-filter-field">
                      <label for="vName">Nom de la salle</label>
                      <input id="vName" class="ce-glass-input" formControlName="name" placeholder="Ex : Amphi A" />
                    </div>
                    <div class="form-grid-2">
                      <div class="ce-filter-field">
                        <label for="vType">Type</label>
                        <select id="vType" class="ce-glass-select" formControlName="type">
                          <option value="AMPHI">AMPHI</option>
                          <option value="SALLE">SALLE</option>
                          <option value="LABO">LABO</option>
                          <option value="TERRAIN">TERRAIN</option>
                        </select>
                      </div>
                      <div class="ce-filter-field">
                        <label for="vCap">Capacité</label>
                        <input id="vCap" type="number" class="ce-glass-input" formControlName="capacity" />
                      </div>
                    </div>
                    <div class="form-grid-2">
                      <div class="ce-filter-field">
                        <label for="vStatus">Statut</label>
                        <select id="vStatus" class="ce-glass-select" formControlName="status">
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="MAINTENANCE">MAINTENANCE</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                      </div>
                      <div class="ce-filter-field">
                        <label for="vBuilding">Bâtiment</label>
                        <select id="vBuilding" class="ce-glass-select" formControlName="buildingId">
                          @for (b of buildings(); track b.id) {
                            <option [ngValue]="b.id">{{ b.name }}</option>
                          }
                        </select>
                      </div>
                    </div>
                    <div class="btn-row">
                      <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="venueForm.invalid">
                        {{ editingVenueId() ? 'Mettre à jour' : 'Ajouter la salle' }}
                      </button>
                      @if (editingVenueId()) {
                        <button mat-stroked-button type="button" (click)="cancelEditVenue()">Annuler</button>
                      }
                    </div>
                  </form>
                </section>

                <section class="ce-card panel">
                  <h3>Liste des salles ({{ filteredVenues().length }})</h3>
                  <div class="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Nom</th>
                          <th>Bâtiment</th>
                          <th>Type / Capacité</th>
                          <th>Statut</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (v of filteredVenues(); track v.id) {
                          <tr>
                            <td><strong>{{ v.name }}</strong></td>
                            <td class="muted">{{ buildingName(v.buildingId) }}</td>
                            <td>{{ v.type }} • {{ v.capacity }} pl.</td>
                            <td><app-status-badge [status]="v.status || 'ACTIVE'" /></td>
                            <td class="btn-row">
                              <button type="button" class="icon-act" (click)="editVenue(v)" aria-label="Modifier"><i class="fa-solid fa-pen"></i></button>
                              <button type="button" class="icon-act danger" (click)="deleteVenue(v.id!)" aria-label="Supprimer"><i class="fa-solid fa-trash"></i></button>
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            } @else {
              <div class="split-crud">
                <section class="ce-card panel">
                  <h3>{{ editingBuildingId() ? 'Modifier le bâtiment' : 'Nouveau bâtiment' }}</h3>
                  <form [formGroup]="buildingForm" (ngSubmit)="saveBuilding()" class="stack-form">
                    <div class="ce-filter-field">
                      <label for="bName">Nom du bâtiment</label>
                      <input id="bName" class="ce-glass-input" formControlName="name" placeholder="Ex : Bloc A" />
                    </div>
                    <div class="ce-filter-field">
                      <label for="bAddr">Adresse</label>
                      <input id="bAddr" class="ce-glass-input" formControlName="address" placeholder="Avenue du Campus" />
                    </div>
                    <div class="ce-filter-field">
                      <label for="bFloors">Nombre d'étages</label>
                      <input id="bFloors" type="number" class="ce-glass-input" formControlName="floors" />
                    </div>
                    <div class="btn-row">
                      <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="buildingForm.invalid">
                        {{ editingBuildingId() ? 'Mettre à jour' : 'Ajouter le bâtiment' }}
                      </button>
                      @if (editingBuildingId()) {
                        <button mat-stroked-button type="button" (click)="cancelEditBuilding()">Annuler</button>
                      }
                    </div>
                  </form>
                </section>

                <section class="ce-card panel">
                  <h3>Liste des bâtiments ({{ filteredBuildings().length }})</h3>
                  <div class="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Bâtiment</th>
                          <th>Adresse</th>
                          <th>Étages</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (b of filteredBuildings(); track b.id) {
                          <tr>
                            <td><strong>{{ b.name }}</strong></td>
                            <td class="muted">{{ b.address }}</td>
                            <td>{{ b.floors }}</td>
                            <td class="btn-row">
                              <button type="button" class="icon-act" (click)="editBuilding(b)" aria-label="Modifier"><i class="fa-solid fa-pen"></i></button>
                              <button type="button" class="icon-act danger" (click)="deleteBuilding(b.id!)" aria-label="Supprimer"><i class="fa-solid fa-trash"></i></button>
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            }
          }

          <!-- ================= 5. CATEGORIES ================= -->
          @if (section() === 'categories') {
            <div class="split-crud">
              <section class="ce-card panel">
                <h3>{{ editingCategoryId() ? 'Modifier la catégorie' : 'Nouvelle catégorie' }}</h3>
                <form [formGroup]="categoryForm" (ngSubmit)="saveCategory()" class="stack-form">
                  <div class="ce-filter-field">
                    <label for="catLabel">Libellé</label>
                    <input id="catLabel" class="ce-glass-input" formControlName="label" placeholder="Ex : Hackathon &amp; Tech" />
                  </div>
                  <div class="btn-row">
                    <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="categoryForm.invalid">
                      {{ editingCategoryId() ? 'Mettre à jour' : 'Créer la catégorie' }}
                    </button>
                    @if (editingCategoryId()) {
                      <button mat-stroked-button type="button" (click)="cancelEditCategory()">Annuler</button>
                    }
                  </div>
                </form>
              </section>

              <section class="ce-card panel">
                <h3>Catégories existantes ({{ filteredCategories().length }})</h3>
                <div class="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Libellé</th>
                        <th>Événements associés</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (cat of filteredCategories(); track cat.id) {
                        <tr>
                          <td><strong>{{ cat.label }}</strong></td>
                          <td class="muted">{{ countEventsInCategory(cat.id) }} événement(s)</td>
                          <td class="btn-row">
                            <button type="button" class="icon-act" (click)="editCategory(cat)" aria-label="Modifier"><i class="fa-solid fa-pen"></i></button>
                            <button type="button" class="icon-act danger" (click)="deleteCategory(cat.id!)" aria-label="Supprimer"><i class="fa-solid fa-trash"></i></button>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          }
        }
      </main>
    </div>
  `,
  styles: [
    `
      .side-group-label { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ce-muted); padding: 4px 12px; }
      .side-num { font-size: 0.72rem; color: var(--ce-muted); font-weight: 700; }
      .side-ext { font-size: 0.72rem; color: var(--ce-muted); }
      .sidebar-footer { margin-top: 18px; padding-top: 12px; border-top: 1px solid var(--ce-border-soft); }
      .admin-content { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
      .admin-topbar { padding: 18px 22px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; }
      .crumb { font-size: 0.76rem; color: #c084fc; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; margin-bottom: 2px; }
      .admin-topbar h1 { margin: 0; font-size: 1.45rem; font-weight: 800; color: #ffffff; }
      .admin-search { max-width: 340px; }
      .kpi-click { text-align: left; font-family: inherit; cursor: pointer; transition: transform 0.18s ease, border-color 0.18s ease; }
      .kpi-click:hover { transform: translateY(-2px); border-color: var(--ce-border-glow); }
      .panel { padding: 20px 22px; }
      .panel h3 { margin: 0 0 14px; font-size: 1.04rem; font-weight: 700; color: #ffffff; }
      .panel-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
      .panel-head h3 { margin: 0; }
      .link-btn { background: transparent; border: none; color: #c084fc; font-weight: 600; font-size: 0.84rem; cursor: pointer; font-family: inherit; }
      .val-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 11px 0; border-bottom: 1px solid var(--ce-border-soft); }
      .val-row:last-child { border-bottom: none; }
      .tag-mini { display: inline-block; margin-left: 6px; padding: 2px 8px; border-radius: 999px; font-size: 0.7rem; font-weight: 700; background: rgba(168, 85, 247, 0.2); color: #e9d5ff; }
      .chip-sep { color: rgba(255, 255, 255, 0.18); margin: 0 4px; }
      .btn-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .btn-sm { height: 32px !important; padding: 0 12px !important; font-size: 0.8rem !important; border-radius: 8px !important; }
      .row-charts { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 18px; }
      .split-crud { display: grid; grid-template-columns: 0.85fr 1.15fr; gap: 18px; align-items: start; }
      .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .stack-form { display: flex; flex-direction: column; gap: 4px; }
      .icon-act { width: 32px; height: 32px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.05); color: #c084fc; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
      .icon-act.danger { color: #f87171; }
      .icon-act:hover { background: rgba(255, 255, 255, 0.12); }
      .donut-layout { display: flex; align-items: center; gap: 26px; flex-wrap: wrap; }
      .donut-ring { width: 142px; height: 142px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .donut-hole { width: 88px; height: 88px; border-radius: 50%; background: #131a2e; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 1px solid var(--ce-border); }
      .donut-hole strong { font-size: 1.4rem; line-height: 1.1; color: #ffffff; }
      .donut-hole span { font-size: 0.72rem; color: var(--ce-muted); }
      .donut-legend { flex: 1; min-width: 150px; display: flex; flex-direction: column; gap: 8px; }
      .legend-row { display: flex; justify-content: space-between; align-items: center; font-size: 0.86rem; }
      .leg-left { display: inline-flex; align-items: center; gap: 8px; }
      .dot { width: 10px; height: 10px; border-radius: 50%; }
      .bar-chart { height: 165px; display: flex; align-items: flex-end; gap: 14px; padding-top: 18px; border-bottom: 1px solid var(--ce-border); }
      .bar-col { flex: 1; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; min-width: 36px; }
      .bar-val { font-size: 0.76rem; font-weight: 700; color: var(--ce-ink-soft); }
      .bar-fill { width: 100%; max-width: 44px; min-height: 10px; border-radius: 8px 8px 0 0; background: linear-gradient(180deg, #f97316 0%, #c026d3 100%); }
      .bar-fill.alt { background: linear-gradient(180deg, #60a5fa 0%, #7c3aed 100%); }
      .bar-lbl { font-size: 0.74rem; color: var(--ce-muted); max-width: 72px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-top: 4px; }
      .muted { font-size: 0.82rem; color: var(--ce-muted); }
      @media (max-width: 960px) { .split-crud, .form-grid-2 { grid-template-columns: 1fr; } }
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
  readonly clubTab = signal<'validations' | 'all'>('validations');
  readonly venueTab = signal<'venues' | 'buildings'>('venues');
  readonly clubStatusFilter = signal('');
  readonly eventStatusFilter = signal('');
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

  readonly activeClubsCount = computed(
    () => this.clubs().filter((c) => c.status === 'ACTIVE').length
  );
  readonly publishedEventsCount = computed(
    () => this.events().filter((e) => e.statut !== 'CANCELLED').length
  );
  readonly pendingValidations = computed(
    () => this.validations().filter((v) => v.decision === 'PENDING')
  );
  readonly pendingValidationsCount = computed(() => this.pendingValidations().length);
  readonly confirmedRegistrations = computed(
    () => this.registrations().filter((r) => r.status === 'CONFIRMED').length
  );

  readonly orderedValidations = computed(() => {
    const q = this.search().trim().toLowerCase();
    const list = this.validations().filter((v) => {
      if (!q) return true;
      return (
        this.clubName(v.clubId).toLowerCase().includes(q) ||
        (v.submittedBy ?? '').toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const aP = a.decision === 'PENDING' ? 0 : 1;
      const bP = b.decision === 'PENDING' ? 0 : 1;
      return aP - bP;
    });
  });

  readonly filteredClubs = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.clubStatusFilter();
    return this.clubs().filter((c) => {
      const matchText =
        !q || c.nom.toLowerCase().includes(q) || c.responsable.toLowerCase().includes(q);
      const matchSt = !st || c.status === st;
      return matchText && matchSt;
    });
  });

  readonly filteredEvents = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.eventStatusFilter();
    return this.events().filter((e) => {
      const matchText =
        !q ||
        e.nom.toLowerCase().includes(q) ||
        e.lieu.toLowerCase().includes(q) ||
        this.clubName(e.clubId).toLowerCase().includes(q);
      const matchSt =
        !st || (st === 'CANCELLED' ? e.statut === 'CANCELLED' : e.statut !== 'CANCELLED');
      return matchText && matchSt;
    });
  });

  readonly filteredVenues = computed(() => {
    const q = this.search().trim().toLowerCase();
    return !q
      ? this.venues()
      : this.venues().filter(
          (v) =>
            v.name.toLowerCase().includes(q) ||
            this.buildingName(v.buildingId).toLowerCase().includes(q)
        );
  });

  readonly filteredBuildings = computed(() => {
    const q = this.search().trim().toLowerCase();
    return !q
      ? this.buildings()
      : this.buildings().filter(
          (b) => b.name.toLowerCase().includes(q) || b.address.toLowerCase().includes(q)
        );
  });

  readonly filteredCategories = computed(() => {
    const q = this.search().trim().toLowerCase();
    return !q
      ? this.categories()
      : this.categories().filter((c) => c.label.toLowerCase().includes(q));
  });

  readonly categorySlices = computed<CategorySlice[]>(() => {
    const evs = this.events();
    const total = evs.length;
    if (total === 0) {
      return [{ label: 'Aucun événement', count: 0, pct: 100, color: '#64748b' }];
    }
    const counts = new Map<string, number>();
    for (const ev of evs) {
      const lbl = this.categories().find((c) => c.id === ev.categoryId)?.label ?? 'Autre';
      counts.set(lbl, (counts.get(lbl) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([label, count], idx) => ({
      label,
      count,
      pct: Math.round((count / total) * 100),
      color: CHART_COLORS[idx % CHART_COLORS.length],
    }));
  });

  readonly donutBackground = computed(() => {
    const slices = this.categorySlices();
    const total = slices.reduce((acc, s) => acc + s.count, 0);
    if (total === 0) return '#334155';
    let acc = 0;
    const stops = slices.map((s) => {
      const start = (acc / total) * 100;
      acc += s.count;
      const end = (acc / total) * 100;
      return `${s.color} ${start.toFixed(1)}% ${end.toFixed(1)}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  });

  readonly barStats = computed<BarStat[]>(() => {
    const list = this.events().slice(0, 6);
    if (list.length === 0) return [];
    const counts = list.map((ev) => ({
      label: ev.nom,
      count: this.registrations().filter((r) => r.eventId === ev.id && r.status !== 'CANCELLED')
        .length,
    }));
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return counts.map((c, idx) => ({
      label: c.label,
      count: c.count,
      heightPct: Math.max(14, Math.round((c.count / maxCount) * 82)),
      alt: idx % 2 === 1,
    }));
  });

  readonly venueRows = computed(() =>
    this.filteredVenues().map((v) => {
      const bk = this.bookings().find((b) => b.venueId === v.id && b.status === 'CONFIRMED');
      const ev = bk
        ? this.events().find((e) => e.id === bk.eventId)
        : this.events().find((e) => e.venueId === v.id && e.statut !== 'CANCELLED');
      const regCount = ev
        ? this.registrations().filter((r) => r.eventId === ev.id && r.status === 'CONFIRMED').length
        : 0;
      const pct =
        v.capacity > 0 && ev ? `${Math.min(100, Math.round((regCount / v.capacity) * 100))}%` : '—';
      return {
        id: v.id ?? 0,
        name: v.name,
        type: v.type,
        capacity: v.capacity,
        eventLabel: ev
          ? ev.nom
          : v.status === 'MAINTENANCE'
            ? 'Maintenance technique'
            : 'Disponible',
        occupancy: pct,
        status: v.status || 'ACTIVE',
      };
    })
  );

  readonly buildingForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    address: ['', Validators.required],
    floors: [1, [Validators.required, Validators.min(1)]],
  });

  readonly venueForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    type: ['SALLE', Validators.required],
    capacity: [30, [Validators.required, Validators.min(1)]],
    status: ['ACTIVE', Validators.required],
    buildingId: [0, [Validators.required, Validators.min(1)]],
  });

  readonly categoryForm = this.fb.nonNullable.group({
    label: ['', Validators.required],
  });

  ngOnInit(): void {
    this.loadAll();
  }

  switchSection(next: AdminSection): void {
    this.section.set(next);
    this.search.set('');
  }

  sectionLabel(): string {
    const labels: Record<AdminSection, string> = {
      overview: "Vue d'ensemble",
      clubs: 'Clubs & Validations',
      events: 'Événements',
      venues: 'Salles & Bâtiments',
      categories: 'Catégories',
    };
    return labels[this.section()];
  }

  searchPlaceholder(): string {
    const placeholders: Record<AdminSection, string> = {
      overview: 'Rechercher une salle...',
      clubs: 'Rechercher un club ou responsable...',
      events: 'Rechercher un événement, lieu, club...',
      venues: 'Rechercher une salle ou un bâtiment...',
      categories: 'Rechercher une catégorie...',
    };
    return placeholders[this.section()];
  }

  clubName(clubId?: number | null): string {
    if (!clubId) return '—';
    return this.clubs().find((c) => c.id === clubId)?.nom ?? `Club #${clubId}`;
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
    return this.registrations().filter((r) => r.eventId === eventId && r.status === 'CONFIRMED')
      .length;
  }

  countEventsInCategory(catId?: number): number {
    if (!catId) return 0;
    return this.events().filter((e) => e.categoryId === catId).length;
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
        if (res.buildings.length > 0 && res.buildings[0].id && !this.venueForm.value.buildingId) {
          this.venueForm.patchValue({ buildingId: res.buildings[0].id });
        }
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
    this.clubService
      .rejectValidation(vr.id, adminId, 'Demande refusée par administration')
      .subscribe(() => {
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
    this.eventService.deleteEvent(id).subscribe(() => {
      this.notifications.success('Événement supprimé.');
      this.loadAll();
    });
  }

  saveBuilding(): void {
    if (this.buildingForm.invalid) return;
    const val = this.buildingForm.getRawValue();
    const id = this.editingBuildingId();
    const obs = id
      ? this.venueService.updateBuilding(id, val)
      : this.venueService.createBuilding(val);
    obs.subscribe(() => {
      this.notifications.success(id ? 'Bâtiment modifié.' : 'Bâtiment ajouté.');
      this.cancelEditBuilding();
      this.loadAll();
    });
  }

  editBuilding(b: Building): void {
    if (!b.id) return;
    this.editingBuildingId.set(b.id);
    this.buildingForm.patchValue({ name: b.name, address: b.address, floors: b.floors });
  }

  cancelEditBuilding(): void {
    this.editingBuildingId.set(null);
    this.buildingForm.reset({ name: '', address: '', floors: 1 });
  }

  deleteBuilding(id: number): void {
    this.venueService.deleteBuilding(id).subscribe(() => {
      this.notifications.success('Bâtiment supprimé.');
      this.loadAll();
    });
  }

  saveVenue(): void {
    if (this.venueForm.invalid) return;
    const val = this.venueForm.getRawValue();
    const id = this.editingVenueId();
    const obs = id ? this.venueService.updateVenue(id, val) : this.venueService.createVenue(val);
    obs.subscribe(() => {
      this.notifications.success(id ? 'Salle modifiée.' : 'Salle ajoutée.');
      this.cancelEditVenue();
      this.loadAll();
    });
  }

  editVenue(v: Venue): void {
    if (!v.id) return;
    this.editingVenueId.set(v.id);
    this.venueForm.patchValue({
      name: v.name,
      type: v.type,
      capacity: v.capacity,
      status: v.status ?? 'ACTIVE',
      buildingId: v.buildingId,
    });
  }

  cancelEditVenue(): void {
    this.editingVenueId.set(null);
    const defaultBuilding = this.buildings()[0]?.id ?? 0;
    this.venueForm.patchValue({
      name: '',
      type: 'SALLE',
      capacity: 30,
      status: 'ACTIVE',
      buildingId: defaultBuilding,
    });
  }

  deleteVenue(id: number): void {
    this.venueService.deleteVenue(id).subscribe(() => {
      this.notifications.success('Salle supprimée.');
      this.loadAll();
    });
  }

  saveCategory(): void {
    if (this.categoryForm.invalid) return;
    const val = this.categoryForm.getRawValue();
    const id = this.editingCategoryId();
    const obs = id
      ? this.eventService.updateCategory(id, val)
      : this.eventService.createCategory(val);
    obs.subscribe(() => {
      this.notifications.success(id ? 'Catégorie modifiée.' : 'Catégorie créée.');
      this.cancelEditCategory();
      this.loadAll();
    });
  }

  editCategory(cat: Category): void {
    if (!cat.id) return;
    this.editingCategoryId.set(cat.id);
    this.categoryForm.patchValue({ label: cat.label });
  }

  cancelEditCategory(): void {
    this.editingCategoryId.set(null);
    this.categoryForm.reset({ label: '' });
  }

  deleteCategory(id: number): void {
    this.eventService.deleteCategory(id).subscribe(() => {
      this.notifications.success('Catégorie supprimée.');
      this.loadAll();
    });
  }
}
