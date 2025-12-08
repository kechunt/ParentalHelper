import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface VerificarNotificacionRequest {
  tipo_notificacion: 'solicitud_prorroga' | 'solicitud_revision' | 'tarea_proxima';
  referencia_id: number;
  fecha_hora_referencia?: string;
}

export interface MarcarNotificacionRequest {
  tipo_notificacion: 'solicitud_prorroga' | 'solicitud_revision' | 'tarea_proxima';
  referencia_id: number;
  fecha_hora_referencia?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificacionVistaService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  /**
   * Marcar una notificación como vista
   */
  marcarComoVista(data: MarcarNotificacionRequest): Observable<{ success: boolean; message: string; data: any }> {
    return this.http.post<{ success: boolean; message: string; data: any }>(
      `${this.apiUrl}/notificaciones-vistas`,
      data
    );
  }

  /**
   * Verificar si una notificación ya fue vista
   */
  verificarSiVista(tipo_notificacion: string, referencia_id: number, fecha_hora_referencia?: string): Observable<{ success: boolean; data: { vista: boolean } }> {
    let params = new HttpParams()
      .set('tipo_notificacion', tipo_notificacion)
      .set('referencia_id', referencia_id.toString());

    if (fecha_hora_referencia) {
      params = params.set('fecha_hora_referencia', fecha_hora_referencia);
    }

    return this.http.get<{ success: boolean; data: { vista: boolean } }>(
      `${this.apiUrl}/notificaciones-vistas/verificar`,
      { params }
    );
  }

  /**
   * Verificar múltiples notificaciones a la vez
   */
  verificarMultiples(notificaciones: VerificarNotificacionRequest[]): Observable<{ success: boolean; data: { notificaciones: Array<{ tipo_notificacion: string; referencia_id: number; fecha_hora_referencia: string | null; vista: boolean }> } }> {
    return this.http.post<{ success: boolean; data: { notificaciones: Array<any> } }>(
      `${this.apiUrl}/notificaciones-vistas/verificar-multiples`,
      { notificaciones }
    );
  }
}
