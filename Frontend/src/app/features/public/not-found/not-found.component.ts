import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [MatButtonModule, RouterLink],
  template: `
    <div class="page-container error-center">
      <div class="ce-card error-card">
        <i class="fa-solid fa-magnifying-glass big-icon"></i>
        <h1>404 — Page introuvable</h1>
        <p>La page demandée n'existe pas ou a été déplacée.</p>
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
        color: #60a5fa;
        display: block;
        margin: 0 auto 14px;
      }
      .error-card h1 { color: #ffffff; }
      .error-card p { color: var(--ce-muted); }
    `,
  ],
})
export class NotFoundComponent {}
