import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Tarea, CrearTareaRequest, ActualizarTareaRequest, Estadisticas } from '../models/tarea.model';

@Injectable({
  providedIn: 'root'
})
export class TareaService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  crearTarea(tarea: CrearTareaRequest): Observable<{ success: boolean; message: string; data: { tarea: Tarea } }> {
    return this.http.post<{ success: boolean; message: string; data: { tarea: Tarea } }>(
      `${this.apiUrl}/tareas`,
      tarea
    );
  }

  listarTareas(filtros?: {
    hijo_id?: number;
    estado?: string;
    fecha_desde?: string;
    fecha_hasta?: string;
    busqueda?: string;
  }): Observable<{ success: boolean; data: { tareas: Tarea[] } }> {
    let params = new HttpParams();
    if (filtros?.hijo_id) {
      params = params.set('hijo_id', filtros.hijo_id.toString());
    }
    if (filtros?.estado) {
      params = params.set('estado', filtros.estado);
    }
    if (filtros?.fecha_desde) {
      params = params.set('fecha_desde', filtros.fecha_desde);
    }
    if (filtros?.fecha_hasta) {
      params = params.set('fecha_hasta', filtros.fecha_hasta);
    }
    if (filtros?.busqueda) {
      params = params.set('busqueda', filtros.busqueda);
    }

    return this.http.get<{ success: boolean; data: { tareas: Tarea[] } }>(
      `${this.apiUrl}/tareas`,
      { params }
    );
  }

  actualizarEstadoTarea(id: number, datos: ActualizarTareaRequest): Observable<{ success: boolean; message: string; data: { tarea: Tarea } }> {
    return this.http.patch<{ success: boolean; message: string; data: { tarea: Tarea } }>(
      `${this.apiUrl}/tareas/${id}`,
      datos
    );
  }

  actualizarTarea(id: number, datos: Partial<CrearTareaRequest>): Observable<{ success: boolean; message: string; data: { tarea: Tarea } }> {
    return this.http.put<{ success: boolean; message: string; data: { tarea: Tarea } }>(
      `${this.apiUrl}/tareas/${id}`,
      datos
    );
  }

  obtenerEstadisticas(filtros?: {
    hijo_id?: number | null;
    periodo?: 'semanal' | 'mensual';
  }): Observable<{ success: boolean; data: { estadisticas: Estadisticas } }> {
    let params = new HttpParams();
    // Solo agregar hijo_id si tiene un valor válido (no null, no undefined, no 0)
    if (filtros?.hijo_id !== null && filtros?.hijo_id !== undefined && filtros?.hijo_id !== 0) {
      params = params.set('hijo_id', filtros.hijo_id.toString());
    }
    if (filtros?.periodo) {
      params = params.set('periodo', filtros.periodo);
    }

    return this.http.get<{ success: boolean; data: { estadisticas: Estadisticas } }>(
      `${this.apiUrl}/tareas/estadisticas`,
      { params }
    );
  }

  obtenerEstadisticasDetalladas(filtros?: {
    hijo_id?: number | null;
    periodo?: 'semanal' | 'mensual' | 'todo';
  }): Observable<{ success: boolean; data: any }> {
    let params = new HttpParams();
    // Solo agregar hijo_id si tiene un valor válido (no null, no undefined, no 0)
    if (filtros?.hijo_id !== null && filtros?.hijo_id !== undefined && filtros?.hijo_id !== 0) {
      params = params.set('hijo_id', filtros.hijo_id.toString());
    }
    if (filtros?.periodo && filtros.periodo !== 'todo') {
      params = params.set('periodo', filtros.periodo);
    }

    return this.http.get<{ success: boolean; data: any }>(
      `${this.apiUrl}/tareas/estadisticas/detalladas`,
      { params }
    );
  }

  obtenerTareas(filtros?: {
    estado?: string;
    fecha_desde?: string;
    fecha_hasta?: string;
  }): Observable<{ success: boolean; data: { tareas: Tarea[] } }> {
    let params = new HttpParams();
    if (filtros?.estado) {
      params = params.set('estado', filtros.estado);
    }
    if (filtros?.fecha_desde) {
      params = params.set('fecha_desde', filtros.fecha_desde);
    }
    if (filtros?.fecha_hasta) {
      params = params.set('fecha_hasta', filtros.fecha_hasta);
    }

    return this.http.get<{ success: boolean; data: { tareas: Tarea[] } }>(
      `${this.apiUrl}/tareas`,
      { params }
    );
  }
}


