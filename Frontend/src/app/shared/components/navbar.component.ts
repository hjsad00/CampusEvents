import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatDividerModule,
  ],
  template: `
    <header class="ce-navbar">
      <div class="toolbar-inner">
        <a routerLink="/" class="brand">
          <img src="images/campus-logo.jpg" alt="Logo CampusEvents" class="brand-logo" />
          <div class="brand-wordmark">
            <span class="brand-main">CAMPUS</span>
            <span class="brand-sub">EVENTS</span>
          </div>
        </a>

        <nav class="nav-links" aria-label="Navigation principale">
          <a routerLink="/events" routerLinkActive="active-link">Événements</a>
          <a routerLink="/clubs" routerLinkActive="active-link">Clubs</a>
          <a routerLink="/venues" routerLinkActive="active-link">Salles</a>

          @if (auth.isAuthenticated()) {
            <a routerLink="/student/registrations" routerLinkActive="active-link">Inscriptions</a>
            <a routerLink="/student/tickets" routerLinkActive="active-link">Mes Billets</a>
          }

          @if (auth.isClubManager()) {
            <a routerLink="/club" routerLinkActive="active-link">Espace Club</a>
          }

          @if (auth.isAdmin()) {
            <a routerLink="/admin" routerLinkActive="active-link">Admin</a>
            <a routerLink="/ml" routerLinkActive="active-link">IA / ML</a>
          }
        </nav>

        <div class="user-actions">
          @if (auth.isAuthenticated()) {
            <button mat-button [matMenuTriggerFor]="userMenu" class="user-pill">
              <span class="avatar-dot">{{ initials() }}</span>
              <span class="username-label">{{ auth.displayName() }}</span>
              <mat-icon>expand_more</mat-icon>
            </button>
            <mat-menu #userMenu="matMenu">
              <div class="menu-header">
                <strong>{{ auth.displayName() }}</strong>
                <small>{{ auth.currentUser()?.email || auth.currentUser()?.username }}</small>
                <div class="role-tags">
                  @for (role of auth.currentUser()?.roles ?? []; track role) {
                    <span class="role-tag">{{ role }}</span>
                  }
                </div>
              </div>
              <mat-divider />
              <button mat-menu-item (click)="auth.logout()">
                <mat-icon>logout</mat-icon>
                <span>Se déconnecter</span>
              </button>
            </mat-menu>
          } @else {
            <a mat-stroked-button routerLink="/login" class="login-btn">Connexion</a>
            <button mat-flat-button class="ce-btn-gradient join-btn" (click)="auth.login()">
              Rejoindre
            </button>
          }

          <button
            mat-icon-button
            class="mobile-toggle"
            aria-label="Menu mobile"
            (click)="mobileOpen.set(!mobileOpen())"
          >
            <mat-icon>{{ mobileOpen() ? 'close' : 'menu' }}</mat-icon>
          </button>
        </div>
      </div>

      @if (mobileOpen()) {
        <div class="mobile-drawer">
          <a routerLink="/events" (click)="mobileOpen.set(false)">Événements</a>
          <a routerLink="/clubs" (click)="mobileOpen.set(false)">Clubs</a>
          <a routerLink="/venues" (click)="mobileOpen.set(false)">Salles</a>
          @if (auth.isAuthenticated()) {
            <a routerLink="/student/registrations" (click)="mobileOpen.set(false)">Inscriptions</a>
            <a routerLink="/student/tickets" (click)="mobileOpen.set(false)">Mes Billets</a>
          }
          @if (auth.isClubManager()) {
            <a routerLink="/club" (click)="mobileOpen.set(false)">Espace Club</a>
          }
          @if (auth.isAdmin()) {
            <a routerLink="/admin" (click)="mobileOpen.set(false)">Admin</a>
            <a routerLink="/ml" (click)="mobileOpen.set(false)">IA / ML</a>
          }
        </div>
      }
    </header>
  `,
  styles: [
    `
      .ce-navbar {
        position: sticky;
        top: 0;
        z-index: 1000;
        background: rgba(255, 255, 255, 0.9);
        backdrop-filter: blur(14px);
        border-bottom: 1px solid #e2e8f0;
      }
      .toolbar-inner {
        max-width: 1320px;
        margin: 0 auto;
        height: 70px;
        padding: 0 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }
      .brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        text-decoration: none;
        color: #0f172a;
      }
      .brand-logo {
        width: 44px;
        height: 44px;
        object-fit: contain;
        mix-blend-mode: multiply;
      }
      .brand-wordmark {
        display: flex;
        flex-direction: column;
        line-height: 1;
      }
      .brand-main {
        font-weight: 800;
        font-size: 1.05rem;
        letter-spacing: 0.04em;
        color: #1e293b;
      }
      .brand-sub {
        font-size: 0.6rem;
        font-weight: 600;
        letter-spacing: 0.32em;
        color: #64748b;
        margin-top: 2px;
      }
      .nav-links {
        display: flex;
        align-items: center;
        gap: 20px;
      }
      .nav-links a {
        position: relative;
        text-decoration: none;
        color: #475569;
        font-weight: 500;
        font-size: 0.93rem;
        padding: 8px 2px;
        transition: color 0.15s ease;
      }
      .nav-links a:hover,
      .nav-links a.active-link {
        color: #0f172a;
        font-weight: 600;
      }
      .nav-links a.active-link::after {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        bottom: -2px;
        height: 3px;
        border-radius: 999px;
        background: var(--ce-gradient);
      }
      .user-actions {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .user-pill {
        border-radius: 999px;
        border: 1px solid #e2e8f0;
        background: #ffffff;
        padding: 4px 12px 4px 6px;
        height: 40px;
      }
      .avatar-dot {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: var(--ce-gradient);
        color: #ffffff;
        font-size: 0.78rem;
        font-weight: 700;
        margin-right: 8px;
      }
      .login-btn {
        border-radius: 10px;
      }
      .join-btn {
        height: 38px;
        padding: 0 18px !important;
      }
      .menu-header {
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        max-width: 260px;
      }
      .role-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-top: 4px;
      }
      .role-tag {
        font-size: 0.7rem;
        background: #fce7f3;
        color: #be185d;
        padding: 2px 7px;
        border-radius: 6px;
        font-weight: 600;
      }
      .mobile-toggle {
        display: none;
      }
      .mobile-drawer {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 12px 24px 16px;
        background: #ffffff;
        border-top: 1px solid #f1f5f9;
      }
      .mobile-drawer a {
        text-decoration: none;
        color: #1e293b;
        font-weight: 500;
        padding: 8px 0;
      }
      @media (max-width: 980px) {
        .nav-links,
        .username-label,
        .join-btn {
          display: none;
        }
        .mobile-toggle {
          display: inline-flex;
        }
      }
    `,
  ],
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  readonly mobileOpen = signal(false);

  initials(): string {
    const name = this.auth.displayName().trim();
    return name ? name.slice(0, 2).toUpperCase() : 'CE';
  }
}
