import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface PlantillaTarea {
  id: number;
  grupo_familiar_id: number;
  creado_por: number;
  titulo: string;
  descripcion?: string;
  duracion_minutos?: number;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
  creador?: {
    id: number;
    nombre: string;
    apellidos?: string;
  };
}

export interface AsignacionPlantillaTarea {
  id: number;
  plantilla_tarea_id: number;
  asignado_a: number;
  hora?: string;
  lunes: boolean;
  martes: boolean;
  miercoles: boolean;
  jueves: boolean;
  viernes: boolean;
  sabado: boolean;
  domingo: boolean;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
  plantilla?: PlantillaTarea;
  hijo?: {
    id: number;
    nombre: string;
    apellidos?: string;
  };
}

export interface CrearPlantillaRequest {
  titulo: string;
  descripcion?: string;
  duracion_minutos?: number;
}

export interface AsignarPlantillaRequest {
  plantilla_id: number;
  asignado_a: number;
  hora?: string;
  lunes?: boolean;
  martes?: boolean;
  miercoles?: boolean;
  jueves?: boolean;
  viernes?: boolean;
  sabado?: boolean;
  domingo?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class PlantillaTareaService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  crearPlantilla(plantilla: CrearPlantillaRequest): Observable<{ success: boolean; message: string; data: { plantilla: PlantillaTarea } }> {
    return this.http.post<{ success: boolean; message: string; data: { plantilla: PlantillaTarea } }>(
      `${this.apiUrl}/plantillas-tareas`,
      plantilla
    );
  }

  listarPlantillas(): Observable<{ success: boolean; data: { plantillas: PlantillaTarea[] } }> {
    return this.http.get<{ success: boolean; data: { plantillas: PlantillaTarea[] } }>(
      `${this.apiUrl}/plantillas-tareas`
    );
  }

  buscarPlantillas(busqueda: string): Observable<{ success: boolean; data: { plantillas: PlantillaTarea[] } }> {
    const params = new HttpParams().set('busqueda', busqueda);
    return this.http.get<{ success: boolean; data: { plantillas: PlantillaTarea[] } }>(
      `${this.apiUrl}/plantillas-tareas/buscar`,
      { params }
    );
  }

  actualizarPlantilla(id: number, plantilla: Partial<CrearPlantillaRequest>): Observable<{ success: boolean; message: string; data: { plantilla: PlantillaTarea } }> {
    return this.http.put<{ success: boolean; message: string; data: { plantilla: PlantillaTarea } }>(
      `${this.apiUrl}/plantillas-tareas/${id}`,
      plantilla
    );
  }

  eliminarPlantilla(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/plantillas-tareas/${id}`
    );
  }

  asignarPlantilla(asignacion: AsignarPlantillaRequest): Observable<{ success: boolean; message: string; data: { asignacion: AsignacionPlantillaTarea } }> {
    return this.http.post<{ success: boolean; message: string; data: { asignacion: AsignacionPlantillaTarea } }>(
      `${this.apiUrl}/plantillas-tareas/asignar`,
      asignacion
    );
  }

  listarAsignaciones(hijo_id?: number): Observable<{ success: boolean; data: { asignaciones: AsignacionPlantillaTarea[] } }> {
    let params = new HttpParams();
    if (hijo_id) {
      params = params.set('hijo_id', hijo_id.toString());
    }
    return this.http.get<{ success: boolean; data: { asignaciones: AsignacionPlantillaTarea[] } }>(
      `${this.apiUrl}/plantillas-tareas/asignaciones`,
      { params }
    );
  }

  actualizarAsignacion(id: number, asignacion: Partial<AsignarPlantillaRequest>): Observable<{ success: boolean; message: string; data: { asignacion: AsignacionPlantillaTarea } }> {
    return this.http.put<{ success: boolean; message: string; data: { asignacion: AsignacionPlantillaTarea } }>(
      `${this.apiUrl}/plantillas-tareas/asignaciones/${id}`,
      asignacion
    );
  }

  eliminarAsignacion(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/plantillas-tareas/asignaciones/${id}`
    );
  }
}








