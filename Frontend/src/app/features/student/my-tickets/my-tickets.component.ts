import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { QRCodeComponent } from 'angularx-qrcode';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { EventModel } from '../../../core/models/event.model';
import { Registration, Ticket } from '../../../core/models/registration.model';
import { EventService } from '../../../core/services/event.service';
import { NotificationService } from '../../../core/services/notification.service';
import { RegistrationService } from '../../../core/services/registration.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

interface TicketView {
  ticket: Ticket;
  registration: Registration;
  eventNom: string;
  eventDate: string;
  eventLieu: string;
}

@Component({
  selector: 'app-my-tickets',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    QRCodeComponent,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-container">
      @if (loading()) {
        <app-page-loader label="Génération de vos billets électroniques QR..." />
      } @else if (ticketViews().length === 0) {
        <div class="empty-state">
          <p>Aucun billet QR disponible pour votre compte.</p>
          <a mat-flat-button class="ce-btn-gradient" routerLink="/events">S'inscrire à un événement</a>
        </div>
      } @else {
        <div class="tickets-split">
          <aside>
            <h1 class="list-title">Mes Billets ({{ ticketViews().length }})</h1>
            <div class="tab-switch">
              <button [class.active]="tab() === 'upcoming'" (click)="tab.set('upcoming')">À venir</button>
              <button [class.active]="tab() === 'past'" (click)="tab.set('past')">Passés / Annulés</button>
            </div>

            <div class="ticket-list">
              @for (item of visibleTickets(); track item.ticket.id) {
                <button
                  type="button"
                  class="ce-card mini-ticket"
                  [class.selected]="selectedTicket()?.ticket?.id === item.ticket.id"
                  (click)="selectedTicket.set(item)"
                >
                  <div class="mini-info">
                    <strong>{{ item.eventNom }}</strong>
                    <div class="mini-sub">
                      <span>{{ item.eventDate }}</span>
                      <app-status-badge [status]="item.ticket.status || 'VALID'" />
                    </div>
                  </div>
                  <i class="fa-solid fa-chevron-right"></i>
                </button>
              }
            </div>
          </aside>

          @if (selectedTicket(); as active) {
            <section>
              <h2 class="ticket-heading">Billet #{{ active.ticket.code }}</h2>
              <div class="ce-card boarding-pass">
                <div class="pass-left">
                  <div class="pass-brand">
                    <img src="images/campus-logo.png" alt="Logo" />
                    <span><strong>CAMPUS EVENTS</strong> • BILLET ÉLECTRONIQUE</span>
                  </div>

                  <h3 class="pass-event">{{ active.eventNom }}</h3>

                  <div class="pass-meta">
                    <div><i class="fa-regular fa-calendar"></i> {{ active.eventDate }}</div>
                    <div><i class="fa-solid fa-location-dot"></i> {{ active.eventLieu }}</div>
                  </div>

                  <div class="pass-grid">
                    <div>
                      <span class="lbl">Titulaire</span>
                      <strong>{{ auth.displayName() }}</strong>
                    </div>
                    <div>
                      <span class="lbl">N° Billet</span>
                      <strong>{{ active.ticket.code }}</strong>
                    </div>
                    <div>
                      <span class="lbl">Inscription</span>
                      <strong>#{{ active.registration.id }}</strong>
                    </div>
                  </div>

                  <div class="pass-status">
                    <app-status-badge [status]="active.ticket.status || 'VALID'" />
                    @if (active.ticket.checkedInAt) {
                      <small>Validé le {{ active.ticket.checkedInAt | date: 'short' }}</small>
                    }
                  </div>
                </div>

                <div class="pass-perforation" aria-hidden="true"></div>

                <div class="pass-right">
                  <div class="qr-frame">
                    <qrcode
                      [qrdata]="active.ticket.qrPayload || active.ticket.code || 'TKT'"
                      [width]="168"
                      [errorCorrectionLevel]="'M'"
                    />
                  </div>
                  <span class="scan-label">SCANNER À L'ENTRÉE</span>
                  <code class="payload-code">{{ active.ticket.qrPayload }}</code>
                </div>
              </div>

              <div class="ticket-actions-bar">
                <button mat-flat-button class="ce-btn-gradient" (click)="printTicket()">
                  <i class="fa-solid fa-download"></i>
                  Télécharger / Imprimer (PDF)
                </button>
                <button mat-stroked-button (click)="copyCode(active.ticket.code || '')">
                  <i class="fa-regular fa-copy"></i>
                  Copier le code
                </button>
                <a mat-stroked-button [routerLink]="['/events', active.registration.eventId]">
                  <i class="fa-solid fa-arrow-up-right-from-square"></i>
                  Voir l'événement
                </a>
              </div>
            </section>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .tickets-split { display: grid; grid-template-columns: 330px minmax(0, 1fr); gap: 28px; align-items: start; }
      .list-title { margin: 0 0 12px; font-size: 1.5rem; font-weight: 700; color: #ffffff; }
      .tab-switch { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid var(--ce-border); margin-bottom: 14px; }
      .tab-switch button { background: transparent; border: none; padding: 10px; font-weight: 600; color: var(--ce-muted); cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; }
      .tab-switch button.active { color: #ffffff; border-bottom-color: #c084fc; }
      .ticket-list { display: flex; flex-direction: column; gap: 10px; }
      .mini-ticket { width: 100%; padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; text-align: left; cursor: pointer; border: 1px solid var(--ce-border); color: var(--ce-ink); }
      .mini-ticket.selected { border: 2px solid #c084fc; box-shadow: 0 8px 24px rgba(168, 85, 247, 0.25); }
      .mini-info strong { display: block; margin-bottom: 6px; color: #ffffff; }
      .mini-sub { display: flex; align-items: center; gap: 8px; font-size: 0.78rem; color: var(--ce-muted); }
      .ticket-heading { margin: 0 0 14px; font-size: 1.4rem; font-weight: 700; color: #ffffff; }
      .boarding-pass {
        position: relative; display: grid; grid-template-columns: 1.5fr 2px 0.9fr; overflow: hidden;
        background: radial-gradient(circle at 96% 8%, rgba(168, 85, 247, 0.24), transparent 38%),
                    radial-gradient(circle at 75% 92%, rgba(249, 115, 22, 0.18), transparent 36%), rgba(19, 25, 46, 0.88);
      }
      .pass-left { padding: 26px 28px; display: flex; flex-direction: column; gap: 14px; }
      .pass-brand { display: flex; align-items: center; gap: 10px; font-size: 0.78rem; color: var(--ce-muted); }
      .pass-brand img { width: 32px; filter: drop-shadow(0 2px 8px rgba(168, 85, 247, 0.35)); }
      .pass-event { margin: 0; font-size: 1.6rem; font-weight: 800; color: #ffffff; }
      .pass-meta { display: flex; flex-direction: column; gap: 6px; color: var(--ce-ink-soft); font-size: 0.92rem; }
      .pass-meta div { display: flex; align-items: center; gap: 8px; }
      .pass-meta i { width: 18px; text-align: center; color: #fb923c; }
      .pass-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding-top: 12px; border-top: 1px solid var(--ce-border-soft); }
      .lbl { display: block; font-size: 0.75rem; color: var(--ce-muted); margin-bottom: 2px; }
      .pass-status { display: flex; align-items: center; gap: 12px; margin-top: 4px; }
      .pass-perforation { border-left: 2px dashed rgba(255, 255, 255, 0.18); }
      .pass-right { padding: 24px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 10px; }
      .qr-frame { padding: 10px; border: 2px solid rgba(255, 255, 255, 0.25); border-radius: 14px; background: #ffffff; }
      .scan-label { font-size: 0.76rem; font-weight: 700; letter-spacing: 0.06em; color: var(--ce-ink-soft); }
      .payload-code { font-size: 0.74rem; color: var(--ce-muted); word-break: break-all; }
      .ticket-actions-bar { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
      @media (max-width: 960px) {
        .tickets-split, .boarding-pass { grid-template-columns: 1fr; }
        .pass-perforation { border-left: none; border-top: 2px dashed rgba(255, 255, 255, 0.18); height: 2px; }
      }
    `,
  ],
})
export class MyTicketsComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly registrationService = inject(RegistrationService);
  private readonly eventService = inject(EventService);
  private readonly notifications = inject(NotificationService);

  readonly loading = signal(true);
  readonly ticketViews = signal<TicketView[]>([]);
  readonly selectedTicket = signal<TicketView | null>(null);
  readonly tab = signal<'upcoming' | 'past'>('upcoming');

  readonly visibleTickets = computed(() => {
    const mode = this.tab();
    const list = this.ticketViews().filter((t) =>
      mode === 'upcoming' ? t.ticket.status === 'VALID' : t.ticket.status !== 'VALID'
    );
    return list.length > 0 ? list : this.ticketViews();
  });

  ngOnInit(): void {
    const uid = this.auth.currentUser()?.id ?? 'student-1';
    forkJoin({
      registrations: this.registrationService.getRegistrationsByUser(uid),
      tickets: this.registrationService.getAllTickets().pipe(catchError(() => of([]))),
      events: this.eventService.getAllEvents().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ registrations, tickets, events }) => {
        const views: TicketView[] = [];
        for (const reg of registrations) {
          const ticket = tickets.find((t) => t.registrationId === reg.id);
          if (ticket) {
            const ev: EventModel | undefined = events.find((e) => e.id === reg.eventId);
            views.push({
              ticket,
              registration: reg,
              eventNom: ev?.nom ?? `Événement #${reg.eventId}`,
              eventDate: ev?.date ?? 'Date à confirmer',
              eventLieu: ev?.lieu ?? 'Campus',
            });
          }
        }
        this.ticketViews.set(views);
        this.selectedTicket.set(views[0] ?? null);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  printTicket(): void {
    window.print();
  }

  copyCode(code: string): void {
    if (!code) return;
    void navigator.clipboard?.writeText(code);
    this.notifications.success(`Code ${code} copié dans le presse-papiers !`);
  }
}
