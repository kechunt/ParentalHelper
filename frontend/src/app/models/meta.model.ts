export interface Meta {
  id: number;
  grupo_familiar_id: number;
  hijo_id: number;
  titulo: string;
  premio: string;
  porcentaje_requerido: number;
  fecha_inicio: string;
  fecha_fin: string;
  porcentaje_actual?: number;
  createdAt: string;
  updatedAt: string;
  hijo?: {
    id: number;
    nombre: string;
    apellidos: string;
  };
}

export interface CrearMetaRequest {
  grupo_familiar_id: number;
  hijo_id: number;
  titulo: string;
  premio: string;
  porcentaje_requerido: number;
  fecha_inicio: string;
  fecha_fin: string;
}

export interface ActualizarMetaRequest {
  titulo?: string;
  premio?: string;
  porcentaje_requerido?: number;
  fecha_inicio?: string;
  fecha_fin?: string;
}
