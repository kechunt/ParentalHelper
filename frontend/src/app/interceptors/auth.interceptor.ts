import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, switchMap, filter, take } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private isRefreshing = false;
  private refreshTokenSubject: BehaviorSubject<any> = new BehaviorSubject<any>(null);

  constructor(
    private authService: AuthService,
    private router: Router,
    private notificationService: NotificationService
  ) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.authService.getToken();

    if (token) {
      request = this.addTokenHeader(request, token);
    }

    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        // Si es un error 401 y no es la ruta de login o refresh-token, intentar refrescar el token
        if (error.status === 401 && !request.url.includes('/login') && !request.url.includes('/refresh-token')) {
          return this.handle401Error(request, next);
        }

        // Manejar otros errores
        if (error.status === 403) {
          this.notificationService.showError('No tienes permisos para realizar esta acción');
        } else if (error.status >= 500) {
          this.notificationService.showError('Error del servidor. Por favor, intenta más tarde');
        }

        return throwError(() => error);
      })
    );
  }

  private addTokenHeader(request: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
    return request.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  private handle401Error(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (!this.isRefreshing) {
      this.isRefreshing = true;
      this.refreshTokenSubject.next(null);

      const refreshToken = this.authService.getRefreshToken();

      if (refreshToken) {
        return this.authService.refreshAccessToken().pipe(
          switchMap((response: any) => {
            this.isRefreshing = false;
            
            if (response.success && response.data.token) {
              this.refreshTokenSubject.next(response.data.token);
              return next.handle(this.addTokenHeader(request, response.data.token));
            }

            // Si el refresh falla, hacer logout
            this.authService.logout();
            if (this.router.url !== '/login') {
              this.notificationService.showError('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
              this.router.navigate(['/login'], { 
                queryParams: { expired: 'true' },
                replaceUrl: true 
              });
            }
            return throwError(() => new Error('Token refresh failed'));
          }),
          catchError((err) => {
            this.isRefreshing = false;
            this.authService.logout();
            if (this.router.url !== '/login') {
              this.notificationService.showError('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
              this.router.navigate(['/login'], { 
                queryParams: { expired: 'true' },
                replaceUrl: true 
              });
            }
            return throwError(() => err);
          })
        );
      } else {
        // No hay refresh token, hacer logout
        this.isRefreshing = false;
        this.authService.logout();
        if (this.router.url !== '/login') {
          this.notificationService.showError('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
          this.router.navigate(['/login'], { 
            queryParams: { expired: 'true' },
            replaceUrl: true 
          });
        }
        return throwError(() => new Error('No refresh token available'));
      }
    } else {
      // Si ya se está refrescando, esperar a que termine y usar el nuevo token
      return this.refreshTokenSubject.pipe(
        filter(token => token !== null),
        take(1),
        switchMap((token) => next.handle(this.addTokenHeader(request, token)))
      );
    }
  }
}


