export interface SolicitudProrroga {
  id: number;
  tarea_id: number;
  hijo_id: number;
  nueva_fecha?: string;
  nueva_hora?: string;
  justificacion: string;
  estado: 'pendiente' | 'aceptada' | 'denegada';
  comentario_padre?: string;
  createdAt: string;
  updatedAt: string;
  tarea?: {
    id: number;
    titulo: string;
    fecha: string;
    hora?: string;
  };
  hijo?: {
    id: number;
    nombre: string;
    apellidos: string;
  };
}

export interface CrearSolicitudProrrogaRequest {
  tarea_id: number;
  nueva_fecha?: string;
  nueva_hora?: string;
  justificacion: string;
}

export interface ResponderSolicitudProrrogaRequest {
  estado: 'aceptada' | 'denegada';
  comentario_padre?: string;
}
