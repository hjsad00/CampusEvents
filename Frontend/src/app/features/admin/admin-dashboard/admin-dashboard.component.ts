import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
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
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatDividerModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="dashboard-shell">
      <!-- SIDEBAR IDENTIQUE MAQUETTE ADMIN -->
      <aside class="dashboard-sidebar">
        <div class="sidebar-brand">
          <img src="images/campus-logo.jpg" alt="CampusEvents" />
          <div>
            <strong>CAMPUS</strong>
            <div class="sub-logo">EVENTS</div>
          </div>
        </div>

        <button class="sidebar-item" [class.active]="section() === 'overview'" (click)="section.set('overview')">
          <span class="sidebar-item-left"><mat-icon>grid_view</mat-icon> Vue d'ensemble</span>
        </button>
        <button class="sidebar-item" [class.active]="section() === 'clubs'" (click)="section.set('clubs')">
          <span class="sidebar-item-left"><mat-icon>shield</mat-icon> Clubs</span>
          <span class="sidebar-count">{{ pendingValidationsCount() }}</span>
        </button>
        <button class="sidebar-item" [class.active]="section() === 'events'" (click)="section.set('events')">
          <span class="sidebar-item-left"><mat-icon>calendar_today</mat-icon> Événements</span>
        </button>
        <button class="sidebar-item" [class.active]="section() === 'venues'" (click)="section.set('venues')">
          <span class="sidebar-item-left"><mat-icon>apartment</mat-icon> Salles</span>
        </button>
        <button class="sidebar-item" [class.active]="section() === 'categories'" (click)="section.set('categories')">
          <span class="sidebar-item-left"><mat-icon>sell</mat-icon> Catégories</span>
        </button>
        <a class="sidebar-item" routerLink="/ml">
          <span class="sidebar-item-left"><mat-icon>show_chart</mat-icon> IA / Analytics</span>
        </a>

        <div class="sidebar-footer">
          <button class="sidebar-item" (click)="section.set('categories')">
            <span class="sidebar-item-left"><mat-icon>settings</mat-icon> Paramètres</span>
          </button>
          <button class="sidebar-item" (click)="auth.logout()">
            <span class="sidebar-item-left"><mat-icon>logout</mat-icon> Déconnexion</span>
          </button>
        </div>
      </aside>

      <!-- CONTENU PRINCIPAL ADMIN -->
      <main class="admin-content">
        <header class="admin-topbar">
          <div>
            <h1>Tableau de bord Administrateur</h1>
            <div class="crumb">CampusEvents › {{ sectionLabel() }}</div>
          </div>

          <div class="top-search-pill">
            <mat-icon>search</mat-icon>
            <input
              type="text"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
              placeholder="Rechercher un club, un événement, une salle..."
            />
          </div>

          <div class="top-right-meta">
            <span class="pill-chip" title="Notifications"><mat-icon>notifications_none</mat-icon></span>
            <span class="pill-chip"><mat-icon>language</mat-icon> FR</span>
            <div class="admin-profile">
              <span class="avatar-circle">{{ initials() }}</span>
              <div>
                <strong>{{ auth.displayName() }}</strong>
                <small>Administrateur</small>
              </div>
            </div>
          </div>
        </header>

        @if (loading()) {
          <app-page-loader label="Chargement du tableau de bord administrateur..." />
        } @else {
          @if (section() === 'overview') {
            <!-- RANGÉE 1 : 4 KPI + DEMANDES DE VALIDATION -->
            <div class="row-top">
              <div class="kpi-2x2">
                <div class="stat-card">
                  <div class="stat-label">Clubs Actifs</div>
                  <div class="stat-value">{{ activeClubsCount() }}</div>
                  <div class="stat-trend">+{{ clubs().length }} au total</div>
                </div>
                <div class="stat-card">
                  <div class="stat-label">Événements Planifiés</div>
                  <div class="stat-value">{{ events().length }}</div>
                  <div class="stat-trend">+{{ publishedEventsCount() }} ouverts/publiés</div>
                </div>
                <div class="stat-card">
                  <div class="stat-label">Inscriptions</div>
                  <div class="stat-value">{{ registrations().length }}</div>
                  <div class="stat-trend">{{ confirmedRegistrations() }} confirmées</div>
                </div>
                <div class="stat-card">
                  <div class="stat-label">Demandes en attente</div>
                  <div class="stat-value" style="color: #ea580c">{{ pendingValidationsCount() }}</div>
                  <div class="alert-txt">{{ pendingValidationsCount() > 0 ? 'Alerte' : 'À jour' }}</div>
                </div>
              </div>

              <section class="ce-card panel">
                <h3>Demandes de validation de clubs</h3>
                @if (validations().length === 0) {
                  <p class="muted">Aucune demande de validation pour le moment.</p>
                } @else {
                  @for (vr of validations().slice(0, 4); track vr.id) {
                    <div class="val-row">
                      <div>
                        <strong>{{ clubName(vr.clubId) }}</strong>
                        <div class="muted">{{ vr.submittedBy }} • Catégorie : {{ clubCategory(vr.clubId) }}</div>
                      </div>
                      <div class="btn-row">
                        @if (vr.decision === 'PENDING' && vr.id) {
                          <button mat-flat-button class="ce-btn-gradient btn-sm" (click)="approveValidation(vr)">
                            Approuver
                          </button>
                          <button mat-stroked-button class="btn-sm" (click)="rejectValidation(vr)">
                            Rejeter
                          </button>
                        } @else {
                          <app-status-badge [status]="vr.decision || 'APPROVED'" />
                        }
                      </div>
                    </div>
                  }
                }
              </section>
            </div>

            <!-- RANGÉE 2 : DONUT ÉVÉNEMENTS PAR CATÉGORIE + HISTOGRAMME INSCRIPTIONS -->
            <div class="row-charts">
              <section class="ce-card panel">
                <h3>Événements par catégorie</h3>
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
                <h3>Inscriptions par événement</h3>
                <div class="bar-chart">
                  @for (b of barStats(); track b.label) {
                    <div class="bar-col">
                      <span class="bar-val">{{ b.count }}</span>
                      <div
                        class="bar-fill"
                        [class.alt]="b.alt"
                        [style.height.%]="b.heightPct"
                      ></div>
                      <span class="bar-lbl" [title]="b.label">{{ b.label }}</span>
                    </div>
                  }
                </div>
              </section>
            </div>

            <!-- RANGÉE 3 : TABLE OCCUPATION ET ÉTAT DES SALLES -->
            <section class="ce-card panel">
              <h3>Occupation et état des salles</h3>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Salle / Lieu</th>
                      <th>Capacité</th>
                      <th>Événement en cours</th>
                      <th>Taux d'occupation</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of venueRows(); track row.id) {
                      <tr>
                        <td><strong>{{ row.name }}</strong> <span class="muted">({{ row.type }})</span></td>
                        <td>{{ row.capacity }} places</td>
                        <td>{{ row.eventLabel }}</td>
                        <td>{{ row.occupancy }}</td>
                        <td><app-status-badge [status]="row.status" /></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          }

          @if (section() === 'clubs') {
            <div class="two-cols">
              <div class="ce-card panel">
                <h3>Demandes de validation ({{ validations().length }})</h3>
                @for (vr of validations(); track vr.id) {
                  <div class="val-row">
                    <div>
                      <strong>{{ clubName(vr.clubId) }}</strong> — {{ vr.submittedBy }}
                      <div class="muted">{{ vr.comment || 'En attente de décision' }}</div>
                    </div>
                    <div class="btn-row">
                      <app-status-badge [status]="vr.decision || 'PENDING'" />
                      @if (vr.decision === 'PENDING' && vr.id) {
                        <button mat-flat-button class="ce-btn-gradient btn-sm" (click)="approveValidation(vr)">Approuver</button>
                        <button mat-stroked-button color="warn" class="btn-sm" (click)="rejectValidation(vr)">Rejeter</button>
                      }
                    </div>
                  </div>
                }
              </div>

              <div class="ce-card panel">
                <h3>Tous les clubs ({{ filteredClubs().length }})</h3>
                @for (c of filteredClubs(); track c.id) {
                  <div class="val-row">
                    <div>
                      <strong>{{ c.nom }}</strong> ({{ c.category }})
                      <div class="muted">Resp. {{ c.responsable }}</div>
                    </div>
                    <div class="btn-row">
                      <app-status-badge [status]="c.status || 'ACTIVE'" />
                      @if (c.status !== 'ACTIVE' && c.id) {
                        <button mat-button color="primary" (click)="validateClub(c.id)">Valider</button>
                      }
                      @if (c.status !== 'SUSPENDED' && c.id) {
                        <button mat-button color="warn" (click)="suspendClub(c.id)">Suspendre</button>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          @if (section() === 'events') {
            <section class="ce-card panel">
              <h3>Gestion globale des événements ({{ filteredEvents().length }})</h3>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Nom</th>
                      <th>Date</th>
                      <th>Lieu</th>
                      <th>Club</th>
                      <th>Statut</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (ev of filteredEvents(); track ev.id) {
                      <tr>
                        <td><strong>{{ ev.nom }}</strong></td>
                        <td>{{ ev.date }}</td>
                        <td>{{ ev.lieu }}</td>
                        <td>{{ clubName(ev.clubId) }}</td>
                        <td><app-status-badge [status]="ev.statut || 'OUVERT'" /></td>
                        <td class="btn-row">
                          <button mat-button color="primary" (click)="publishEvent(ev.id!)">Publier</button>
                          <button mat-button color="warn" (click)="cancelEvent(ev.id!)">Annuler</button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          }

          @if (section() === 'venues') {
            <div class="two-cols">
              <div class="ce-card panel">
                <h3>Bâtiments ({{ buildings().length }})</h3>
                <form [formGroup]="buildingForm" (ngSubmit)="saveBuilding()" class="stack-form">
                  <mat-form-field appearance="outline">
                    <mat-label>Nom du bâtiment</mat-label>
                    <input matInput formControlName="name" />
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Adresse</mat-label>
                    <input matInput formControlName="address" />
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Étages</mat-label>
                    <input matInput type="number" formControlName="floors" />
                  </mat-form-field>
                  <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="buildingForm.invalid">
                    {{ editingBuildingId() ? 'Mettre à jour' : 'Ajouter bâtiment' }}
                  </button>
                </form>
                <mat-divider style="margin: 14px 0" />
                @for (b of buildings(); track b.id) {
                  <div class="val-row">
                    <span><strong>{{ b.name }}</strong> ({{ b.floors }} étages)</span>
                    <div class="btn-row">
                      <button mat-icon-button color="primary" (click)="editBuilding(b)"><mat-icon>edit</mat-icon></button>
                      <button mat-icon-button color="warn" (click)="deleteBuilding(b.id!)"><mat-icon>delete</mat-icon></button>
                    </div>
                  </div>
                }
              </div>

              <div class="ce-card panel">
                <h3>Salles ({{ filteredVenues().length }})</h3>
                <form [formGroup]="venueForm" (ngSubmit)="saveVenue()" class="stack-form">
                  <mat-form-field appearance="outline">
                    <mat-label>Nom de la salle</mat-label>
                    <input matInput formControlName="name" />
                  </mat-form-field>
                  <div class="form-grid">
                    <mat-form-field appearance="outline">
                      <mat-label>Type</mat-label>
                      <mat-select formControlName="type">
                        <mat-option value="AMPHI">AMPHI</mat-option>
                        <mat-option value="SALLE">SALLE</mat-option>
                        <mat-option value="LABO">LABO</mat-option>
                        <mat-option value="TERRAIN">TERRAIN</mat-option>
                      </mat-select>
                    </mat-form-field>
                    <mat-form-field appearance="outline">
                      <mat-label>Capacité</mat-label>
                      <input matInput type="number" formControlName="capacity" />
                    </mat-form-field>
                  </div>
                  <div class="form-grid">
                    <mat-form-field appearance="outline">
                      <mat-label>Statut</mat-label>
                      <mat-select formControlName="status">
                        <mat-option value="ACTIVE">ACTIVE</mat-option>
                        <mat-option value="MAINTENANCE">MAINTENANCE</mat-option>
                        <mat-option value="CLOSED">CLOSED</mat-option>
                      </mat-select>
                    </mat-form-field>
                    <mat-form-field appearance="outline">
                      <mat-label>Bâtiment</mat-label>
                      <mat-select formControlName="buildingId">
                        @for (b of buildings(); track b.id) {
                          <mat-option [value]="b.id">{{ b.name }}</mat-option>
                        }
                      </mat-select>
                    </mat-form-field>
                  </div>
                  <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="venueForm.invalid">
                    {{ editingVenueId() ? 'Mettre à jour' : 'Ajouter salle' }}
                  </button>
                </form>
                <mat-divider style="margin: 14px 0" />
                @for (v of filteredVenues(); track v.id) {
                  <div class="val-row">
                    <span><strong>{{ v.name }}</strong> ({{ v.type }}, {{ v.capacity }} pl.)</span>
                    <div class="btn-row">
                      <app-status-badge [status]="v.status || 'ACTIVE'" />
                      <button mat-icon-button color="primary" (click)="editVenue(v)"><mat-icon>edit</mat-icon></button>
                      <button mat-icon-button color="warn" (click)="deleteVenue(v.id!)"><mat-icon>delete</mat-icon></button>
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          @if (section() === 'categories') {
            <div class="ce-card panel" style="max-width: 660px">
              <h3>Catégories d'événements</h3>
              <form [formGroup]="categoryForm" (ngSubmit)="saveCategory()" class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Libellé de catégorie</mat-label>
                  <input matInput formControlName="label" />
                </mat-form-field>
                <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="categoryForm.invalid" style="height: 54px">
                  {{ editingCategoryId() ? 'Modifier' : 'Créer' }}
                </button>
              </form>
              @for (cat of categories(); track cat.id) {
                <div class="val-row">
                  <strong>{{ cat.label }}</strong>
                  <div class="btn-row">
                    <button mat-icon-button color="primary" (click)="editCategory(cat)"><mat-icon>edit</mat-icon></button>
                    <button mat-icon-button color="warn" (click)="deleteCategory(cat.id!)"><mat-icon>delete</mat-icon></button>
                  </div>
                </div>
              }
            </div>
          }
        }
      </main>
    </div>
  `,
  styles: [
    `
      .sub-logo { font-size: 0.65rem; letter-spacing: 0.25em; color: #64748b; }
      .sidebar-footer { margin-top: 28px; padding-top: 12px; border-top: 1px solid #f1f5f9; }
      .admin-content { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
      .admin-topbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; }
      .admin-topbar h1 { margin: 0; font-size: 1.5rem; font-weight: 800; color: #0f172a; }
      .crumb { font-size: 0.82rem; color: #64748b; }
      .top-search-pill { flex: 1; min-width: 240px; max-width: 380px; display: flex; align-items: center; gap: 8px; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; padding: 7px 14px; }
      .top-search-pill input { border: none; outline: none; width: 100%; font-size: 0.9rem; background: transparent; }
      .top-right-meta { display: flex; align-items: center; gap: 10px; }
      .pill-chip { display: inline-flex; align-items: center; gap: 4px; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; padding: 6px 10px; font-size: 0.8rem; font-weight: 600; }
      .admin-profile { display: flex; align-items: center; gap: 8px; }
      .admin-profile strong, .admin-profile small { display: block; line-height: 1.15; }
      .admin-profile small { color: #64748b; font-size: 0.76rem; }
      .avatar-circle { width: 34px; height: 34px; border-radius: 50%; background: var(--ce-gradient); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.8rem; }
      .row-top { display: grid; grid-template-columns: 0.95fr 1.25fr; gap: 20px; }
      .kpi-2x2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
      .alert-txt { font-size: 0.8rem; font-weight: 600; color: #ea580c; margin-top: 6px; }
      .panel { padding: 20px 22px; }
      .panel h3 { margin: 0 0 14px; font-size: 1.06rem; font-weight: 700; }
      .val-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding: 10px 0; border-bottom: 1px solid #f1f5f9; }
      .val-row:last-child { border-bottom: none; }
      .btn-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .btn-sm { height: 32px; font-size: 0.82rem; border-radius: 8px !important; }
      .row-charts, .two-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px; }
      .donut-layout { display: flex; align-items: center; gap: 28px; flex-wrap: wrap; }
      .donut-ring { width: 148px; height: 148px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .donut-hole { width: 92px; height: 92px; border-radius: 50%; background: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08); }
      .donut-hole strong { font-size: 1.45rem; line-height: 1.1; }
      .donut-hole span { font-size: 0.72rem; color: #64748b; }
      .donut-legend { flex: 1; min-width: 150px; display: flex; flex-direction: column; gap: 8px; }
      .legend-row { display: flex; justify-content: space-between; align-items: center; font-size: 0.88rem; }
      .leg-left { display: inline-flex; align-items: center; gap: 8px; }
      .dot { width: 10px; height: 10px; border-radius: 50%; }
      .bar-chart { height: 165px; display: flex; align-items: flex-end; gap: 14px; padding-top: 18px; border-bottom: 1px solid #e2e8f0; }
      .bar-col { flex: 1; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; min-width: 36px; }
      .bar-val { font-size: 0.76rem; font-weight: 700; color: #334155; }
      .bar-fill { width: 100%; max-width: 44px; min-height: 10px; border-radius: 8px 8px 0 0; background: linear-gradient(180deg, #f7941d 0%, #c21875 100%); }
      .bar-fill.alt { background: linear-gradient(180deg, #3b82f6 0%, #7c3aed 100%); }
      .bar-lbl { font-size: 0.75rem; color: #64748b; max-width: 72px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-top: 4px; }
      .table-wrap { overflow-x: auto; }
      table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
      th, td { text-align: left; padding: 11px 10px; border-bottom: 1px solid #f1f5f9; }
      th { color: #64748b; font-size: 0.8rem; background: #f8fafc; }
      .stack-form { display: flex; flex-direction: column; gap: 10px; }
      .muted { font-size: 0.82rem; color: #64748b; }
      @media (max-width: 1020px) {
        .row-top { grid-template-columns: 1fr; }
      }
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
  readonly pendingValidationsCount = computed(
    () => this.validations().filter((v) => v.decision === 'PENDING').length
  );
  readonly confirmedRegistrations = computed(
    () => this.registrations().filter((r) => r.status === 'CONFIRMED').length
  );

  readonly filteredClubs = computed(() => {
    const q = this.search().trim().toLowerCase();
    return !q
      ? this.clubs()
      : this.clubs().filter((c) => c.nom.toLowerCase().includes(q) || c.responsable.toLowerCase().includes(q));
  });

  readonly filteredEvents = computed(() => {
    const q = this.search().trim().toLowerCase();
    return !q
      ? this.events()
      : this.events().filter((e) => e.nom.toLowerCase().includes(q) || e.lieu.toLowerCase().includes(q));
  });

  readonly filteredVenues = computed(() => {
    const q = this.search().trim().toLowerCase();
    return !q ? this.venues() : this.venues().filter((v) => v.name.toLowerCase().includes(q));
  });

  readonly categorySlices = computed<CategorySlice[]>(() => {
    const evs = this.events();
    const total = evs.length;
    if (total === 0) {
      return [{ label: 'Aucun événement', count: 0, pct: 100, color: '#cbd5e1' }];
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
    if (total === 0) return '#e2e8f0';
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
      count: this.registrations().filter((r) => r.eventId === ev.id && r.status !== 'CANCELLED').length,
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
      const pct = v.capacity > 0 && ev ? `${Math.min(100, Math.round((regCount / v.capacity) * 100))}%` : '—';
      return {
        id: v.id ?? 0,
        name: v.name,
        type: v.type,
        capacity: v.capacity,
        eventLabel: ev ? ev.nom : v.status === 'MAINTENANCE' ? 'Maintenance technique' : 'Disponible',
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

  initials(): string {
    const n = this.auth.displayName().trim();
    return n ? n.slice(0, 2).toUpperCase() : 'AD';
  }

  sectionLabel(): string {
    const labels: Record<AdminSection, string> = {
      overview: 'Dashboard',
      clubs: 'Clubs & Validations',
      events: 'Événements',
      venues: 'Bâtiments & Salles',
      categories: 'Catégories',
    };
    return labels[this.section()];
  }

  clubName(clubId?: number | null): string {
    if (!clubId) return '—';
    return this.clubs().find((c) => c.id === clubId)?.nom ?? `Club #${clubId}`;
  }

  clubCategory(clubId: number): string {
    return this.clubs().find((c) => c.id === clubId)?.category ?? 'TECH';
  }

  private loadAll(): void {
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
        if (res.buildings.length > 0 && res.buildings[0].id) {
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
    this.clubService.approveValidation(vr.id, adminId).subscribe(() => {
      this.clubService.validateClub(vr.clubId).pipe(catchError(() => of(null))).subscribe();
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

  saveBuilding(): void {
    if (this.buildingForm.invalid) return;
    const val = this.buildingForm.getRawValue();
    const id = this.editingBuildingId();
    const obs = id ? this.venueService.updateBuilding(id, val) : this.venueService.createBuilding(val);
    obs.subscribe(() => {
      this.notifications.success(id ? 'Bâtiment modifié.' : 'Bâtiment ajouté.');
      this.editingBuildingId.set(null);
      this.buildingForm.reset({ name: '', address: '', floors: 1 });
      this.loadAll();
    });
  }

  editBuilding(b: Building): void {
    if (!b.id) return;
    this.editingBuildingId.set(b.id);
    this.buildingForm.patchValue({ name: b.name, address: b.address, floors: b.floors });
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
      this.editingVenueId.set(null);
      this.venueForm.patchValue({ name: '', type: 'SALLE', capacity: 30, status: 'ACTIVE' });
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
    const obs = id ? this.eventService.updateCategory(id, val) : this.eventService.createCategory(val);
    obs.subscribe(() => {
      this.notifications.success(id ? 'Catégorie modifiée.' : 'Catégorie créée.');
      this.editingCategoryId.set(null);
      this.categoryForm.reset({ label: '' });
      this.loadAll();
    });
  }

  editCategory(cat: Category): void {
    if (!cat.id) return;
    this.editingCategoryId.set(cat.id);
    this.categoryForm.patchValue({ label: cat.label });
  }

  deleteCategory(id: number): void {
    this.eventService.deleteCategory(id).subscribe(() => {
      this.notifications.success('Catégorie supprimée.');
      this.loadAll();
    });
  }
}
