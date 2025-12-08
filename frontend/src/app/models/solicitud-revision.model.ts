export interface SolicitudRevision {
  id: number;
  tarea_id: number;
  hijo_id: number;
  nuevo_estado: 'realizada' | 'no_realizada';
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
    estado: string;
  };
  hijo?: {
    id: number;
    nombre: string;
    apellidos: string;
  };
}

export interface CrearSolicitudRevisionRequest {
  tarea_id: number;
  nuevo_estado: 'realizada' | 'no_realizada';
  justificacion: string;
}

export interface ResponderSolicitudRevisionRequest {
  estado: 'aceptada' | 'denegada';
  accion?: 'cambiar_estado' | 'dar_tiempo';
  nueva_fecha?: string;
  nueva_hora?: string;
  comentario_padre?: string;
}
