import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SolicitudRevision, CrearSolicitudRevisionRequest, ResponderSolicitudRevisionRequest } from '../models/solicitud-revision.model';

@Injectable({
  providedIn: 'root'
})
export class SolicitudRevisionService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  crearSolicitud(solicitud: CrearSolicitudRevisionRequest): Observable<{ success: boolean; message: string; data: { solicitud: SolicitudRevision } }> {
    return this.http.post<{ success: boolean; message: string; data: { solicitud: SolicitudRevision } }>(
      `${this.apiUrl}/solicitudes-revision`,
      solicitud
    );
  }

  listarSolicitudes(filtros?: {
    hijo_id?: number;
    estado?: string;
  }): Observable<{ success: boolean; data: { solicitudes: SolicitudRevision[] } }> {
    let params = new HttpParams();
    if (filtros?.hijo_id) {
      params = params.set('hijo_id', filtros.hijo_id.toString());
    }
    if (filtros?.estado) {
      params = params.set('estado', filtros.estado);
    }

    return this.http.get<{ success: boolean; data: { solicitudes: SolicitudRevision[] } }>(
      `${this.apiUrl}/solicitudes-revision`,
      { params }
    );
  }

  responderSolicitud(id: number, respuesta: ResponderSolicitudRevisionRequest): Observable<{ success: boolean; message: string; data: { solicitud: SolicitudRevision } }> {
    return this.http.patch<{ success: boolean; message: string; data: { solicitud: SolicitudRevision } }>(
      `${this.apiUrl}/solicitudes-revision/${id}/responder`,
      respuesta
    );
  }

  obtenerSolicitudes(): Observable<{ success: boolean; data: { solicitudes: SolicitudRevision[] } }> {
    return this.listarSolicitudes();
  }
}
