import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="ce-footer">
      <div class="footer-inner">
        <div class="footer-brand-col">
          <a routerLink="/" class="footer-brand">
            <img src="images/campus-logo.png" alt="Logo CampusEvents" class="footer-logo" />
            <div class="footer-wordmark">
              <span class="brand-main">CAMPUS</span>
              <span class="brand-sub">EVENTS</span>
            </div>
          </a>
          <p class="footer-desc">
            Plateforme universitaire centralisée pour découvrir les événements étudiants, rejoindre
            des clubs, réserver des salles et générer vos billets QR.
          </p>
          <div class="footer-socials">
            <a href="https://facebook.com" target="_blank" rel="noopener" aria-label="Facebook">
              <i class="fa-brands fa-facebook-f"></i>
            </a>
            <a href="https://instagram.com" target="_blank" rel="noopener" aria-label="Instagram">
              <i class="fa-brands fa-instagram"></i>
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noopener" aria-label="LinkedIn">
              <i class="fa-brands fa-linkedin-in"></i>
            </a>
            <a href="https://x.com" target="_blank" rel="noopener" aria-label="X">
              <i class="fa-brands fa-x-twitter"></i>
            </a>
          </div>
        </div>

        <div class="footer-col">
          <h4>Découvrir</h4>
          <a routerLink="/"><i class="fa-solid fa-house"></i> Accueil</a>
          <a routerLink="/about"><i class="fa-solid fa-circle-info"></i> À propos</a>
          <a routerLink="/how-it-works"><i class="fa-solid fa-list-check"></i> Comment ça marche</a>
          <a routerLink="/benefits"><i class="fa-solid fa-star"></i> Avantages</a>
          <a routerLink="/faq"><i class="fa-solid fa-circle-question"></i> FAQ</a>
          <a routerLink="/contact"><i class="fa-regular fa-envelope"></i> Contact</a>
        </div>

        <div class="footer-col">
          <h4>Espace Membre</h4>
          @if (auth.isAuthenticated()) {
            <a routerLink="/events"><i class="fa-solid fa-calendar-days"></i> Événements</a>
            <a routerLink="/clubs"><i class="fa-solid fa-users"></i> Clubs étudiants</a>
            <a routerLink="/venues"><i class="fa-solid fa-building"></i> Salles &amp; Espaces</a>
            <a routerLink="/student/registrations">
              <i class="fa-solid fa-clipboard-check"></i> Mes inscriptions
            </a>
            <a routerLink="/student/tickets">
              <i class="fa-solid fa-ticket"></i> Mes billets QR
            </a>
          } @else {
            <button type="button" class="footer-auth-link" (click)="auth.login()">
              <i class="fa-solid fa-right-to-bracket"></i> Se connecter
            </button>
            <button type="button" class="footer-auth-link" (click)="auth.register()">
              <i class="fa-solid fa-user-plus"></i> Créer un compte
            </button>
          }
          @if (auth.isClubManager()) {
            <a routerLink="/club"><i class="fa-solid fa-people-group"></i> Espace Club</a>
          }
          @if (auth.isAdmin()) {
            <a routerLink="/admin"><i class="fa-solid fa-shield-halved"></i> Administration</a>
          }
        </div>

        <div class="footer-col">
          <h4>Campus &amp; Support</h4>
          <span class="footer-info"><i class="fa-solid fa-location-dot"></i> Campus Universitaire Central</span>
          <span class="footer-info"><i class="fa-regular fa-envelope"></i> contact&#64;campusevents.edu</span>
          <span class="footer-info"><i class="fa-solid fa-clock"></i> Lun – Sam • 08h00 – 20h00</span>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© {{ year }} CampusEvents — Tous droits réservés.</span>
        <span class="footer-badge">
          <i class="fa-solid fa-circle-check"></i> Plateforme Vie Campus
        </span>
      </div>
    </footer>
  `,
  styles: [
    `
      .ce-footer {
        position: relative;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
        background:
          radial-gradient(ellipse 50% 60% at 15% 100%, rgba(168, 85, 247, 0.12), transparent 65%),
          radial-gradient(ellipse 45% 60% at 88% 100%, rgba(249, 115, 22, 0.1), transparent 65%),
          rgba(10, 14, 25, 0.94);
        backdrop-filter: blur(18px);
        padding: 46px 24px 24px;
        margin-top: 32px;
      }
      .footer-inner {
        max-width: 1320px;
        margin: 0 auto;
        display: grid;
        grid-template-columns: 1.5fr 1fr 1fr 1.1fr;
        gap: 32px;
      }
      .footer-brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        text-decoration: none;
        margin-bottom: 12px;
      }
      .footer-logo {
        width: 40px;
        height: 40px;
        object-fit: contain;
        filter: drop-shadow(0 4px 12px rgba(168, 85, 247, 0.4));
      }
      .footer-wordmark {
        display: flex;
        flex-direction: column;
        line-height: 1;
      }
      .brand-main {
        font-weight: 800;
        font-size: 1rem;
        letter-spacing: 0.05em;
        color: #ffffff;
      }
      .brand-sub {
        font-size: 0.56rem;
        font-weight: 600;
        letter-spacing: 0.34em;
        color: #94a3b8;
        margin-top: 2px;
      }
      .footer-desc {
        margin: 0 0 16px;
        color: var(--ce-muted);
        font-size: 0.88rem;
        line-height: 1.6;
        max-width: 340px;
      }
      .footer-socials {
        display: flex;
        gap: 10px;
      }
      .footer-socials a {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #cbd5e1;
        text-decoration: none;
        transition: all 0.16s ease;
      }
      .footer-socials a:hover {
        color: #ffffff;
        background: var(--ce-gradient);
        border-color: transparent;
        transform: translateY(-2px);
      }
      .footer-col {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .footer-col h4 {
        margin: 0 0 4px;
        font-size: 0.9rem;
        font-weight: 700;
        color: #ffffff;
        letter-spacing: 0.02em;
      }
      .footer-col a,
      .footer-auth-link,
      .footer-info {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        text-decoration: none;
        color: var(--ce-muted);
        font-size: 0.86rem;
        background: transparent;
        border: none;
        padding: 0;
        cursor: pointer;
        font-family: inherit;
        transition: color 0.15s ease;
      }
      .footer-col a:hover,
      .footer-auth-link:hover {
        color: #ffffff;
      }
      .footer-col i {
        width: 15px;
        text-align: center;
        color: #c084fc;
        font-size: 0.82rem;
      }
      .foot-lock {
        color: #fb923c !important;
        font-size: 0.72rem !important;
        margin-left: 2px;
      }
      .footer-bottom {
        max-width: 1320px;
        margin: 30px auto 0;
        padding-top: 18px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        font-size: 0.82rem;
        color: var(--ce-muted);
      }
      .footer-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        border-radius: 999px;
        background: rgba(34, 197, 94, 0.12);
        border: 1px solid rgba(74, 222, 128, 0.25);
        color: #4ade80;
        font-size: 0.76rem;
        font-weight: 600;
      }
      @media (max-width: 960px) {
        .footer-inner {
          grid-template-columns: 1fr 1fr;
        }
      }
      @media (max-width: 600px) {
        .footer-inner {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class FooterComponent {
  readonly auth = inject(AuthService);
  readonly year = new Date().getFullYear();
}
