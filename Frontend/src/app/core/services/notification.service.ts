import { Component, Inject, Injectable, inject } from '@angular/core';
import { MAT_SNACK_BAR_DATA, MatSnackBar, MatSnackBarRef } from '@angular/material/snack-bar';

export type ToastKind = 'success' | 'warning' | 'error';

export interface ToastData {
  kind: ToastKind;
  title: string;
  message: string;
  duration: number;
}

@Component({
  selector: 'app-ce-toast',
  standalone: true,
  template: `
    <div class="ce-toast" [class]="'ce-toast ce-toast-' + data.kind" role="status">
      <span class="ce-toast-ic">
        @switch (data.kind) {
          @case ('success') {
            <i class="fa-solid fa-circle-check"></i>
          }
          @case ('warning') {
            <i class="fa-solid fa-triangle-exclamation"></i>
          }
          @case ('error') {
            <i class="fa-solid fa-circle-xmark"></i>
          }
        }
      </span>

      <div class="ce-toast-body">
        <strong>{{ data.title }}</strong>
        <span>{{ data.message }}</span>
      </div>

      <button type="button" class="ce-toast-close" (click)="ref.dismiss()" aria-label="Fermer">
        <i class="fa-solid fa-xmark"></i>
      </button>

      <div class="ce-toast-bar" [style.animation-duration.ms]="data.duration"></div>
    </div>
  `,
})
export class CeToastComponent {
  readonly ref = inject(MatSnackBarRef<CeToastComponent>);
  constructor(@Inject(MAT_SNACK_BAR_DATA) readonly data: ToastData) {}
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.open('success', 'Succès', message, 3600);
  }

  error(message: string): void {
    this.open('error', 'Erreur', message, 5500);
  }

  warning(message: string): void {
    this.open('warning', 'Attention', message, 4400);
  }

  private open(kind: ToastKind, title: string, message: string, duration: number): void {
    this.snackBar.openFromComponent(CeToastComponent, {
      data: { kind, title, message, duration } satisfies ToastData,
      duration,
      panelClass: ['ce-toast-container'],
      horizontalPosition: 'end',
      verticalPosition: 'top',
    });
  }
}
