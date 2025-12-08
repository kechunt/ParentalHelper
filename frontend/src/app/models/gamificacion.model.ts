export interface Logro {
  id: number;
  nombre: string;
  descripcion: string;
  icono: string;
  tipo: 'racha' | 'puntos' | 'cumplimiento' | 'especial';
  requisito: number;
  desbloqueado?: boolean;
  fecha_desbloqueo?: string;
  activo?: boolean;
  creado_por?: number;
  creador?: {
    id: number;
    nombre: string;
    apellidos: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface PuntosEstrellas {
  puntos_totales: number;
  estrellas_totales: number;
  puntos_semana_actual: number;
  estrellas_semana_actual: number;
  racha_actual: number;
  mejor_racha: number;
  logros_desbloqueados: Logro[];
  logros_disponibles: Logro[];
}

export interface ComparacionSemanal {
  semana_actual: {
    realizadas: number;
    a_tiempo: number;
    con_retraso: number;
    no_realizadas: number;
    porcentaje: number;
  };
  semana_anterior: {
    realizadas: number;
    a_tiempo: number;
    con_retraso: number;
    no_realizadas: number;
    porcentaje: number;
  };
  mejora: {
    porcentaje: number;
    tendencia: 'mejora' | 'igual' | 'empeora';
  };
}

