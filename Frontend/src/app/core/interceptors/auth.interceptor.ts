import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const isApiCall = req.url.startsWith('/api') || req.url.includes('/api/');

  if (!isApiCall) {
    return next(req);
  }

  return from(auth.getValidToken()).pipe(
    switchMap((token) => {
      if (!token) {
        return next(req);
      }
      const cloned = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      });
      return next(cloned);
    })
  );
};
