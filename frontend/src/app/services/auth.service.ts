import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { LoginRequest, RegisterRequest, AuthResponse, Usuario } from '../models/usuario.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = environment.apiUrl;
  private currentUserSubject = new BehaviorSubject<Usuario | null>(this.getStoredUser());
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  register(data: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, data).pipe(
      tap(response => {
        if (response.success) {
          this.setAuthData(
            response.data.usuario,
            response.data.token,
            response.data.refreshToken
          );
        }
      })
    );
  }

  login(data: LoginRequest): Observable<AuthResponse> {
    const loginIdentifier = (data.email || data.username || '').toString();
    const loginData = loginIdentifier.includes('@')
      ? { email: loginIdentifier, password: data.password }
      : { username: loginIdentifier, password: data.password };

    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, loginData).pipe(
      tap(response => {
        if (response.success && response.data) {
          this.setAuthData(
            response.data.usuario,
            response.data.token,
            response.data.refreshToken
          );
        }
      })
    );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('usuario');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getRefreshToken(): string | null {
    return localStorage.getItem('refreshToken');
  }

  refreshAccessToken(): Observable<AuthResponse> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return new Observable(observer => {
        observer.error('No hay refresh token disponible');
      });
    }

    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/refresh-token`, {
      refreshToken
    }).pipe(
      tap(response => {
        if (response.success && response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
      })
    );
  }

  getCurrentUser(): Usuario | null {
    const stored = this.getStoredUser();
    if (stored) {
      this.currentUserSubject.next(stored);
      return stored;
    }
    return this.currentUserSubject.value;
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    const user = this.getCurrentUser();
    return !!token && !!user;
  }

  isPadre(): boolean {
    const user = this.getCurrentUser();
    return user?.tipo_usuario === 'padre';
  }

  isHijo(): boolean {
    const user = this.getCurrentUser();
    return user?.tipo_usuario === 'hijo';
  }

  isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.username === 'admin' || user?.email === 'admin@controlparental.com';
  }

  private setAuthData(usuario: Usuario, token: string, refreshToken?: string): void {
    localStorage.setItem('token', token);
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
    }
    localStorage.setItem('usuario', JSON.stringify(usuario));
    this.currentUserSubject.next(usuario);
  }

  private getStoredUser(): Usuario | null {
    const usuarioStr = localStorage.getItem('usuario');
    if (usuarioStr) {
      try {
        return JSON.parse(usuarioStr);
      } catch {
        return null;
      }
    }
    return null;
  }
}


