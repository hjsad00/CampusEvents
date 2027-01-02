import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatMenuModule } from '@angular/material/menu';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatMenuModule,
    MatDividerModule,
  ],
  template: `
    <header class="ce-navbar">
      <div class="toolbar-shell">
        <a routerLink="/" class="brand">
          <img src="images/campus-logo.png" alt="Logo CampusEvents" class="brand-logo" />
          <div class="brand-wordmark">
            <span class="brand-main">CAMPUS</span>
            <span class="brand-sub">EVENTS</span>
          </div>
        </a>

        <nav class="nav-links" aria-label="Navigation principale">
          <a routerLink="/" routerLinkActive="active-link" [routerLinkActiveOptions]="{ exact: true }">
            <i class="fa-solid fa-house"></i>
            <span>Accueil</span>
          </a>
          @if (auth.isAuthenticated()) {
            <a routerLink="/events" routerLinkActive="active-link">
              <i class="fa-solid fa-calendar-days"></i>
              <span>Événements</span>
            </a>
            <a routerLink="/clubs" routerLinkActive="active-link">
              <i class="fa-solid fa-users"></i>
              <span>Clubs</span>
            </a>
            <a routerLink="/venues" routerLinkActive="active-link">
              <i class="fa-solid fa-building"></i>
              <span>Salles</span>
            </a>
          } @else {
            <a routerLink="/about" routerLinkActive="active-link">
              <i class="fa-solid fa-circle-info"></i>
              <span>À propos</span>
            </a>
            <a routerLink="/how-it-works" routerLinkActive="active-link">
              <i class="fa-solid fa-list-check"></i>
              <span>Fonctionnement</span>
            </a>
            <a routerLink="/benefits" routerLinkActive="active-link">
              <i class="fa-solid fa-star"></i>
              <span>Avantages</span>
            </a>
            <a routerLink="/faq" routerLinkActive="active-link">
              <i class="fa-solid fa-circle-question"></i>
              <span>FAQ</span>
            </a>
          }
          <a routerLink="/contact" routerLinkActive="active-link">
            <i class="fa-regular fa-envelope"></i>
            <span>Contact</span>
          </a>
        </nav>

        <div class="user-actions">
          <div class="nav-search-wrap" [class.is-open]="searchOpen()">
            @if (!searchOpen()) {
              <button
                type="button"
                class="nav-icon-btn"
                aria-label="Ouvrir la recherche"
                (click)="openSearch()"
              >
                <i class="fa-solid fa-magnifying-glass"></i>
              </button>
            } @else {
              <div class="nav-search">
                <button
                  type="button"
                  class="search-submit"
                  aria-label="Lancer la recherche"
                  (click)="goSearch()"
                >
                  <i class="fa-solid fa-magnifying-glass"></i>
                </button>
                <input
                  #navSearchInput
                  type="text"
                  [ngModel]="searchText()"
                  (ngModelChange)="searchText.set($event)"
                  (keyup.enter)="goSearch()"
                  (keyup.escape)="closeSearch()"
                  placeholder="Rechercher..."
                  aria-label="Rechercher un événement"
                />
                <button
                  type="button"
                  class="search-clear"
                  (click)="closeSearch()"
                  aria-label="Fermer la recherche"
                >
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
            }
          </div>

          @if (auth.isAuthenticated()) {
            <button
              type="button"
              [matMenuTriggerFor]="userMenu"
              class="user-avatar-btn"
              [attr.aria-label]="'Compte de ' + auth.displayName()"
              [title]="auth.displayName()"
            >
              <i class="fa-solid fa-user"></i>
              <span class="online-dot" aria-hidden="true"></span>
            </button>
            <mat-menu #userMenu="matMenu" xPosition="before">
              <div class="menu-header">
                <div class="menu-user-row">
                  <span class="menu-avatar">{{ initials() }}</span>
                  <div class="menu-user-meta">
                    <strong>{{ auth.displayName() }}</strong>
                    <small>{{ auth.currentUser()?.email || auth.currentUser()?.username }}</small>
                  </div>
                </div>
              </div>
              <mat-divider />
              <a mat-menu-item routerLink="/profile">
                <i class="fa-solid fa-id-badge menu-fa"></i>
                <span>Mon profil</span>
              </a>
              <a mat-menu-item routerLink="/student/registrations">
                <i class="fa-solid fa-clipboard-check menu-fa"></i>
                <span>Mes inscriptions</span>
              </a>
              <a mat-menu-item routerLink="/student/tickets">
                <i class="fa-solid fa-ticket menu-fa"></i>
                <span>Mes billets QR</span>
              </a>
              @if (auth.isClubManager() && !auth.isAdmin()) {
                <mat-divider />
                <div class="menu-section-label">Espace Club</div>
                <a mat-menu-item routerLink="/club">
                  <i class="fa-solid fa-people-group menu-fa"></i>
                  <span>Espace Club</span>
                </a>
              }
              @if (auth.isAdmin()) {
                <mat-divider />
                <div class="menu-section-label">Contrôle Admin</div>
                <a mat-menu-item routerLink="/admin">
                  <i class="fa-solid fa-shield-halved menu-fa"></i>
                  <span>Interface de contrôle</span>
                </a>
                <a mat-menu-item routerLink="/ml">
                  <i class="fa-solid fa-brain menu-fa"></i>
                  <span>IA &amp; Prédictions</span>
                </a>
                <a mat-menu-item routerLink="/club">
                  <i class="fa-solid fa-people-group menu-fa"></i>
                  <span>Gestion des clubs</span>
                </a>
              }
              <mat-divider />
              <button mat-menu-item (click)="auth.logout()">
                <i class="fa-solid fa-right-from-bracket menu-fa"></i>
                <span>Se déconnecter</span>
              </button>
            </mat-menu>
          } @else {
            <button mat-stroked-button class="login-btn" (click)="auth.login()">
              <i class="fa-solid fa-right-to-bracket"></i>
              Connexion
            </button>
            <button mat-flat-button class="ce-btn-gradient join-btn" (click)="auth.register()">
              <i class="fa-solid fa-user-plus"></i>
              Rejoindre
            </button>
          }

          <button
            type="button"
            class="nav-icon-btn mobile-toggle"
            aria-label="Menu mobile"
            (click)="mobileOpen.set(!mobileOpen())"
          >
            <i class="fa-solid" [class.fa-xmark]="mobileOpen()" [class.fa-bars]="!mobileOpen()"></i>
          </button>
        </div>
      </div>

      @if (mobileOpen()) {
        <div class="mobile-drawer">
          <a routerLink="/" (click)="mobileOpen.set(false)">
            <i class="fa-solid fa-house"></i> Accueil
          </a>
          @if (auth.isAuthenticated()) {
            <div class="mobile-search">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                [ngModel]="searchText()"
                (ngModelChange)="searchText.set($event)"
                (keyup.enter)="goSearch(); mobileOpen.set(false)"
                placeholder="Rechercher un événement..."
              />
            </div>
            <a routerLink="/events" (click)="mobileOpen.set(false)">
              <i class="fa-solid fa-calendar-days"></i> Événements
            </a>
            <a routerLink="/clubs" (click)="mobileOpen.set(false)">
              <i class="fa-solid fa-users"></i> Clubs
            </a>
            <a routerLink="/venues" (click)="mobileOpen.set(false)">
              <i class="fa-solid fa-building"></i> Salles
            </a>
            <a routerLink="/profile" (click)="mobileOpen.set(false)">
              <i class="fa-solid fa-id-badge"></i> Mon profil
            </a>
            @if (auth.isClubManager() && !auth.isAdmin()) {
              <a routerLink="/club" (click)="mobileOpen.set(false)">
                <i class="fa-solid fa-people-group"></i> Espace Club
              </a>
            }
          } @else {
            <a routerLink="/about" (click)="mobileOpen.set(false)">
              <i class="fa-solid fa-circle-info"></i> À propos
            </a>
            <a routerLink="/how-it-works" (click)="mobileOpen.set(false)">
              <i class="fa-solid fa-list-check"></i> Fonctionnement
            </a>
            <a routerLink="/benefits" (click)="mobileOpen.set(false)">
              <i class="fa-solid fa-star"></i> Avantages
            </a>
            <a routerLink="/faq" (click)="mobileOpen.set(false)">
              <i class="fa-solid fa-circle-question"></i> FAQ
            </a>
          }
          <a routerLink="/contact" (click)="mobileOpen.set(false)">
            <i class="fa-regular fa-envelope"></i> Contact
          </a>
          @if (!auth.isAuthenticated()) {
            <button type="button" class="drawer-auth-btn" (click)="mobileOpen.set(false); auth.login()">
              <i class="fa-solid fa-right-to-bracket"></i> Connexion
            </button>
            <button type="button" class="drawer-auth-btn" (click)="mobileOpen.set(false); auth.register()">
              <i class="fa-solid fa-user-plus"></i> Rejoindre
            </button>
          }
        </div>
      }
    </header>
  `,
  styles: [
    `
      .ce-navbar {
        position: sticky; top: 0; z-index: 1000; padding: 12px 18px 6px;
        background: linear-gradient(180deg, rgba(12, 16, 29, 0.92) 0%, rgba(12, 16, 29, 0) 100%);
      }
      .toolbar-shell {
        max-width: 1360px; margin: 0 auto; height: 62px; padding: 0 12px 0 16px;
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        border-radius: 999px; background: rgba(17, 23, 42, 0.82);
        border: 1px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 14px 38px rgba(2, 6, 23, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.08);
        backdrop-filter: blur(22px);
      }
      .brand { display: inline-flex; align-items: center; gap: 9px; text-decoration: none; color: #f8fafc; flex-shrink: 0; }
      .brand-logo { width: 38px; height: 38px; object-fit: contain; filter: drop-shadow(0 4px 12px rgba(168, 85, 247, 0.45)); }
      .brand-wordmark { display: flex; flex-direction: column; line-height: 1; }
      .brand-main { font-weight: 800; font-size: 0.95rem; letter-spacing: 0.05em; color: #ffffff; }
      .brand-sub { font-size: 0.54rem; font-weight: 600; letter-spacing: 0.34em; color: #94a3b8; margin-top: 2px; }
      .nav-links { display: flex; align-items: center; gap: 2px; overflow-x: auto; scrollbar-width: none; }
      .nav-links::-webkit-scrollbar { display: none; }
      .nav-links a {
        display: inline-flex; align-items: center; gap: 6px; text-decoration: none;
        color: #cbd5e1; font-weight: 500; font-size: 0.82rem; padding: 6px 10px;
        border-radius: 999px; border: 1px solid transparent; white-space: nowrap; transition: all 0.16s ease;
      }
      .nav-links a i { font-size: 0.78rem; opacity: 0.85; }
      .nav-links a:hover { color: #ffffff; background: rgba(255, 255, 255, 0.08); }
      .nav-links a.active-link {
        color: #ffffff; font-weight: 600;
        background: linear-gradient(135deg, rgba(168, 85, 247, 0.24), rgba(249, 115, 22, 0.18));
        border-color: rgba(168, 85, 247, 0.42);
      }
      .user-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
      .nav-search-wrap { display: flex; align-items: center; }
      .nav-search {
        display: flex; align-items: center; gap: 8px; width: 225px; height: 36px; padding: 0 12px;
        border-radius: 999px; background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(168, 85, 247, 0.65);
        animation: expandSearch 0.18s ease-out;
      }
      @keyframes expandSearch {
        from { width: 36px; opacity: 0.5; }
        to { width: 225px; opacity: 1; }
      }
      .search-submit { background: transparent; border: none; color: #c084fc; cursor: pointer; padding: 0; display: inline-flex; font-size: 0.84rem; }
      .nav-search input { flex: 1; min-width: 0; border: none; outline: none; background: transparent; color: #f8fafc; font-size: 0.82rem; }
      .nav-search input::placeholder { color: #94a3b8; }
      .search-clear { background: transparent; border: none; color: #94a3b8; cursor: pointer; padding: 0; display: inline-flex; }
      .search-clear:hover { color: #ffffff; }
      .nav-icon-btn {
        width: 36px; height: 36px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer; color: #cbd5e1; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12);
        transition: all 0.16s ease;
      }
      .nav-icon-btn:hover { color: #ffffff; border-color: rgba(168, 85, 247, 0.55); background: rgba(168, 85, 247, 0.16); }
      .user-avatar-btn {
        position: relative; width: 38px; height: 38px; border-radius: 50%;
        display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
        color: #ffffff; background: var(--ce-gradient); border: 1px solid rgba(255, 255, 255, 0.28);
        box-shadow: 0 6px 18px rgba(168, 85, 247, 0.35); transition: transform 0.16s ease, box-shadow 0.16s ease;
      }
      .user-avatar-btn:hover { transform: translateY(-1px); box-shadow: 0 8px 22px rgba(168, 85, 247, 0.5); }
      .user-avatar-btn i { font-size: 0.92rem; }
      .online-dot { position: absolute; right: 0; bottom: 0; width: 9px; height: 9px; border-radius: 50%; background: #22c55e; border: 2px solid #131a2e; }
      .menu-user-row { display: flex; align-items: center; gap: 10px; }
      .menu-avatar { width: 34px; height: 34px; border-radius: 50%; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; background: var(--ce-gradient); color: #ffffff; font-size: 0.78rem; font-weight: 700; }
      .menu-user-meta strong, .menu-user-meta small { display: block; line-height: 1.25; }
      .menu-section-label { padding: 8px 16px 2px; font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #c084fc; }
      .menu-fa { margin-right: 10px; color: #f472b6; width: 16px; text-align: center; }
      .login-btn { border-radius: 999px !important; height: 34px; padding: 0 13px !important; border-color: rgba(255, 255, 255, 0.22) !important; color: #f8fafc !important; background: rgba(255, 255, 255, 0.05); font-size: 0.82rem !important; }
      .join-btn { height: 34px; padding: 0 14px !important; border-radius: 999px !important; font-size: 0.82rem !important; }
      .menu-header { padding: 12px 16px; display: flex; flex-direction: column; gap: 6px; min-width: 220px; max-width: 270px; color: #f8fafc; }
      .menu-header small { color: #94a3b8; }
      .mobile-toggle { display: none; }
      .mobile-drawer { max-width: 1360px; margin: 8px auto 0; display: flex; flex-direction: column; gap: 4px; padding: 12px 16px; border-radius: 18px; background: rgba(17, 23, 42, 0.96); border: 1px solid rgba(255, 255, 255, 0.12); backdrop-filter: blur(18px); }
      .mobile-search { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12); margin-bottom: 6px; color: #94a3b8; }
      .mobile-search input { flex: 1; border: none; outline: none; background: transparent; color: #ffffff; font-size: 0.9rem; }
      .mobile-drawer a, .drawer-auth-btn { display: flex; align-items: center; gap: 10px; text-decoration: none; color: #e2e8f0; font-weight: 500; padding: 9px 12px; border-radius: 10px; background: transparent; border: none; font-size: 0.92rem; cursor: pointer; text-align: left; }
      .mobile-drawer a i, .drawer-auth-btn i { width: 18px; color: #c084fc; }
      .mobile-drawer a:hover, .drawer-auth-btn:hover { background: rgba(255, 255, 255, 0.08); }
      @media (max-width: 1180px) {
        .nav-links, .join-btn, .login-btn, .nav-search-wrap { display: none; }
        .mobile-toggle { display: inline-flex; }
      }
      @media (max-width: 600px) {
        .ce-navbar { padding: 10px 12px 4px; }
        .toolbar-shell { padding: 0 10px 0 14px; }
      }
    `,
  ],
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  @ViewChild('navSearchInput') navSearchInput?: ElementRef<HTMLInputElement>;
  readonly mobileOpen = signal(false);
  readonly searchOpen = signal(false);
  readonly searchText = signal('');

  initials(): string {
    const name = this.auth.displayName().trim();
    return name ? name.slice(0, 2).toUpperCase() : 'CE';
  }

  openSearch(): void {
    this.searchOpen.set(true);
    setTimeout(() => this.navSearchInput?.nativeElement.focus(), 40);
  }

  closeSearch(): void {
    this.searchText.set('');
    this.searchOpen.set(false);
  }

  goSearch(): void {
    const q = this.searchText().trim();
    void this.router.navigate(['/events'], q ? { queryParams: { q } } : {});
  }
}
