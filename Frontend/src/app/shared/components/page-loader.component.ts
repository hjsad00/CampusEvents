import { Component, input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-page-loader',
  standalone: true,
  imports: [MatProgressSpinnerModule],
  template: `
    <div class="center-loader" role="status" aria-live="polite">
      <mat-spinner diameter="42" />
      <span>{{ label() }}</span>
    </div>
  `,
})
export class PageLoaderComponent {
  readonly label = input('Chargement des données...');
}
