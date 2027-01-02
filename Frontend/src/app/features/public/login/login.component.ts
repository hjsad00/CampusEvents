import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterLink, MatButtonModule],
  template: `
    <div class="signin-stage">
      <div class="orbital-glow" aria-hidden="true"></div>
      <svg class="constellation" viewBox="0 0 900 600" aria-hidden="true">
        <g stroke="rgba(168,85,247,0.35)" stroke-width="1" fill="none">
          <line x1="170" y1="220" x2="290" y2="155" />
          <line x1="290" y1="155" x2="245" y2="330" />
          <line x1="170" y1="220" x2="245" y2="330" />
          <line x1="245" y1="330" x2="190" y2="425" />
          <line x1="635" y1="145" x2="740" y2="230" />
          <line x1="740" y1="230" x2="680" y2="380" />
          <line x1="635" y1="145" x2="680" y2="380" />
        </g>
        <g fill="#fb923c">
          <circle cx="170" cy="220" r="3" />
          <circle cx="245" cy="330" r="2.5" />
          <circle cx="740" cy="230" r="3" />
        </g>
        <g fill="#c084fc">
          <circle cx="290" cy="155" r="3" />
          <circle cx="635" cy="145" r="3" />
          <circle cx="680" cy="380" r="2.5" />
        </g>
      </svg>

      <div class="signin-card">
        <div class="brand-head">
          <img src="images/campus-logo.png" alt="CampusEvents" class="logo-3d" />
          <span class="brand-title">CAMPUS</span>
          <span class="brand-sub">EVENTS</span>
        </div>

        <div class="mode-switch" role="tablist" aria-label="Connexion ou Inscription">
          <button type="button" [class.active]="mode() === 'signin'" (click)="mode.set('signin')">
            Connexion
          </button>
          <button type="button" [class.active]="mode() === 'signup'" (click)="mode.set('signup')">
            Inscription
          </button>
        </div>

        <h1>{{ mode() === 'signin' ? 'Connexion requise' : 'Créer un compte' }}</h1>
        <p class="subtitle">
          {{
            mode() === 'signin'
              ? 'Authentifiez-vous en une étape pour accéder à vos inscriptions et billets.'
              : 'Rejoignez la plateforme universitaire CampusEvents en quelques secondes.'
          }}
        </p>

        @if (!auth.keycloakAvailable()) {
          <div class="alert-box">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span><strong>Authentification indisponible :</strong> {{ auth.keycloakError() }}</span>
          </div>
        }

        <button type="button" mat-flat-button class="ce-btn-gradient submit-btn" (click)="submitAuth()">
          <i class="fa-solid" [class.fa-right-to-bracket]="mode() === 'signin'" [class.fa-user-plus]="mode() === 'signup'"></i>
          {{ mode() === 'signin' ? 'Se connecter' : 'Créer un compte' }}
        </button>

        <div class="divider-line">
          <span>{{ mode() === 'signin' ? 'ou continuer avec' : "ou s'inscrire avec" }}</span>
        </div>

        <div class="social-grid">
          <button type="button" class="social-btn" (click)="submitAuth()">
            <i class="fa-brands fa-google google-ic"></i>
            <span>Google</span>
          </button>
          <button type="button" class="social-btn" (click)="submitAuth()">
            <i class="fa-brands fa-facebook-f fb-ic"></i>
            <span>Facebook</span>
          </button>
        </div>

        <p class="signup-note">
          @if (mode() === 'signin') {
            Pas encore de compte ?
            <button type="button" class="link-btn" (click)="mode.set('signup')">S'inscrire</button>
          } @else {
            Déjà un compte ?
            <button type="button" class="link-btn" (click)="mode.set('signin')">Se connecter</button>
          }
        </p>

        <div class="card-foot">
          <span class="kc-chip">
            <i class="fa-solid fa-lock"></i> Session sécurisée OIDC / PKCE
          </span>
          <a routerLink="/" class="back-home">
            <i class="fa-solid fa-arrow-left"></i> Accueil
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .signin-stage { position: relative; min-height: calc(100vh - 96px); display: flex; align-items: center; justify-content: center; padding: 28px 16px 56px; overflow: hidden; }
      .orbital-glow {
        position: absolute; width: 520px; height: 520px; border-radius: 50%;
        background: radial-gradient(circle at 28% 50%, rgba(249, 115, 22, 0.36), transparent 52%),
                    radial-gradient(circle at 72% 45%, rgba(168, 85, 247, 0.42), transparent 54%),
                    radial-gradient(circle at 58% 72%, rgba(56, 189, 248, 0.25), transparent 50%);
        filter: blur(26px); pointer-events: none; z-index: 0;
      }
      .constellation { position: absolute; width: 860px; max-width: 110vw; opacity: 0.85; pointer-events: none; z-index: 0; }
      .signin-card {
        position: relative; z-index: 1; width: 100%; max-width: 410px; padding: 30px 28px 22px;
        border-radius: 24px; background: rgba(20, 26, 46, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.16);
        box-shadow: 0 28px 64px rgba(2, 6, 23, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(24px); text-align: center;
      }
      .brand-head { display: flex; flex-direction: column; align-items: center; margin-bottom: 12px; }
      .logo-3d { width: 66px; height: 66px; object-fit: contain; margin-bottom: 8px; filter: drop-shadow(0 8px 22px rgba(168, 85, 247, 0.5)); }
      .brand-title { font-weight: 800; font-size: 1.05rem; letter-spacing: 0.08em; color: #ffffff; }
      .brand-sub { font-size: 0.6rem; font-weight: 600; letter-spacing: 0.36em; color: #94a3b8; margin-top: 2px; }
      .mode-switch { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; margin: 12px 0 16px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; }
      .mode-switch button { background: transparent; border: none; color: #94a3b8; font-weight: 600; font-size: 0.84rem; padding: 8px; border-radius: 9px; cursor: pointer; transition: all 0.15s ease; }
      .mode-switch button.active { background: rgba(255, 255, 255, 0.12); color: #ffffff; }
      .signin-card h1 { margin: 4px 0 6px; font-size: 1.55rem; font-weight: 800; color: #ffffff; }
      .subtitle { margin: 0 0 22px; font-size: 0.88rem; color: #94a3b8; line-height: 1.5; }
      .alert-box { display: flex; align-items: center; gap: 8px; text-align: left; background: rgba(239, 68, 68, 0.16); border: 1px solid rgba(248, 113, 113, 0.35); color: #fecaca; padding: 10px 12px; border-radius: 12px; font-size: 0.82rem; margin-bottom: 16px; }
      .submit-btn { width: 100%; height: 46px; font-size: 0.96rem !important; background: linear-gradient(95deg, #f97316 0%, #ec4899 50%, #7c3aed 100%) !important; }
      .divider-line { display: flex; align-items: center; gap: 12px; margin: 18px 0 14px; color: #64748b; font-size: 0.78rem; }
      .divider-line::before, .divider-line::after { content: ''; flex: 1; height: 1px; background: rgba(255, 255, 255, 0.1); }
      .social-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .social-btn { height: 40px; border-radius: 11px; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.05); color: #f8fafc; font-weight: 600; font-size: 0.86rem; display: inline-flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; }
      .social-btn:hover { background: rgba(255, 255, 255, 0.11); border-color: rgba(255, 255, 255, 0.28); }
      .google-ic { color: #fbbf24; }
      .fb-ic { color: #3b82f6; }
      .signup-note { margin: 16px 0 14px; font-size: 0.82rem; color: #94a3b8; }
      .link-btn { background: transparent; border: none; color: #93c5fd; font-size: 0.8rem; font-weight: 600; cursor: pointer; padding: 0; }
      .link-btn:hover { color: #ffffff; text-decoration: underline; }
      .card-foot { display: flex; justify-content: space-between; align-items: center; padding-top: 12px; border-top: 1px solid rgba(255, 255, 255, 0.08); font-size: 0.74rem; color: #64748b; }
      .kc-chip { display: inline-flex; align-items: center; gap: 5px; }
      .back-home { text-decoration: none; color: #94a3b8; display: inline-flex; align-items: center; gap: 5px; }
      .back-home:hover { color: #ffffff; }
    `,
  ],
})
export class LoginComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly mode = signal<'signin' | 'signup'>('signin');

  ngOnInit(): void {
    const routeMode = this.route.snapshot.data['mode'] as string | undefined;
    const queryMode = this.route.snapshot.queryParamMap.get('mode');
    if (routeMode === 'signup' || queryMode === 'signup') {
      this.mode.set('signup');
    }
  }

  submitAuth(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/';
    if (this.mode() === 'signup') {
      void this.auth.register(returnUrl);
    } else {
      void this.auth.login(returnUrl);
    }
  }
}
