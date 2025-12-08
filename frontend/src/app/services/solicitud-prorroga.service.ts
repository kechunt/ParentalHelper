import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SolicitudProrroga, CrearSolicitudProrrogaRequest, ResponderSolicitudProrrogaRequest } from '../models/solicitud-prorroga.model';

@Injectable({
  providedIn: 'root'
})
export class SolicitudProrrogaService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  crearSolicitud(solicitud: CrearSolicitudProrrogaRequest): Observable<{ success: boolean; message: string; data: { solicitud: SolicitudProrroga } }> {
    return this.http.post<{ success: boolean; message: string; data: { solicitud: SolicitudProrroga } }>(
      `${this.apiUrl}/solicitudes-prorroga`,
      solicitud
    );
  }

  listarSolicitudes(filtros?: {
    hijo_id?: number;
    estado?: string;
  }): Observable<{ success: boolean; data: { solicitudes: SolicitudProrroga[] } }> {
    let params = new HttpParams();
    if (filtros?.hijo_id) {
      params = params.set('hijo_id', filtros.hijo_id.toString());
    }
    if (filtros?.estado) {
      params = params.set('estado', filtros.estado);
    }

    return this.http.get<{ success: boolean; data: { solicitudes: SolicitudProrroga[] } }>(
      `${this.apiUrl}/solicitudes-prorroga`,
      { params }
    );
  }

  responderSolicitud(id: number, respuesta: ResponderSolicitudProrrogaRequest): Observable<{ success: boolean; message: string; data: { solicitud: SolicitudProrroga } }> {
    return this.http.patch<{ success: boolean; message: string; data: { solicitud: SolicitudProrroga } }>(
      `${this.apiUrl}/solicitudes-prorroga/${id}/responder`,
      respuesta
    );
  }

  obtenerSolicitudes(): Observable<{ success: boolean; data: { solicitudes: SolicitudProrroga[] } }> {
    return this.listarSolicitudes();
  }
}
