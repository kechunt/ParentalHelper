import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { TareaService } from '../../services/tarea.service';
import { NotificationService } from '../../services/notification.service';
import { DialogService } from '../../services/dialog.service';
import { Tarea } from '../../models/tarea.model';
import { Usuario } from '../../models/usuario.model';

@Component({
  selector: 'app-panel-hijo',
  templateUrl: './panel-hijo.component.html',
  styleUrls: ['./panel-hijo.component.scss']
})
export class PanelHijoComponent implements OnInit {
  usuario: Usuario | null = null;
  tareas: Tarea[] = [];
  isLoading = false;
  filtroEstado = '';

  constructor(
    private authService: AuthService,
    private tareaService: TareaService,
    private notificationService: NotificationService,
    private dialogService: DialogService
  ) {}

  ngOnInit(): void {
    this.usuario = this.authService.getCurrentUser();
    this.cargarTareas();
  }

  cargarTareas(): void {
    this.isLoading = true;
    const filtros: any = {};
    if (this.filtroEstado) {
      filtros.estado = this.filtroEstado;
    }

    this.tareaService.listarTareas(filtros).subscribe({
      next: (response) => {
        if (response.success) {
          this.tareas = response.data.tareas.sort((a, b) => {
            if (a.fecha !== b.fecha) {
              return a.fecha.localeCompare(b.fecha);
            }
            if (a.hora && b.hora) {
              return a.hora.localeCompare(b.hora);
            }
            if (a.hora && !b.hora) return -1;
            if (!a.hora && b.hora) return 1;
            return 0;
          });
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error al cargar tareas:', error);
        this.notificationService.showHttpError(error);
        this.isLoading = false;
      }
    });
  }

  isUpdatingTarea = false;
  updatingTareaId: number | null = null;

  async actualizarEstadoTarea(tarea: Tarea, nuevoEstado: 'realizada' | 'no_realizada'): Promise<void> {
    // Confirmación para marcar como no realizada
    if (nuevoEstado === 'no_realizada') {
      const confirmado = await this.dialogService.confirm(
        '¿Estás seguro de marcar esta tarea como no realizada?',
        'Confirmar acción'
      );
      
      if (!confirmado) {
        return;
      }

      const comentario = await this.dialogService.prompt(
        '¿Por qué no pudiste realizar la tarea?',
        'Tarea no realizada',
        'Escribe el motivo...'
      );
      
      if (!comentario) {
        // El usuario canceló o no ingresó comentario
        return;
      }
      
      this.isUpdatingTarea = true;
      this.updatingTareaId = tarea.id;

      this.tareaService.actualizarEstadoTarea(tarea.id, { 
        estado: nuevoEstado, 
        comentario_hijo: comentario 
      }).subscribe({
        next: (response) => {
          if (response.success) {
            this.notificationService.showSuccess('Tarea marcada como no realizada');
            this.cargarTareas();
          }
          this.isUpdatingTarea = false;
          this.updatingTareaId = null;
        },
        error: (error) => {
          this.notificationService.showHttpError(error);
          this.isUpdatingTarea = false;
          this.updatingTareaId = null;
        }
      });
    } else {
      // Marcar como realizada
      this.isUpdatingTarea = true;
      this.updatingTareaId = tarea.id;

      this.tareaService.actualizarEstadoTarea(tarea.id, { estado: nuevoEstado }).subscribe({
        next: (response) => {
          if (response.success) {
            this.notificationService.showSuccess('Tarea marcada como realizada');
            this.cargarTareas();
          }
          this.isUpdatingTarea = false;
          this.updatingTareaId = null;
        },
        error: (error) => {
          this.notificationService.showHttpError(error);
          this.isUpdatingTarea = false;
          this.updatingTareaId = null;
        }
      });
    }
  }

  filtrarPorEstado(estado: string): void {
    this.filtroEstado = estado;
    this.cargarTareas();
  }

  formatearFecha(fecha: string): string {
    const date = new Date(fecha);
    return date.toLocaleDateString('es-ES', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  }

  formatearHora(hora: string | null | undefined): string {
    if (!hora) return 'Sin hora específica';
    const [hours, minutes] = hora.split(':');
    return `${hours}:${minutes}`;
  }

  formatearFechaHora(fechaHora: string | null | undefined): string {
    if (!fechaHora) return 'No especificada';
    const date = new Date(fechaHora);
    return date.toLocaleString('es-ES', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getEstadoTexto(estado: string): string {
    const estados: { [key: string]: string } = {
      'pendiente': 'Pendiente',
      'realizada': 'Realizada',
      'no_realizada': 'No Realizada'
    };
    return estados[estado] || estado;
  }

  agruparTareasPorFecha(): Array<{ fecha: string; tareas: Tarea[] }> {
    const grupos: { [key: string]: Tarea[] } = {};
    
    this.tareas.forEach(tarea => {
      if (!grupos[tarea.fecha]) {
        grupos[tarea.fecha] = [];
      }
      grupos[tarea.fecha].push(tarea);
    });

    return Object.keys(grupos)
      .sort((a, b) => a.localeCompare(b))
      .map(fecha => ({
        fecha,
        tareas: grupos[fecha].sort((a, b) => {
          if (a.hora && b.hora) {
            return a.hora.localeCompare(b.hora);
          }
          if (a.hora && !b.hora) return -1;
          if (!a.hora && b.hora) return 1;
          return 0;
        })
      }));
  }

  logout(): void {
    this.authService.logout();
  }
}
