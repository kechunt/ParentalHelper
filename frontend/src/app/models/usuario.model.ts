export interface Usuario {
  id: number;
  username?: string;
  email: string;
  nombre: string;
  apellidos?: string;
  tipo_usuario: 'padre' | 'hijo';
  fecha_nacimiento?: string;
  grupo_familiar?: GrupoFamiliar;
  grupos?: GrupoFamiliar[];
}

export interface GrupoFamiliar {
  id: number;
  nombre: string;
  descripcion?: string;
  rol?: string;
}

export interface LoginRequest {
  email?: string;
  username?: string;
  password: string;
}

export interface RegisterRequest {
  username?: string;
  email: string;
  password: string;
  nombre: string;
  apellidos?: string;
  tipo_usuario: 'padre' | 'hijo';
  fecha_nacimiento?: string;
  padre_tutor_id?: number;
  codigo_invitacion?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    usuario: Usuario;
    token: string;
    refreshToken?: string;
  };
}


