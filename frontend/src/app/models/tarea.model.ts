export interface Tarea {
  id: number;
  grupo_familiar_id: number;
  asignado_a: number;
  creado_por: number;
  titulo: string;
  descripcion?: string;
  fecha: string;
  hora?: string;
  duracion_minutos?: number;
  estado: 'pendiente' | 'realizada' | 'no_realizada';
  comentario_hijo?: string;
  comentario_padre?: string;
  fecha_realizacion?: string;
  alerta_minutos_antes?: number;
  tipo_meta?: 'diaria' | 'semanal';
  plantilla_tarea_id?: number;
  es_repetitiva?: boolean;
  hijo?: {
    id: number;
    nombre: string;
    apellidos?: string;
  };
  creador?: {
    id: number;
    nombre: string;
    apellidos?: string;
  };
}

export interface CrearTareaRequest {
  grupo_familiar_id: number;
  asignado_a: number;
  titulo: string;
  descripcion?: string;
  fecha: string;
  hora?: string;
  duracion_minutos?: number;
  alerta_minutos_antes?: number;
  tipo_meta?: 'diaria' | 'semanal';
  es_repetitiva?: boolean;
}

export interface ActualizarTareaRequest {
  estado: 'pendiente' | 'realizada' | 'no_realizada';
  comentario_hijo?: string;
}

export interface Estadisticas {
  total: number;
  realizadas: number;
  realizadas_a_tiempo: number;
  realizadas_con_retraso: number;
  no_realizadas: number;
  pendientes: number;
  porcentaje_cumplimiento: string;
  tareas_no_realizadas: Array<{
    id: number;
    titulo: string;
    fecha: string;
    comentario_hijo?: string;
    hijo?: {
      id: number;
      nombre: string;
      apellidos?: string;
    };
  }>;
}


