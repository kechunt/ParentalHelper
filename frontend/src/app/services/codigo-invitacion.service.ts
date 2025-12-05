import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CodigoInvitacion {
  id: number;
  codigo: string;
  tipo: 'hijo' | 'pareja';
  usado: boolean;
  usado_por?: {
    id: number;
    nombre: string;
    apellidos?: string;
    email: string;
  };
  expiracion: string;
  activo: boolean;
  createdAt: string;
}

export interface GenerarCodigoRequest {
  tipo?: 'hijo' | 'pareja';
  dias_expiracion?: number;
}

export interface CodigoResponse {
  codigo: string;
  tipo: string;
  expiracion: string;
  link_invitacion: string;
}

@Injectable({
  providedIn: 'root'
})
export class CodigoInvitacionService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  generarCodigo(datos: GenerarCodigoRequest = {}): Observable<{ success: boolean; message: string; data: CodigoResponse }> {
    return this.http.post<{ success: boolean; message: string; data: CodigoResponse }>(
      `${this.apiUrl}/codigos-invitacion`,
      datos
    );
  }

  listarCodigos(): Observable<{ success: boolean; data: { codigos: CodigoInvitacion[] } }> {
    return this.http.get<{ success: boolean; data: { codigos: CodigoInvitacion[] } }>(
      `${this.apiUrl}/codigos-invitacion`
    );
  }

  validarCodigo(codigo: string): Observable<{ success: boolean; message: string; data: { codigo: string; padre: any; tipo: string; expiracion: string } }> {
    return this.http.get<{ success: boolean; message: string; data: any }>(
      `${this.apiUrl}/codigos-invitacion/${codigo}/validar`
    );
  }

  revocarCodigo(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.patch<{ success: boolean; message: string }>(
      `${this.apiUrl}/codigos-invitacion/${id}/revocar`,
      {}
    );
  }
}




