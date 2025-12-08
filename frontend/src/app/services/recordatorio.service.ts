import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface RecordatorioPadre {
  id: number;
  padre_id: number;
  hijo_id: number;
  grupo_familiar_id: number;
  mensaje: string;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
  padre?: {
    id: number;
    nombre: string;
    apellidos?: string;
  };
  hijo?: {
    id: number;
    nombre: string;
    apellidos?: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class RecordatorioService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  obtenerRecordatorioDiario(): Observable<{ success: boolean; data: { tareas_pendientes: number; mensaje: string } }> {
    return this.http.get<{ success: boolean; data: { tareas_pendientes: number; mensaje: string } }>(`${this.apiUrl}/recordatorios/diario`);
  }

  obtenerResumenSemanal(): Observable<{ success: boolean; data: { resumen: any } }> {
    return this.http.get<{ success: boolean; data: { resumen: any } }>(`${this.apiUrl}/recordatorios/semanal`);
  }

  crearRecordatorio(hijo_id: number, mensaje: string): Observable<{ success: boolean; message: string; data: { recordatorio: RecordatorioPadre } }> {
    return this.http.post<{ success: boolean; message: string; data: { recordatorio: RecordatorioPadre } }>(
      `${this.apiUrl}/recordatorios/padre`,
      { hijo_id, mensaje }
    );
  }

  obtenerRecordatoriosPorHijo(hijo_id?: number): Observable<{ success: boolean; data: { recordatorios: RecordatorioPadre[] } }> {
    let params = new HttpParams();
    if (hijo_id) {
      params = params.set('hijo_id', hijo_id.toString());
    }
    return this.http.get<{ success: boolean; data: { recordatorios: RecordatorioPadre[] } }>(
      `${this.apiUrl}/recordatorios/padre`,
      { params }
    );
  }

  eliminarRecordatorio(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/recordatorios/padre/${id}`
    );
  }
}

