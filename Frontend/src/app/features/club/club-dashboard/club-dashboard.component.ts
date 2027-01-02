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
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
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

type ClubSection = 'overview' | 'clubs' | 'events' | 'bookings' | 'scanner';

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
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDividerModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="dashboard-shell">
      <aside class="dashboard-sidebar">
        <div class="sidebar-brand">
          <img src="images/campus-logo.png" alt="Logo" />
          <div>
            <strong>CAMPUS</strong>
            <div class="sub-logo">EVENTS</div>
          </div>
        </div>

        <button class="sidebar-item" [class.active]="section() === 'overview'" (click)="section.set('overview')">
          <span class="sidebar-item-left"><i class="fa-solid fa-house"></i> Tableau de bord</span>
        </button>
        <button class="sidebar-item" [class.active]="section() === 'events'" (click)="section.set('events')">
          <span class="sidebar-item-left"><i class="fa-solid fa-calendar-days"></i> Mes événements</span>
          <span class="sidebar-count">{{ events().length }}</span>
        </button>
        <button class="sidebar-item" [class.active]="section() === 'clubs'" (click)="section.set('clubs')">
          <span class="sidebar-item-left"><i class="fa-solid fa-users"></i> Membres & Clubs</span>
          <span class="sidebar-count">{{ clubs().length }}</span>
        </button>
        <button class="sidebar-item" [class.active]="section() === 'bookings'" (click)="section.set('bookings')">
          <span class="sidebar-item-left"><i class="fa-solid fa-door-open"></i> Salles réservées</span>
        </button>
        <button class="sidebar-item" [class.active]="section() === 'scanner'" (click)="section.set('scanner')">
          <span class="sidebar-item-left"><i class="fa-solid fa-ticket"></i> Billetterie & Scan</span>
        </button>

        <div class="sidebar-bottom">
          <div class="club-user-box">
            <span class="avatar-circle">{{ initials() }}</span>
            <div>
              <strong>{{ clubs()[0]?.nom || 'Mon Club' }}</strong>
              <small>{{ auth.displayName() }}</small>
            </div>
          </div>
        </div>
      </aside>

      <main class="dash-main">
        <div class="club-topbar">
          <div class="breadcrumb-sm">Club Manager › {{ sectionTitle() }}</div>
          <div class="top-search-pill">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
              placeholder="Rechercher un événement, membre..."
            />
          </div>
          <div class="admin-profile">
            <span class="avatar-circle">{{ initials() }}</span>
            <div>
              <strong>{{ auth.displayName() }}</strong>
              <small>Responsable</small>
            </div>
          </div>
        </div>

        <div class="dash-top">
          <h1>Bonjour, {{ auth.displayName() }} <i class="fa-solid fa-hand-sparkles" style="color: #fbbf24"></i></h1>
          <button mat-flat-button class="ce-btn-gradient" (click)="section.set('events')">
            + Créer un événement
          </button>
        </div>

        @if (loading()) {
          <app-page-loader label="Chargement de l'espace club..." />
        } @else {
          @if (section() === 'overview') {
            <div class="stats-grid">
              <div class="stat-card kpi-flex">
                <div>
                  <div class="stat-label">Inscriptions</div>
                  <div class="stat-value">{{ totalRegistrations() }}</div>
                  <div class="stat-trend">↗ Confirmées : {{ confirmedRegistrations() }}</div>
                </div>
                <svg class="spark" viewBox="0 0 70 32" aria-hidden="true">
                  <path d="M2 26 Q 18 14, 34 18 T 68 6" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round" />
                </svg>
              </div>
              <div class="stat-card">
                <div class="stat-label">Événements actifs</div>
                <div class="stat-value">{{ activeEventsCount() }}</div>
                <div class="stat-trend">Sur {{ events().length }} créés</div>
              </div>
              <div class="stat-card kpi-flex">
                <div>
                  <div class="stat-label">Taux de remplissage</div>
                  <div class="stat-value">{{ avgFillRate() }} %</div>
                </div>
                <div class="donut-mini" [style.--pct]="avgFillRate()"></div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Note moyenne</div>
                <div class="stat-value">{{ avgFeedbackScore() }} <small style="font-size: 1rem">/ 5</small></div>
                <div class="stars-row">
                  <i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i>
                  <span class="muted">({{ feedbacks().length }} avis)</span>
                </div>
              </div>
            </div>

            <div class="overview-grid">
              <div class="ce-card panel">
                <div class="panel-head">
                  <h3>Évolution des inscriptions par événement</h3>
                  <span class="pill-tag">Temps réel</span>
                </div>
                <svg class="area-svg" viewBox="0 0 460 155" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="clubGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stop-color="#f7941d" />
                      <stop offset="55%" stop-color="#c21875" />
                      <stop offset="100%" stop-color="#2563eb" />
                    </linearGradient>
                    <linearGradient id="clubFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="rgba(194, 24, 117, 0.25)" />
                      <stop offset="100%" stop-color="rgba(194, 24, 117, 0)" />
                    </linearGradient>
                  </defs>
                  <path [attr.d]="curveFillPath()" fill="url(#clubFill)" />
                  <path [attr.d]="curveLinePath()" fill="none" stroke="url(#clubGrad)" stroke-width="3.5" stroke-linecap="round" />
                </svg>
                <div class="curve-labels">
                  @for (ev of events().slice(0, 5); track ev.id) {
                    <span>{{ ev.nom }}</span>
                  }
                </div>
              </div>

              <div class="ce-card scanner-cta">
                <div class="qr-grad-icon"><i class="fa-solid fa-qrcode"></i></div>
                <h3>Scanner un billet • Entrée rapide</h3>
                <p>Validez les codes billets (<code>TKT-...</code>) ou payloads QR à l'entrée.</p>
                <button mat-flat-button class="ce-btn-gradient" (click)="section.set('scanner')">
                  Lancer le scanner
                </button>
                <div class="muted">{{ usedTicketsCount() }} billet(s) déjà validé(s)</div>
              </div>
            </div>

            <div class="ce-card panel" style="margin-top: 20px">
              <div class="panel-head">
                <h3>Événements à venir</h3>
                <button mat-button (click)="section.set('events')">Voir tout →</button>
              </div>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Événement</th>
                      <th>Date</th>
                      <th>Lieu</th>
                      <th>Inscriptions</th>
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
                        <td>{{ eventRegCount(ev.id) }} / {{ ev.maxParticipants ?? '∞' }} places</td>
                        <td><app-status-badge [status]="ev.statut || 'OUVERT'" /></td>
                        <td class="btn-row">
                          <button mat-icon-button class="ce-fa-icon-btn" color="primary" (click)="section.set('events'); editEvent(ev)"><i class="fa-solid fa-pen"></i></button>
                          <button mat-stroked-button (click)="section.set('events'); loadRegistrations(ev.id!)">Inscrits</button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          }

          @if (section() === 'clubs') {
            <div class="two-cols">
              <div class="ce-card panel">
                <h3>{{ editingClubId() ? 'Modifier le club' : 'Créer un club' }}</h3>
                <form [formGroup]="clubForm" (ngSubmit)="saveClub()" class="stack-form">
                  <mat-form-field appearance="outline">
                    <mat-label>Nom du club</mat-label>
                    <input matInput formControlName="nom" />
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Responsable</mat-label>
                    <input matInput formControlName="responsable" />
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Catégorie</mat-label>
                    <mat-select formControlName="category">
                      <mat-option value="TECH">TECH</mat-option>
                      <mat-option value="SPORT">SPORT</mat-option>
                      <mat-option value="CULTURE">CULTURE</mat-option>
                    </mat-select>
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Description</mat-label>
                    <textarea matInput rows="3" formControlName="description"></textarea>
                  </mat-form-field>
                  <div class="btn-row">
                    <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="clubForm.invalid">
                      {{ editingClubId() ? 'Mettre à jour' : 'Créer & soumettre' }}
                    </button>
                    @if (editingClubId()) {
                      <button mat-button type="button" (click)="resetClubForm()">Annuler</button>
                    }
                  </div>
                </form>
              </div>

              <div class="ce-card panel">
                <h3>Liste des clubs ({{ clubs().length }})</h3>
                @for (c of clubs(); track c.id) {
                  <div class="list-row">
                    <div>
                      <strong>{{ c.nom }}</strong> ({{ c.category }})
                      <div class="muted">Resp. {{ c.responsable }}</div>
                    </div>
                    <div class="btn-row">
                      <app-status-badge [status]="c.status || 'ACTIVE'" />
                      <button mat-icon-button class="ce-fa-icon-btn" color="primary" (click)="editClub(c)"><i class="fa-solid fa-pen"></i></button>
                      <button mat-stroked-button (click)="selectClubMembers(c.id!)">Membres</button>
                    </div>
                  </div>
                  <mat-divider />
                }
              </div>
            </div>

            <div class="ce-card panel" style="margin-top: 20px">
              <h3>Gestion des membres @if (selectedClubId()) { (Club #{{ selectedClubId() }}) }</h3>
              <form [formGroup]="memberForm" (ngSubmit)="addMember()" class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Club</mat-label>
                  <mat-select formControlName="clubId" (selectionChange)="selectClubMembers($event.value)">
                    @for (c of clubs(); track c.id) {
                      <mat-option [value]="c.id">{{ c.nom }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Identifiant utilisateur</mat-label>
                  <input matInput formControlName="userId" placeholder="ex: student-3" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Rôle</mat-label>
                  <mat-select formControlName="role">
                    <mat-option value="MEMBER">MEMBER</mat-option>
                    <mat-option value="MANAGER">MANAGER</mat-option>
                  </mat-select>
                </mat-form-field>
                <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="memberForm.invalid" style="height: 54px">
                  Ajouter membre
                </button>
              </form>
              @for (m of memberships(); track m.id) {
                <div class="list-row">
                  <span><strong>{{ m.userId }}</strong> — {{ m.role }}</span>
                  <button mat-icon-button class="ce-fa-icon-btn" color="warn" (click)="deleteMember(m.id!)"><i class="fa-solid fa-trash"></i></button>
                </div>
              }
            </div>
          }

          @if (section() === 'events') {
            <div class="two-cols">
              <div class="ce-card panel">
                <h3>{{ editingEventId() ? 'Modifier un événement' : 'Créer un événement' }}</h3>
                <form [formGroup]="eventForm" (ngSubmit)="saveEvent()" class="stack-form">
                  <mat-form-field appearance="outline">
                    <mat-label>Nom de l'événement</mat-label>
                    <input matInput formControlName="nom" />
                  </mat-form-field>
                  <div class="form-grid">
                    <mat-form-field appearance="outline">
                      <mat-label>Date</mat-label>
                      <input matInput type="date" formControlName="date" />
                    </mat-form-field>
                    <mat-form-field appearance="outline">
                      <mat-label>Capacité max</mat-label>
                      <input matInput type="number" formControlName="maxParticipants" />
                    </mat-form-field>
                  </div>
                  <mat-form-field appearance="outline">
                    <mat-label>Lieu</mat-label>
                    <input matInput formControlName="lieu" />
                  </mat-form-field>
                  <div class="form-grid">
                    <mat-form-field appearance="outline">
                      <mat-label>Club</mat-label>
                      <mat-select formControlName="clubId">
                        @for (c of clubs(); track c.id) {
                          <mat-option [value]="c.id">{{ c.nom }}</mat-option>
                        }
                      </mat-select>
                    </mat-form-field>
                    <mat-form-field appearance="outline">
                      <mat-label>Catégorie</mat-label>
                      <mat-select formControlName="categoryId">
                        @for (cat of categories(); track cat.id) {
                          <mat-option [value]="cat.id">{{ cat.label }}</mat-option>
                        }
                      </mat-select>
                    </mat-form-field>
                  </div>
                  <mat-form-field appearance="outline">
                    <mat-label>Salle associée (optionnel)</mat-label>
                    <mat-select formControlName="venueId">
                      <mat-option [value]="null">Aucune</mat-option>
                      @for (v of venues(); track v.id) {
                        <mat-option [value]="v.id">{{ v.name }} ({{ v.capacity }} pl.)</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Description</mat-label>
                    <textarea matInput rows="2" formControlName="description"></textarea>
                  </mat-form-field>
                  <div class="btn-row">
                    <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="eventForm.invalid">
                      {{ editingEventId() ? 'Mettre à jour' : 'Créer événement' }}
                    </button>
                    @if (editingEventId()) {
                      <button mat-button type="button" (click)="resetEventForm()">Annuler</button>
                    }
                  </div>
                </form>
              </div>

              <div class="ce-card panel">
                <h3>Événements ({{ filteredEvents().length }})</h3>
                @for (ev of filteredEvents(); track ev.id) {
                  <div class="list-row">
                    <div>
                      <strong>{{ ev.nom }}</strong>
                      <div class="muted">{{ ev.date }} • {{ ev.lieu }}</div>
                    </div>
                    <div class="btn-row">
                      <app-status-badge [status]="ev.statut || 'OUVERT'" />
                      <button mat-icon-button class="ce-fa-icon-btn" color="primary" (click)="editEvent(ev)"><i class="fa-solid fa-pen"></i></button>
                      <button mat-button (click)="publishEvent(ev.id!)">Publier</button>
                      <button mat-button color="warn" (click)="cancelEvent(ev.id!)">Annuler</button>
                      <button mat-stroked-button (click)="loadRegistrations(ev.id!)">Inscrits</button>
                    </div>
                  </div>
                  <mat-divider />
                }
              </div>
            </div>

            @if (selectedEventId() !== null) {
              <div class="ce-card panel" style="margin-top: 20px">
                <h3>Inscrits à l'événement #{{ selectedEventId() }}</h3>
                @if (eventRegistrations().length === 0) {
                  <p class="muted">Aucun inscrit pour cet événement.</p>
                } @else {
                  @for (r of eventRegistrations(); track r.id) {
                    <div class="list-row">
                      <span><strong>{{ r.userId }}</strong> @if (r.position) { (Position #{{ r.position }}) }</span>
                      <div class="btn-row">
                        <app-status-badge [status]="r.status || 'CONFIRMED'" />
                        @if (r.status === 'WAITLISTED' && r.id) {
                          <button mat-flat-button class="ce-btn-gradient" (click)="promote(r.id)">Promouvoir</button>
                        }
                      </div>
                    </div>
                    <mat-divider />
                  }
                }
              </div>
            }
          }

          @if (section() === 'bookings') {
            <div class="two-cols">
              <div class="ce-card panel">
                <h3>Nouvelle réservation de salle</h3>
                <form [formGroup]="bookingForm" (ngSubmit)="createBooking()" class="stack-form">
                  <mat-form-field appearance="outline">
                    <mat-label>Bâtiment</mat-label>
                    <mat-select formControlName="buildingId" (selectionChange)="onBuildingChange($event.value)">
                      @for (b of buildings(); track b.id) {
                        <mat-option [value]="b.id">{{ b.name }}</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Salle</mat-label>
                    <mat-select formControlName="venueId">
                      @for (v of filteredVenuesForBooking(); track v.id) {
                        <mat-option [value]="v.id">{{ v.name }} ({{ v.type }}, {{ v.capacity }} pl.)</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                  <div class="form-grid">
                    <mat-form-field appearance="outline">
                      <mat-label>Événement</mat-label>
                      <mat-select formControlName="eventId">
                        @for (ev of events(); track ev.id) {
                          <mat-option [value]="ev.id">{{ ev.nom }}</mat-option>
                        }
                      </mat-select>
                    </mat-form-field>
                    <mat-form-field appearance="outline">
                      <mat-label>Club</mat-label>
                      <mat-select formControlName="clubId">
                        @for (c of clubs(); track c.id) {
                          <mat-option [value]="c.id">{{ c.nom }}</mat-option>
                        }
                      </mat-select>
                    </mat-form-field>
                  </div>
                  <div class="form-grid">
                    <mat-form-field appearance="outline">
                      <mat-label>Début</mat-label>
                      <input matInput type="datetime-local" formControlName="startDate" />
                    </mat-form-field>
                    <mat-form-field appearance="outline">
                      <mat-label>Fin</mat-label>
                      <input matInput type="datetime-local" formControlName="endDate" />
                    </mat-form-field>
                  </div>
                  @if (bookingForm.hasError('dateOrder')) {
                    <p class="err-txt">La date de fin doit être postérieure à la date de début.</p>
                  }
                  <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="bookingForm.invalid">
                    Confirmer la réservation
                  </button>
                </form>
              </div>

              <div class="ce-card panel">
                <h3>Réservations existantes ({{ bookings().length }})</h3>
                @for (bk of bookings(); track bk.id) {
                  <div class="list-row">
                    <div>
                      <strong>{{ venueName(bk.venueId) }}</strong> — Event #{{ bk.eventId }}
                      <div class="muted">{{ bk.startDate | date: 'short' }} → {{ bk.endDate | date: 'short' }}</div>
                    </div>
                    <div class="btn-row">
                      <app-status-badge [status]="bk.status || 'CONFIRMED'" />
                      @if (bk.status === 'CONFIRMED' && bk.id) {
                        <button mat-button color="warn" (click)="releaseBooking(bk.id)">Libérer</button>
                      }
                    </div>
                  </div>
                  <mat-divider />
                }
              </div>
            </div>
          }

          @if (section() === 'scanner') {
            <div class="two-cols">
              <div class="ce-card panel">
                <h3>Scanner ou saisir un billet</h3>
                <p class="muted">Validation par code (TKT-...) ou payload QR (QR:1:TKT-...)</p>
                <div class="stack-form">
                  <mat-form-field appearance="outline">
                    <mat-label>Code billet ou contenu QR</mat-label>
                    <input
                      matInput
                      [ngModel]="ticketSearch()"
                      (ngModelChange)="ticketSearch.set($event)"
                      placeholder="TKT-XXXXXXXX ou QR:1:TKT-..."
                    />
                  </mat-form-field>
                  <button mat-flat-button class="ce-btn-gradient" (click)="validateAndCheckInByCode()">
                    <i class="fa-solid fa-qrcode"></i>
                    Valider & effectuer le check-in
                  </button>

                  @if (scannedTicket(); as st) {
                    <div class="scan-result">
                      <strong>Billet #{{ st.id }} ({{ st.code }})</strong>
                      <app-status-badge [status]="st.status || 'VALID'" />
                    </div>
                  }
                </div>
              </div>

              <div class="ce-card panel">
                <h3>Tous les billets ({{ tickets().length }})</h3>
                @for (t of tickets(); track t.id) {
                  <div class="list-row">
                    <div>
                      <code>{{ t.code }}</code>
                      <div class="muted">{{ t.qrPayload }}</div>
                    </div>
                    <div class="btn-row">
                      <app-status-badge [status]="t.status || 'VALID'" />
                      @if (t.status === 'VALID' && t.id) {
                        <button mat-flat-button class="ce-btn-gradient" (click)="checkInById(t.id)">Check-in</button>
                      }
                    </div>
                  </div>
                  <mat-divider />
                }
              </div>
            </div>
          }
        }
      </main>
    </div>
  `,
  styles: [
    `
      .sub-logo { font-size: 0.65rem; letter-spacing: 0.25em; color: var(--ce-muted); }
      .sidebar-bottom { margin-top: 24px; padding-top: 12px; border-top: 1px solid var(--ce-border-soft); }
      .club-user-box { display: flex; align-items: center; gap: 10px; padding: 6px; }
      .club-user-box strong, .club-user-box small { display: block; font-size: 0.82rem; }
      .club-user-box small { color: var(--ce-muted); font-size: 0.75rem; }
      .club-topbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
      .top-search-pill { flex: 1; min-width: 220px; max-width: 360px; display: flex; align-items: center; gap: 8px; background: var(--ce-surface-soft); border: 1px solid var(--ce-border); border-radius: 999px; padding: 7px 14px; color: var(--ce-muted); }
      .top-search-pill input { border: none; outline: none; width: 100%; font-size: 0.9rem; background: transparent; color: var(--ce-ink); }
      .admin-profile { display: flex; align-items: center; gap: 8px; }
      .admin-profile strong, .admin-profile small { display: block; line-height: 1.15; }
      .admin-profile small { color: var(--ce-muted); font-size: 0.76rem; }
      .avatar-circle { width: 34px; height: 34px; border-radius: 50%; background: var(--ce-gradient); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.8rem; flex-shrink: 0; }
      .dash-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px; margin-bottom: 20px; }
      .dash-top h1 { margin: 0; font-size: 1.7rem; font-weight: 800; color: #ffffff; }
      .breadcrumb-sm { font-size: 0.82rem; color: var(--ce-muted); }
      .kpi-flex { display: flex; justify-content: space-between; align-items: center; }
      .spark { width: 72px; height: 34px; }
      .stars-row { color: #fbbf24; font-size: 0.92rem; margin-top: 6px; }
      .donut-mini { width: 54px; height: 54px; border-radius: 50%; background: conic-gradient(#c084fc calc(var(--pct, 0) * 1%), rgba(255, 255, 255, 0.1) 0); -webkit-mask: radial-gradient(farthest-side, transparent 62%, #000 64%); mask: radial-gradient(farthest-side, transparent 62%, #000 64%); }
      .overview-grid { display: grid; grid-template-columns: 1.5fr 0.9fr; gap: 20px; }
      .panel { padding: 22px; }
      .panel h3 { margin: 0 0 12px; font-size: 1.1rem; color: #ffffff; }
      .panel-head { display: flex; justify-content: space-between; align-items: center; }
      .pill-tag { font-size: 0.76rem; background: var(--ce-surface-soft); border: 1px solid var(--ce-border); padding: 4px 10px; border-radius: 999px; font-weight: 600; color: var(--ce-ink-soft); }
      .area-svg { width: 100%; height: 155px; display: block; }
      .curve-labels { display: flex; justify-content: space-between; gap: 8px; font-size: 0.75rem; color: var(--ce-muted); margin-top: 6px; }
      .curve-labels span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .scanner-cta { padding: 26px 22px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 10px; }
      .qr-grad-icon { width: 64px; height: 64px; border-radius: 18px; background: var(--ce-gradient); color: #ffffff; display: flex; align-items: center; justify-content: center; }
      .qr-grad-icon i { font-size: 30px; }
      .table-wrap { overflow-x: auto; }
      table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
      th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--ce-border-soft); }
      th { color: var(--ce-muted); font-weight: 600; font-size: 0.8rem; background: rgba(255, 255, 255, 0.04); }
      .two-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: 20px; }
      .stack-form { display: flex; flex-direction: column; gap: 10px; }
      .list-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding: 10px 0; }
      .btn-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .muted { font-size: 0.82rem; color: var(--ce-muted); }
      .err-txt { color: #f87171; font-size: 0.85rem; margin: 0; }
      .scan-result { display: flex; align-items: center; justify-content: space-between; padding: 12px; border-radius: 10px; background: var(--ce-surface-soft); border: 1px solid var(--ce-border); }
      @media (max-width: 960px) { .overview-grid { grid-template-columns: 1fr; } }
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
  readonly search = signal('');
  readonly loading = signal(true);
  readonly clubs = signal<Club[]>([]);
  readonly memberships = signal<Membership[]>([]);
  readonly selectedClubId = signal<number | null>(null);
  readonly editingClubId = signal<number | null>(null);

  readonly events = signal<EventModel[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly editingEventId = signal<number | null>(null);
  readonly selectedEventId = signal<number | null>(null);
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

  readonly filteredEvents = computed(() => {
    const q = this.search().trim().toLowerCase();
    return !q ? this.events() : this.events().filter((e) => e.nom.toLowerCase().includes(q) || e.lieu.toLowerCase().includes(q));
  });

  readonly totalRegistrations = computed(() => this.allRegistrations().length);
  readonly confirmedRegistrations = computed(
    () => this.allRegistrations().filter((r) => r.status === 'CONFIRMED').length
  );
  readonly activeEventsCount = computed(
    () => this.events().filter((e) => e.statut !== 'CANCELLED').length
  );
  readonly usedTicketsCount = computed(
    () => this.tickets().filter((t) => t.status === 'USED').length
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

  readonly curveLinePath = computed(() => {
    const pts = this.curvePoints();
    if (pts.length < 2) return 'M 10 120 Q 220 40, 450 90';
    return pts.reduce((d, p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `${d} L ${p.x} ${p.y}`), '');
  });

  readonly curveFillPath = computed(() => {
    const pts = this.curvePoints();
    if (pts.length < 2) return 'M 10 120 Q 220 40, 450 90 L 450 150 L 10 150 Z';
    return `${this.curveLinePath()} L ${pts[pts.length - 1].x} 150 L ${pts[0].x} 150 Z`;
  });

  private curvePoints(): Array<{ x: number; y: number }> {
    const evs = this.events().slice(0, 6);
    if (evs.length < 2) return [];
    const counts = evs.map((e) => this.eventRegCount(e.id));
    const maxVal = Math.max(1, ...counts);
    return counts.map((cnt, i) => ({
      x: Math.round(14 + (i / (counts.length - 1)) * 432),
      y: Math.round(135 - (cnt / maxVal) * 105),
    }));
  }

  readonly filteredVenuesForBooking = computed(() => {
    const bId = this.selectedBuildingId();
    return bId ? this.venues().filter((v) => v.buildingId === bId) : this.venues();
  });

  readonly clubForm = this.fb.nonNullable.group({
    nom: ['', Validators.required],
    responsable: ['', Validators.required],
    category: ['TECH', Validators.required],
    description: ['', Validators.required],
  });

  readonly memberForm = this.fb.nonNullable.group({
    clubId: [0, [Validators.required, Validators.min(1)]],
    userId: ['', Validators.required],
    role: ['MEMBER', Validators.required],
  });

  readonly eventForm = this.fb.nonNullable.group({
    nom: ['', Validators.required],
    date: ['', Validators.required],
    lieu: ['', Validators.required],
    description: ['', Validators.required],
    maxParticipants: [50, [Validators.required, Validators.min(1)]],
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

  eventRegCount(eventId?: number): number {
    if (!eventId) return 0;
    return this.allRegistrations().filter((r) => r.eventId === eventId && r.status !== 'CANCELLED').length;
  }

  sectionTitle(): string {
    const map: Record<ClubSection, string> = {
      overview: 'Tableau de bord',
      clubs: 'Membres & Clubs',
      events: 'Mes événements',
      bookings: 'Réserver une salle',
      scanner: 'Billetterie & Scan QR',
    };
    return map[this.section()];
  }

  private loadData(): void {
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
          this.selectClubMembers(clubs[0].id);
          this.memberForm.patchValue({ clubId: clubs[0].id });
          this.eventForm.patchValue({ clubId: clubs[0].id });
          this.bookingForm.patchValue({ clubId: clubs[0].id });
        }
        if (categories.length > 0 && categories[0].id) {
          this.eventForm.patchValue({ categoryId: categories[0].id });
        }
        if (buildings.length > 0 && buildings[0].id) {
          this.selectedBuildingId.set(buildings[0].id);
          this.bookingForm.patchValue({ buildingId: buildings[0].id });
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  saveClub(): void {
    if (this.clubForm.invalid) return;
    const raw = this.clubForm.getRawValue();
    const uid = this.auth.currentUser()?.id ?? 'manager';
    const editId = this.editingClubId();

    if (editId) {
      this.clubService.updateClub(editId, { ...raw, ownerUserId: uid }).subscribe(() => {
        this.notifications.success('Club mis à jour.');
        this.resetClubForm();
        this.loadData();
      });
    } else {
      this.clubService.createClub({ ...raw, status: 'PENDING', ownerUserId: uid }).subscribe((created) => {
        if (created.id) {
          this.clubService
            .createValidation({ clubId: created.id, submittedBy: uid, decision: 'PENDING' })
            .pipe(catchError(() => of(null)))
            .subscribe();
        }
        this.notifications.success('Club créé et demande de validation soumise.');
        this.resetClubForm();
        this.loadData();
      });
    }
  }

  editClub(c: Club): void {
    if (!c.id) return;
    this.editingClubId.set(c.id);
    this.clubForm.patchValue({
      nom: c.nom,
      responsable: c.responsable,
      category: c.category,
      description: c.description,
    });
  }

  resetClubForm(): void {
    this.editingClubId.set(null);
    this.clubForm.reset({ nom: '', responsable: '', category: 'TECH', description: '' });
  }

  selectClubMembers(clubId: number): void {
    this.selectedClubId.set(clubId);
    this.clubService.getMembershipsByClub(clubId).subscribe((list) => this.memberships.set(list));
  }

  addMember(): void {
    if (this.memberForm.invalid) return;
    const val = this.memberForm.getRawValue();
    this.clubService.createMembership(val).subscribe(() => {
      this.notifications.success('Membre ajouté au club.');
      this.memberForm.patchValue({ userId: '' });
      this.selectClubMembers(val.clubId);
    });
  }

  deleteMember(id: number): void {
    this.clubService.deleteMembership(id).subscribe(() => {
      this.notifications.success('Membre retiré.');
      if (this.selectedClubId()) {
        this.selectClubMembers(this.selectedClubId()!);
      }
    });
  }

  saveEvent(): void {
    if (this.eventForm.invalid) return;
    const raw = this.eventForm.getRawValue();
    const editId = this.editingEventId();
    if (editId) {
      this.eventService.updateEvent(editId, raw).subscribe(() => {
        this.notifications.success('Événement modifié.');
        this.resetEventForm();
        this.loadData();
      });
    } else {
      this.eventService.createEvent({ ...raw, statut: 'OUVERT' }).subscribe(() => {
        this.notifications.success('Événement créé.');
        this.resetEventForm();
        this.loadData();
      });
    }
  }

  editEvent(ev: EventModel): void {
    if (!ev.id) return;
    this.editingEventId.set(ev.id);
    this.eventForm.patchValue({
      nom: ev.nom,
      date: ev.date,
      lieu: ev.lieu,
      description: ev.description,
      maxParticipants: ev.maxParticipants ?? 50,
      clubId: ev.clubId ?? 0,
      categoryId: ev.categoryId ?? 0,
      venueId: ev.venueId ?? null,
    });
  }

  resetEventForm(): void {
    this.editingEventId.set(null);
    this.eventForm.patchValue({ nom: '', date: '', lieu: '', description: '', maxParticipants: 50 });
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

  loadRegistrations(eventId: number): void {
    this.selectedEventId.set(eventId);
    this.registrationService.getRegistrationsByEvent(eventId).subscribe((list) => {
      this.eventRegistrations.set(list);
    });
  }

  promote(regId: number): void {
    this.registrationService.promoteRegistration(regId).subscribe(() => {
      this.notifications.success('Participant promu et billet QR généré.');
      if (this.selectedEventId() !== null) {
        this.loadRegistrations(this.selectedEventId()!);
      }
    });
  }

  onBuildingChange(buildingId: number): void {
    this.selectedBuildingId.set(buildingId);
    this.bookingForm.patchValue({ venueId: 0 });
  }

  createBooking(): void {
    if (this.bookingForm.invalid) return;
    const raw = this.bookingForm.getRawValue();
    const uid = this.auth.currentUser()?.id ?? 'manager';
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
      .subscribe(() => {
        this.notifications.success('Salle réservée avec succès.');
        this.loadData();
      });
  }

  releaseBooking(id: number): void {
    this.venueService.releaseBooking(id).subscribe(() => {
      this.notifications.success('Réservation libérée.');
      this.loadData();
    });
  }

  venueName(venueId: number): string {
    return this.venues().find((v) => v.id === venueId)?.name ?? `Salle #${venueId}`;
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
}
