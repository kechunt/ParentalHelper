import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PuntosEstrellas, ComparacionSemanal } from '../models/gamificacion.model';

@Injectable({
  providedIn: 'root'
})
export class GamificacionService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  obtenerPuntosEstrellas(hijo_id?: number): Observable<{ success: boolean; data: PuntosEstrellas }> {
    let url = `${this.apiUrl}/gamificacion/puntos-estrellas`;
    if (hijo_id) {
      url += `?hijo_id=${hijo_id}`;
    }
    return this.http.get<{ success: boolean; data: PuntosEstrellas }>(url);
  }

  obtenerComparacionSemanal(): Observable<{ success: boolean; data: ComparacionSemanal }> {
    return this.http.get<{ success: boolean; data: ComparacionSemanal }>(`${this.apiUrl}/gamificacion/comparacion-semanal`);
  }

  obtenerLogros(): Observable<{ success: boolean; data: { logros: any[] } }> {
    return this.http.get<{ success: boolean; data: { logros: any[] } }>(`${this.apiUrl}/gamificacion/logros`);
  }
}

