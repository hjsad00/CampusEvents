import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [MatButtonModule, RouterLink],
  template: `
    <div class="page-container error-center">
      <div class="ce-card error-card">
        <i class="fa-solid fa-shield-halved big-icon"></i>
        <h1>403 — Accès refusé</h1>
        <p>Vous n'avez pas les rôles Keycloak requis pour accéder à cette section.</p>
        <a mat-flat-button class="ce-btn-gradient" routerLink="/">Retour à l'accueil</a>
      </div>
    </div>
  `,
  styles: [
    `
      .error-center {
        display: flex;
        justify-content: center;
        padding-top: 64px;
      }
      .error-card {
        max-width: 440px;
        width: 100%;
        text-align: center;
        padding: 36px 28px;
      }
      .big-icon {
        font-size: 52px;
        color: #f472b6;
        display: block;
        margin: 0 auto 14px;
      }
      .error-card h1 { color: #ffffff; }
      .error-card p { color: var(--ce-muted); }
    `,
  ],
})
export class ForbiddenComponent {}
