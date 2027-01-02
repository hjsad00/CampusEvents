import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-contact-section',
  standalone: true,
  imports: [FormsModule, MatButtonModule],
  template: `
    <section id="contact" class="info-section">
      <div class="section-head">
        <div>
          <span class="sec-kicker"><i class="fa-regular fa-envelope"></i> CONTACTS</span>
          <h2>Rester en contact</h2>
        </div>
      </div>

      <div class="contact-grid">
        <div class="contact-cards">
          <div class="ce-card c-card">
            <span class="g-icon"><i class="fa-solid fa-location-dot"></i></span>
            <div>
              <strong>Campus Central</strong>
              <small>Bâtiment Administratif</small>
            </div>
          </div>
          <div class="ce-card c-card">
            <span class="g-icon"><i class="fa-regular fa-envelope"></i></span>
            <div>
              <strong>Support</strong>
              <small>contact&#64;campusevents.edu</small>
            </div>
          </div>
          <div class="ce-card c-card">
            <span class="g-icon"><i class="fa-solid fa-phone"></i></span>
            <div>
              <strong>Vie Étudiante</strong>
              <small>+216 71 000 000 • 08h – 20h</small>
            </div>
          </div>
        </div>

        <form class="ce-card contact-form" (ngSubmit)="sendContact()">
          <h3>Écrire un message</h3>
          <div class="c-form-row">
            <input
              type="text"
              name="contactName"
              [ngModel]="contactName()"
              (ngModelChange)="contactName.set($event)"
              placeholder="Nom"
              required
            />
            <input
              type="email"
              name="contactEmail"
              [ngModel]="contactEmail()"
              (ngModelChange)="contactEmail.set($event)"
              placeholder="E-mail"
              required
            />
          </div>
          <textarea
            rows="3"
            name="contactMessage"
            [ngModel]="contactMessage()"
            (ngModelChange)="contactMessage.set($event)"
            placeholder="Votre message..."
            required
          ></textarea>
          <button mat-flat-button type="submit" class="ce-btn-gradient">
            <i class="fa-solid fa-paper-plane"></i>
            Envoyer
          </button>
        </form>
      </div>
    </section>
  `,
  styles: [
    `
      .info-section { margin-top: 36px; scroll-margin-top: 96px; }
      .section-head { margin-bottom: 18px; }
      .sec-kicker { display: inline-flex; align-items: center; gap: 6px; font-size: 0.74rem; font-weight: 700; letter-spacing: 0.08em; color: #c084fc; }
      .section-head h2 { margin: 4px 0 0; font-size: 1.55rem; font-weight: 800; letter-spacing: -0.02em; color: #ffffff; }
      .contact-grid { display: grid; grid-template-columns: 0.85fr 1.15fr; gap: 20px; align-items: start; }
      .contact-cards { display: flex; flex-direction: column; gap: 12px; }
      .c-card { display: flex; align-items: center; gap: 12px; padding: 14px 18px; }
      .c-card strong { display: block; font-size: 0.9rem; color: #ffffff; }
      .c-card small { display: block; font-size: 0.78rem; color: var(--ce-muted); }
      .g-icon { width: 42px; height: 42px; border-radius: 12px; flex-shrink: 0; background: var(--ce-gradient-soft); border: 1px solid rgba(168, 85, 247, 0.32); color: #f5d0fe; display: inline-flex; align-items: center; justify-content: center; font-size: 1.05rem; }
      .contact-form { padding: 20px; display: flex; flex-direction: column; gap: 12px; }
      .contact-form h3 { margin: 0; font-size: 1.06rem; color: #ffffff; }
      .c-form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .contact-form input, .contact-form textarea { background: rgba(255, 255, 255, 0.06); border: 1px solid var(--ce-border); border-radius: 12px; padding: 10px 12px; color: #f8fafc; font-family: inherit; font-size: 0.9rem; outline: none; }
      .contact-form input:focus, .contact-form textarea:focus { border-color: rgba(168, 85, 247, 0.65); }
      @media (max-width: 900px) { .contact-grid, .c-form-row { grid-template-columns: 1fr; } }
    `,
  ],
})
export class ContactSectionComponent {
  private readonly notifications = inject(NotificationService);

  readonly contactName = signal('');
  readonly contactEmail = signal('');
  readonly contactMessage = signal('');

  sendContact(): void {
    if (!this.contactName().trim() || !this.contactEmail().trim() || !this.contactMessage().trim()) {
      this.notifications.warning('Veuillez remplir tous les champs.');
      return;
    }
    this.notifications.success('Merci ! Votre message a bien été envoyé.');
    this.contactName.set('');
    this.contactEmail.set('');
    this.contactMessage.set('');
  }
}
