import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { GatewayFallbackResponse } from '../models/gateway.model';
import { NotificationService } from '../services/notification.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const notifications = inject(NotificationService);

  return next(req).pipe(
    tap((event) => {
      if (event instanceof HttpResponse && event.body && typeof event.body === 'object') {
        const body = event.body as GatewayFallbackResponse;
        if (body.degraded === true) {
          notifications.warning(
            body.message || 'Service temporairement indisponible (Circuit Breaker API Gateway).'
          );
        }
      }
    }),
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        notifications.warning('Session expirée ou non authentifiée. Veuillez vous reconnecter.');
        void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      } else if (error.status === 403) {
        notifications.error('Accès refusé : vous ne disposez pas des droits nécessaires.');
        void router.navigate(['/403']);
      } else if (error.status === 503 || error.status === 504 || error.status === 0) {
        notifications.error(
          'Service temporairement indisponible (API Gateway / Circuit Breaker ouvert ou hors ligne).'
        );
      } else {
        const serverMsg = extractErrorMessage(error);
        notifications.error(serverMsg);
      }

      return throwError(() => error);
    })
  );
};

function extractErrorMessage(error: HttpErrorResponse): string {
  const body = error.error as Record<string, unknown> | string | null | undefined;
  if (typeof body === 'string' && body.trim().length > 0) {
    return body;
  }
  if (body && typeof body === 'object') {
    if (typeof body['message'] === 'string' && body['message']) {
      return body['message'];
    }
    if (typeof body['detail'] === 'string' && body['detail']) {
      return body['detail'];
    }
    if (typeof body['error'] === 'string' && body['error']) {
      return body['error'];
    }
  }
  return `Erreur HTTP ${error.status} sur ${error.url ?? 'API'}`;
}
