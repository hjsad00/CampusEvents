import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, RouterLink],
  template: `
    <div class="page-container error-center">
      <div class="ce-card error-card">
        <mat-icon class="big-icon">search_off</mat-icon>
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
        font-size: 56px;
        width: 56px;
        height: 56px;
        color: #2563eb;
        margin: 0 auto 12px;
      }
    `,
  ],
})
export class NotFoundComponent {}
