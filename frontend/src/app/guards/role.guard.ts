import { Injectable } from '@angular/core';
import { Router, CanActivate, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const requiredRole = route.data['role'] as 'padre' | 'hijo';

    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return false;
    }

    if (requiredRole === 'padre' && !this.authService.isPadre()) {
      this.router.navigate(['/panel-hijo']);
      return false;
    }

    if (requiredRole === 'hijo' && !this.authService.isHijo()) {
      this.router.navigate(['/panel-padre']);
      return false;
    }

    return true;
  }
}


