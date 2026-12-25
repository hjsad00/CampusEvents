import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { EventModel } from '../../../core/models/event.model';
import { Registration } from '../../../core/models/registration.model';
import { EventService } from '../../../core/services/event.service';
import { NotificationService } from '../../../core/services/notification.service';
import { RegistrationService } from '../../../core/services/registration.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-my-registrations',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Mes inscriptions</h1>
          <p class="page-subtitle">Suivez vos réservations confirmées et votre position en file d'attente</p>
        </div>
        <a mat-flat-button class="ce-btn-gradient" routerLink="/student/tickets">
          <mat-icon>qr_code_2</mat-icon>
          Mes billets QR
        </a>
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement de vos inscriptions..." />
      } @else if (registrations().length === 0) {
        <div class="empty-state">
          <p>Vous n'êtes inscrit à aucun événement pour le moment.</p>
          <a mat-flat-button class="ce-btn-gradient" routerLink="/events">Découvrir les événements</a>
        </div>
      } @else {
        <div class="cards-grid">
          @for (reg of registrations(); track reg.id) {
            <article class="ce-card reg-card">
              <div class="reg-top">
                <app-status-badge [status]="reg.status || 'CONFIRMED'" />
                @if (reg.status === 'WAITLISTED') {
                  <span class="waitlist-badge">Position #{{ reg.position ?? 1 }}</span>
                }
              </div>
              <h3>{{ eventName(reg.eventId) }}</h3>
              <p class="reg-date">
                Inscrit le {{ reg.registeredAt ? (reg.registeredAt | date: 'mediumDate') : '—' }}
              </p>
              <div class="reg-actions">
                <a mat-stroked-button [routerLink]="['/events', reg.eventId]">Détail</a>
                @if (reg.status === 'CONFIRMED') {
                  <a mat-flat-button class="ce-btn-gradient" routerLink="/student/tickets">Billet QR</a>
                }
                @if (reg.status !== 'CANCELLED' && reg.id) {
                  <button mat-button color="warn" (click)="cancel(reg.id)">Annuler</button>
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
      .reg-card {
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .reg-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .reg-card h3 {
        margin: 6px 0 0;
        font-size: 1.15rem;
      }
      .reg-date {
        margin: 0 0 10px;
        color: #64748b;
        font-size: 0.85rem;
      }
      .waitlist-badge {
        font-size: 0.84rem;
        font-weight: 700;
        color: #b45309;
      }
      .reg-actions {
        margin-top: auto;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
    `,
  ],
})
export class MyRegistrationsComponent implements OnInit {
  private readonly registrationService = inject(RegistrationService);
  private readonly eventService = inject(EventService);
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  readonly loading = signal(true);
  readonly registrations = signal<Registration[]>([]);
  readonly events = signal<EventModel[]>([]);

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    const uid = this.auth.currentUser()?.id ?? 'student-1';
    this.loading.set(true);
    forkJoin({
      registrations: this.registrationService.getRegistrationsByUser(uid),
      events: this.eventService.getAllEvents().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ registrations, events }) => {
        this.registrations.set(registrations);
        this.events.set(events);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  eventName(eventId: number): string {
    return this.events().find((e) => e.id === eventId)?.nom ?? `Événement #${eventId}`;
  }

  cancel(id: number): void {
    this.registrationService.cancelRegistration(id).subscribe(() => {
      this.notifications.success('Inscription annulée.');
      this.load();
    });
  }
}
