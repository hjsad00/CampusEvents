import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="page-container login-split">
      <div class="login-brand-side">
        <img src="images/campus-logo.jpg" alt="CampusEvents" class="big-art" />
        <span class="pill">✨ La vie universitaire en mouvement</span>
        <h1>Vivez le campus,<br />un événement à la fois</h1>
        <p>
          Découvrez, participez et organisez la vie étudiante de votre université.
          Tournois, concerts, ateliers et conférences vous attendent.
        </p>
      </div>

      <div class="ce-card login-panel">
        <img src="images/campus-logo.jpg" alt="Logo" class="card-logo" />
        <h2>Connexion</h2>
        <p class="sub">Ravi de vous revoir ! Connectez-vous via Keycloak à votre espace CampusEvents.</p>

        <div class="kc-meta">
          <div><span>Realm</span><strong>{{ realm }}</strong></div>
          <div><span>Client PKCE</span><code>{{ clientId }}</code></div>
          <div><span>API Gateway</span><code>{{ apiUrl }}</code></div>
        </div>

        @if (!auth.keycloakAvailable()) {
          <div class="alert-box">
            <strong>Keycloak indisponible :</strong> {{ auth.keycloakError() }}
          </div>
        }

        <button mat-flat-button class="ce-btn-gradient full-width login-cta" (click)="connect()">
          <mat-icon>login</mat-icon>
          Se connecter avec Keycloak
        </button>

        <a mat-button routerLink="/" class="back-link">
          <mat-icon>arrow_back</mat-icon>
          Retour à l'accueil
        </a>
      </div>
    </div>
  `,
  styles: [
    `
      .login-split {
        display: grid;
        grid-template-columns: 1.05fr 0.95fr;
        gap: 40px;
        align-items: center;
        padding-top: 32px;
      }
      .big-art {
        width: 280px;
        max-width: 100%;
        mix-blend-mode: multiply;
        display: block;
        margin-bottom: 12px;
      }
      .pill {
        display: inline-block;
        background: #fff7ed;
        border: 1px solid #fed7aa;
        color: #9a3412;
        padding: 5px 12px;
        border-radius: 999px;
        font-size: 0.82rem;
        font-weight: 600;
        margin-bottom: 12px;
      }
      .login-brand-side h1 {
        margin: 0 0 12px;
        font-size: 2.3rem;
        font-weight: 800;
        line-height: 1.15;
      }
      .login-brand-side p {
        color: #475569;
        line-height: 1.6;
        max-width: 480px;
      }
      .login-panel {
        padding: 34px 30px;
        max-width: 440px;
        width: 100%;
        margin: 0 auto;
        text-align: center;
      }
      .card-logo {
        width: 72px;
        mix-blend-mode: multiply;
        margin-bottom: 8px;
      }
      .login-panel h2 {
        margin: 0 0 6px;
        font-size: 1.6rem;
        font-weight: 700;
      }
      .sub {
        color: #64748b;
        font-size: 0.92rem;
        margin-bottom: 20px;
      }
      .kc-meta {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 12px 14px;
        text-align: left;
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.84rem;
        margin-bottom: 20px;
      }
      .kc-meta div {
        display: flex;
        justify-content: space-between;
        gap: 8px;
      }
      .kc-meta span {
        color: #64748b;
      }
      .alert-box {
        background: #fee2e2;
        color: #991b1b;
        padding: 10px 12px;
        border-radius: 10px;
        font-size: 0.85rem;
        margin-bottom: 16px;
        text-align: left;
      }
      .login-cta {
        height: 46px;
        font-size: 1rem !important;
      }
      .back-link {
        margin-top: 12px;
        color: #64748b;
      }
      @media (max-width: 860px) {
        .login-split {
          grid-template-columns: 1fr;
        }
        .login-brand-side {
          display: none;
        }
      }
    `,
  ],
})
export class LoginComponent {
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly apiUrl = environment.apiUrl;
  readonly realm = environment.keycloak.realm;
  readonly clientId = environment.keycloak.clientId;

  connect(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/';
    void this.auth.login(returnUrl);
  }
}
