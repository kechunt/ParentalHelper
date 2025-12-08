import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface UsuarioAdmin {
  id: number;
  username?: string;
  email: string;
  nombre: string;
  apellidos?: string;
  tipo_usuario: 'padre' | 'hijo';
  fecha_nacimiento?: string;
  activo: boolean;
  createdAt: string;
  familias: Array<{
    id: number;
    nombre: string;
    descripcion?: string;
    rol: string;
    apellido_tutor?: string;
  }>;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  obtenerTodosUsuarios(): Observable<{ success: boolean; data: { usuarios: UsuarioAdmin[] } }> {
    return this.http.get<{ success: boolean; data: { usuarios: UsuarioAdmin[] } }>(
      `${this.apiUrl}/admin/usuarios`
    );
  }

  actualizarUsuario(id: number, datos: Partial<UsuarioAdmin>): Observable<{ success: boolean; message: string; data: { usuario: UsuarioAdmin } }> {
    return this.http.put<{ success: boolean; message: string; data: { usuario: UsuarioAdmin } }>(
      `${this.apiUrl}/admin/usuarios/${id}`,
      datos
    );
  }

  eliminarUsuario(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/admin/usuarios/${id}`
    );
  }
}
