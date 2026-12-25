import { Component, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="status-chip" [class]="cssClass()">{{ status() }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();

  cssClass(): string {
    const val = this.status().toUpperCase();
    if (['ACTIVE', 'PUBLISHED', 'OUVERT', 'CONFIRMED', 'VALID', 'APPROVED', 'SUCCEEDED'].includes(val)) {
      return 'status-success';
    }
    if (['PENDING', 'WAITLISTED', 'QUEUED', 'RUNNING', 'TRAINING', 'MAINTENANCE'].includes(val)) {
      return 'status-warning';
    }
    if (['SUSPENDED', 'CANCELLED', 'REJECTED', 'CLOSED', 'FAILED'].includes(val)) {
      return 'status-danger';
    }
    return 'status-info';
  }
}
