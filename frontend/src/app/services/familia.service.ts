import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface MiembroFamilia {
  id: number;
  nombre: string;
  apellidos?: string;
  email: string;
  tipo_usuario: 'padre' | 'hijo';
  fecha_nacimiento?: string;
  rol_en_familia: string;
  grupo_familiar_id: number;
  grupo_nombre: string;
}

export interface FamiliaResponse {
  grupos: Array<{ id: number; nombre: string; descripcion?: string }>;
  miembros: MiembroFamilia[];
  hijos: MiembroFamilia[];
  padres: MiembroFamilia[];
}

@Injectable({
  providedIn: 'root'
})
export class FamiliaService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  obtenerMiFamilia(): Observable<{ success: boolean; data: FamiliaResponse }> {
    return this.http.get<{ success: boolean; data: FamiliaResponse }>(
      `${this.apiUrl}/familia`
    );
  }

  agregarHijo(hijoId: number, grupoFamiliarId: number): Observable<{ success: boolean; message: string; data: { hijo: any } }> {
    return this.http.post<{ success: boolean; message: string; data: { hijo: any } }>(
      `${this.apiUrl}/familia/hijos`,
      { hijo_id: hijoId, grupo_familiar_id: grupoFamiliarId }
    );
  }

  agregarPareja(parejaId: number, grupoFamiliarId: number): Observable<{ success: boolean; message: string; data: { pareja: any } }> {
    return this.http.post<{ success: boolean; message: string; data: { pareja: any } }>(
      `${this.apiUrl}/familia/pareja`,
      { pareja_id: parejaId, grupo_familiar_id: grupoFamiliarId }
    );
  }

  buscarUsuarios(tipo: 'padre' | 'hijo', grupoFamiliarId?: number, busqueda?: string): Observable<{ success: boolean; data: { usuarios: any[] } }> {
    let params = new HttpParams().set('tipo', tipo);
    if (grupoFamiliarId) {
      params = params.set('grupo_familiar_id', grupoFamiliarId.toString());
    }
    if (busqueda) {
      params = params.set('busqueda', busqueda);
    }

    return this.http.get<{ success: boolean; data: { usuarios: any[] } }>(
      `${this.apiUrl}/familia/buscar`,
      { params }
    );
  }

  obtenerTareasPorHijo(hijoId: number): Observable<{ success: boolean; data: { hijo: any; tareas: any[] } }> {
    return this.http.get<{ success: boolean; data: { hijo: any; tareas: any[] } }>(
      `${this.apiUrl}/familia/hijos/${hijoId}/tareas`
    );
  }

  obtenerHijosDePadre(): Observable<{ success: boolean; data: { hijos: Usuario[] } }> {
    return this.http.get<{ success: boolean; data: { hijos: Usuario[] } }>(
      `${this.apiUrl}/familia/hijos`
    );
  }

  /**
   * Obtener tareas de todos los hijos en una sola petición optimizada
   * Resuelve el problema N+1 haciendo una sola consulta en lugar de N queries
   */
  obtenerTareasDeTodosLosHijos(): Observable<{ success: boolean; data: { tareasPorHijo: { [hijoId: number]: { hijo: any; tareas: any[] } } } }> {
    return this.http.get<{ success: boolean; data: { tareasPorHijo: { [hijoId: number]: { hijo: any; tareas: any[] } } } }>(
      `${this.apiUrl}/familia/hijos/tareas`
    );
  }
}

export interface Usuario {
  id: number;
  nombre: string;
  apellidos?: string;
  email: string;
  tipo_usuario: 'padre' | 'hijo';
  fecha_nacimiento?: string;
}

