import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Meta, CrearMetaRequest, ActualizarMetaRequest } from '../models/meta.model';

@Injectable({
  providedIn: 'root'
})
export class MetaService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  crearMeta(meta: CrearMetaRequest): Observable<{ success: boolean; message: string; data: { meta: Meta } }> {
    return this.http.post<{ success: boolean; message: string; data: { meta: Meta } }>(
      `${this.apiUrl}/metas`,
      meta
    );
  }

  listarMetas(filtros?: {
    hijo_id?: number;
  }): Observable<{ success: boolean; data: { metas: Meta[] } }> {
    let params = new HttpParams();
    if (filtros?.hijo_id) {
      params = params.set('hijo_id', filtros.hijo_id.toString());
    }

    return this.http.get<{ success: boolean; data: { metas: Meta[] } }>(
      `${this.apiUrl}/metas`,
      { params }
    );
  }

  obtenerMeta(id: number): Observable<{ success: boolean; data: { meta: Meta } }> {
    return this.http.get<{ success: boolean; data: { meta: Meta } }>(
      `${this.apiUrl}/metas/${id}`
    );
  }

  obtenerMetaActual(hijo_id: number): Observable<{ success: boolean; data: { meta: Meta | null } }> {
    return this.http.get<{ success: boolean; data: { meta: Meta | null } }>(
      `${this.apiUrl}/metas/actual/${hijo_id}`
    );
  }

  actualizarMeta(id: number, meta: ActualizarMetaRequest): Observable<{ success: boolean; message: string; data: { meta: Meta } }> {
    return this.http.put<{ success: boolean; message: string; data: { meta: Meta } }>(
      `${this.apiUrl}/metas/${id}`,
      meta
    );
  }

  eliminarMeta(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/metas/${id}`
    );
  }
}
