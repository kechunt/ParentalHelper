import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PuntosEstrellas, ComparacionSemanal, Logro } from '../models/gamificacion.model';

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

  obtenerTodosLosLogros(incluirInactivos: boolean = false): Observable<{ success: boolean; data: { logros: Logro[] } }> {
    const url = incluirInactivos
      ? `${this.apiUrl}/logros?incluir_inactivos=true`
      : `${this.apiUrl}/logros`;
    return this.http.get<{ success: boolean; data: { logros: Logro[] } }>(url);
  }

  obtenerLogroPorId(id: number): Observable<{ success: boolean; data: { logro: Logro } }> {
    return this.http.get<{ success: boolean; data: { logro: Logro } }>(`${this.apiUrl}/logros/${id}`);
  }

  crearLogro(logro: Partial<Logro>): Observable<{ success: boolean; message: string; data: { logro: Logro } }> {
    return this.http.post<{ success: boolean; message: string; data: { logro: Logro } }>(`${this.apiUrl}/logros`, logro);
  }

  actualizarLogro(id: number, logro: Partial<Logro>): Observable<{ success: boolean; message: string; data: { logro: Logro } }> {
    return this.http.put<{ success: boolean; message: string; data: { logro: Logro } }>(`${this.apiUrl}/logros/${id}`, logro);
  }

  eliminarLogro(id: number, eliminarFisico: boolean = false): Observable<{ success: boolean; message: string }> {
    const url = eliminarFisico
      ? `${this.apiUrl}/logros/${id}?eliminar_fisico=true`
      : `${this.apiUrl}/logros/${id}`;
    return this.http.delete<{ success: boolean; message: string }>(url);
  }
}

