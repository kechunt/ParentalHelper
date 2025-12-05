import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { TareaService } from '../../services/tarea.service';
import { FamiliaService, Usuario } from '../../services/familia.service';
import { NotificationService } from '../../services/notification.service';
import { CodigoInvitacionService, CodigoInvitacion } from '../../services/codigo-invitacion.service';
import { Tarea, Estadisticas } from '../../models/tarea.model';
import { Usuario as UsuarioModel } from '../../models/usuario.model';

interface HijoConTareas extends Usuario {
  ultimasTareas: Tarea[];
  totalTareas: number;
  tareasPendientes: number;
  tareasRealizadas: number;
}

@Component({
  selector: 'app-panel-padre',
  templateUrl: './panel-padre.component.html',
  styleUrls: ['./panel-padre.component.scss']
})
export class PanelPadreComponent implements OnInit {
  usuario: UsuarioModel | null = null;
  hijos: HijoConTareas[] = [];
  tareas: Tarea[] = [];
  estadisticas: Estadisticas | null = null;
  mostrarFormularioTarea = false;
  mostrarTodasTareas = false;
  hijoSeleccionado: HijoConTareas | null = null;
  tareaForm: FormGroup;
  periodoEstadisticas: 'semanal' | 'mensual' = 'semanal';
  filtroEstado = '';
  busquedaTexto = '';
  isLoading = false;
  grupoFamiliarId: number | null = null;
  
  // Códigos de invitación
  codigosInvitacion: CodigoInvitacion[] = [];
  mostrarSeccionCodigos = false;
  mostrarFormularioCodigo = false;
  isGenerandoCodigo = false;
  isCargandoCodigos = false;
  codigoForm: FormGroup;
  codigoGenerado: string | null = null;
  linkInvitacion: string | null = null;

  constructor(
    private authService: AuthService,
    private tareaService: TareaService,
    private familiaService: FamiliaService,
    private notificationService: NotificationService,
    private codigoInvitacionService: CodigoInvitacionService,
    private fb: FormBuilder
  ) {
    this.tareaForm = this.fb.group({
      grupo_familiar_id: [null, Validators.required],
      asignado_a: [null, Validators.required],
      titulo: ['', Validators.required],
      descripcion: [''],
      fecha: ['', Validators.required],
      hora: [''],
      duracion_minutos: [null],
      alerta_minutos_antes: [30],
      tipo_meta: ['diaria']
    });

    this.codigoForm = this.fb.group({
      tipo: ['hijo', Validators.required],
      dias_expiracion: [7, [Validators.required, Validators.min(1), Validators.max(30)]]
    });
  }

  ngOnInit(): void {
    this.usuario = this.authService.getCurrentUser();
    this.cargarHijos();
    this.cargarEstadisticas();
    this.cargarCodigosInvitacion();
  }

  cargarHijos(): void {
    this.isLoading = true;
    
    // Obtener hijos y tareas en paralelo usando el endpoint optimizado
    Promise.all([
      firstValueFrom(this.familiaService.obtenerHijosDePadre()),
      firstValueFrom(this.familiaService.obtenerTareasDeTodosLosHijos())
    ]).then(([hijosResponse, tareasResponse]) => {
      if (hijosResponse?.success && tareasResponse?.success) {
        const hijos = hijosResponse.data.hijos;
        const tareasPorHijo = tareasResponse.data.tareasPorHijo || {};

        // Combinar datos de hijos con sus tareas de forma optimizada
        const hijosConTareas = hijos.map(hijo => {
          const datosTareas = tareasPorHijo[hijo.id];
          const todasTareas = datosTareas?.tareas || [];
          const tareasPendientes = todasTareas.filter((t: Tarea) => t.estado === 'pendiente');
          const tareasRealizadas = todasTareas.filter((t: Tarea) => t.estado === 'realizada');

          const ultimasPendientes = tareasPendientes
            .sort((a: Tarea, b: Tarea) => {
              const fechaA = new Date(a.fecha).getTime();
              const fechaB = new Date(b.fecha).getTime();
              if (fechaA !== fechaB) {
                return fechaA - fechaB;
              }
              const horaA = a.hora || '00:00:00';
              const horaB = b.hora || '00:00:00';
              return horaA.localeCompare(horaB);
            })
            .slice(0, 3);

          return {
            ...hijo,
            ultimasTareas: ultimasPendientes,
            totalTareas: todasTareas.length,
            tareasPendientes: tareasPendientes.length,
            tareasRealizadas: tareasRealizadas.length
          };
        });

        this.hijos = hijosConTareas;
        if (this.hijos.length > 0) {
          this.cargarGrupoFamiliar();
        }
        this.isLoading = false;
      } else {
        this.isLoading = false;
      }
    }).catch((error) => {
      console.error('Error al cargar hijos:', error);
      this.notificationService.showHttpError(error);
      this.isLoading = false;
    });
  }

  cargarTareasPorHijo(hijo: Usuario): Promise<HijoConTareas> {
    return new Promise((resolve) => {
      this.familiaService.obtenerTareasPorHijo(hijo.id).subscribe({
        next: (response) => {
          if (response.success) {
            const todasTareas = response.data.tareas || [];
            const tareasPendientes = todasTareas.filter(t => t.estado === 'pendiente');
            const tareasRealizadas = todasTareas.filter(t => t.estado === 'realizada');

            const ultimasPendientes = tareasPendientes
              .sort((a, b) => {
                const fechaA = new Date(a.fecha).getTime();
                const fechaB = new Date(b.fecha).getTime();
                if (fechaA !== fechaB) {
                  return fechaA - fechaB;
                }
                const horaA = a.hora || '00:00:00';
                const horaB = b.hora || '00:00:00';
                return horaA.localeCompare(horaB);
              })
              .slice(0, 3);

            resolve({
              ...hijo,
              ultimasTareas: ultimasPendientes,
              totalTareas: todasTareas.length,
              tareasPendientes: tareasPendientes.length,
              tareasRealizadas: tareasRealizadas.length
            });
          } else {
            resolve({
              ...hijo,
              ultimasTareas: [],
              totalTareas: 0,
              tareasPendientes: 0,
              tareasRealizadas: 0
            });
          }
        },
        error: () => {
          resolve({
            ...hijo,
            ultimasTareas: [],
            totalTareas: 0,
            tareasPendientes: 0,
            tareasRealizadas: 0
          });
        }
      });
    });
  }

  cargarGrupoFamiliar(): void {
    this.familiaService.obtenerMiFamilia().subscribe({
      next: (response) => {
        if (response.success && response.data.grupos.length > 0) {
          this.grupoFamiliarId = response.data.grupos[0].id;
          this.tareaForm.patchValue({ grupo_familiar_id: this.grupoFamiliarId });
        }
      },
      error: (error) => {
        console.error('Error al cargar grupo familiar:', error);
        this.notificationService.showWarning('No se pudo cargar el grupo familiar');
      }
    });
  }

  cargarTareas(): void {
    const filtros: any = {};
    if (this.filtroEstado) {
      filtros.estado = this.filtroEstado;
    }
    if (this.hijoSeleccionado) {
      filtros.hijo_id = this.hijoSeleccionado.id;
    }
    if (this.busquedaTexto && this.busquedaTexto.trim()) {
      filtros.busqueda = this.busquedaTexto.trim();
    }

    this.tareaService.listarTareas(filtros).subscribe({
      next: (response) => {
        if (response.success) {
          this.tareas = response.data.tareas;
        }
      },
      error: (error) => {
        console.error('Error al cargar tareas:', error);
        this.notificationService.showHttpError(error);
      }
    });
  }

  cargarEstadisticas(): void {
    this.tareaService.obtenerEstadisticas({ periodo: this.periodoEstadisticas }).subscribe({
      next: (response) => {
        if (response.success) {
          this.estadisticas = response.data.estadisticas;
        }
      },
      error: (error) => {
        console.error('Error al cargar estadísticas:', error);
        this.notificationService.showWarning('No se pudieron cargar las estadísticas');
      }
    });
  }

  verTodasTareas(hijo: HijoConTareas): void {
    this.hijoSeleccionado = hijo;
    this.mostrarTodasTareas = true;
    this.cargarTareas();
  }

  cerrarTodasTareas(): void {
    this.mostrarTodasTareas = false;
    this.hijoSeleccionado = null;
    this.tareas = [];
  }

  abrirFormularioTarea(hijo?: HijoConTareas): void {
    this.tareaEditando = null;
    this.tareaForm.reset();
    this.tareaForm.patchValue({ grupo_familiar_id: this.grupoFamiliarId });
    if (hijo) {
      this.tareaForm.patchValue({ asignado_a: hijo.id });
    }
    this.mostrarFormularioTarea = true;
  }

  isCreatingTarea = false;

  crearTarea(): void {
    if (this.tareaForm.invalid) {
      // Marcar todos los campos como touched para mostrar errores
      Object.keys(this.tareaForm.controls).forEach(key => {
        this.tareaForm.get(key)?.markAsTouched();
      });
      return;
    }

    // Si hay una tarea editando, actualizar en lugar de crear
    if (this.tareaEditando) {
      this.actualizarTarea();
      return;
    }

    this.isCreatingTarea = true;
    this.tareaService.crearTarea(this.tareaForm.value).subscribe({
      next: (response) => {
        if (response.success) {
          this.mostrarFormularioTarea = false;
          this.tareaEditando = null;
          this.tareaForm.reset();
          this.tareaForm.patchValue({ grupo_familiar_id: this.grupoFamiliarId });
          
          // Recargar datos para mostrar cambios inmediatamente
          this.cargarHijos();
          this.cargarEstadisticas();
          
          // Si el modal de "Ver Todas las Tareas" está abierto, recargar también
          if (this.mostrarTodasTareas && this.hijoSeleccionado) {
            this.cargarTareas();
          }
          
          this.notificationService.showSuccess('Tarea creada exitosamente');
        }
        this.isCreatingTarea = false;
      },
      error: (error) => {
        this.notificationService.showHttpError(error);
        this.isCreatingTarea = false;
      }
    });
  }

  tareaEditando: Tarea | null = null;
  isUpdatingTarea = false;

  editarTarea(tarea: Tarea): void {
    this.tareaEditando = { ...tarea };
    this.tareaForm.patchValue({
      grupo_familiar_id: tarea.grupo_familiar_id,
      asignado_a: tarea.asignado_a,
      titulo: tarea.titulo,
      descripcion: tarea.descripcion || '',
      fecha: tarea.fecha,
      hora: tarea.hora || '',
      duracion_minutos: tarea.duracion_minutos || null,
      alerta_minutos_antes: tarea.alerta_minutos_antes || 30,
      tipo_meta: tarea.tipo_meta || 'diaria'
    });
    this.mostrarFormularioTarea = true;
  }

  actualizarTarea(): void {
    if (this.tareaForm.invalid || !this.tareaEditando) {
      Object.keys(this.tareaForm.controls).forEach(key => {
        this.tareaForm.get(key)?.markAsTouched();
      });
      return;
    }

    this.isUpdatingTarea = true;
    this.tareaService.actualizarTarea(this.tareaEditando.id, this.tareaForm.value).subscribe({
      next: (response) => {
        if (response.success) {
          this.mostrarFormularioTarea = false;
          this.tareaEditando = null;
          this.tareaForm.reset();
          this.tareaForm.patchValue({ grupo_familiar_id: this.grupoFamiliarId });
          
          // Recargar datos para mostrar cambios inmediatamente
          this.cargarHijos();
          this.cargarEstadisticas();
          
          // Si el modal de "Ver Todas las Tareas" está abierto, recargar también
          if (this.mostrarTodasTareas && this.hijoSeleccionado) {
            this.cargarTareas();
          }
          
          this.notificationService.showSuccess('Tarea actualizada exitosamente');
        }
        this.isUpdatingTarea = false;
      },
      error: (error) => {
        this.notificationService.showHttpError(error);
        this.isUpdatingTarea = false;
      }
    });
  }

  cambiarPeriodo(periodo: 'semanal' | 'mensual'): void {
    this.periodoEstadisticas = periodo;
    this.cargarEstadisticas();
  }

  filtrarPorEstado(estado: string): void {
    this.filtroEstado = estado;
    if (this.mostrarTodasTareas) {
      this.cargarTareas();
    }
  }

  buscarTareas(): void {
    if (this.mostrarTodasTareas) {
      this.cargarTareas();
    }
  }

  limpiarBusqueda(): void {
    this.busquedaTexto = '';
    if (this.mostrarTodasTareas) {
      this.cargarTareas();
    }
  }

  formatearFecha(fecha: string): string {
    const date = new Date(fecha);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  formatearHora(hora: string | null | undefined): string {
    if (!hora) return 'Sin hora';
    const [hours, minutes] = hora.split(':');
    return `${hours}:${minutes}`;
  }

  logout(): void {
    this.authService.logout();
  }

  // Métodos para códigos de invitación
  cargarCodigosInvitacion(): void {
    this.isCargandoCodigos = true;
    this.codigoInvitacionService.listarCodigos().subscribe({
      next: (response) => {
        if (response.success) {
          this.codigosInvitacion = response.data.codigos;
        }
        this.isCargandoCodigos = false;
      },
      error: (error) => {
        console.error('Error al cargar códigos:', error);
        this.notificationService.showHttpError(error);
        this.isCargandoCodigos = false;
      }
    });
  }

  abrirSeccionCodigos(): void {
    this.mostrarSeccionCodigos = true;
    this.cargarCodigosInvitacion();
  }

  cerrarSeccionCodigos(): void {
    this.mostrarSeccionCodigos = false;
    this.mostrarFormularioCodigo = false;
    this.codigoGenerado = null;
    this.linkInvitacion = null;
    this.codigoForm.reset({ tipo: 'hijo', dias_expiracion: 7 });
  }

  abrirFormularioCodigo(): void {
    this.mostrarFormularioCodigo = true;
    this.codigoForm.reset({ tipo: 'hijo', dias_expiracion: 7 });
  }

  cerrarFormularioCodigo(): void {
    this.mostrarFormularioCodigo = false;
    this.codigoGenerado = null;
    this.linkInvitacion = null;
  }

  generarCodigoInvitacion(): void {
    if (this.codigoForm.invalid) {
      Object.keys(this.codigoForm.controls).forEach(key => {
        this.codigoForm.get(key)?.markAsTouched();
      });
      return;
    }

    this.isGenerandoCodigo = true;
    this.codigoInvitacionService.generarCodigo(this.codigoForm.value).subscribe({
      next: (response) => {
        if (response.success) {
          this.codigoGenerado = response.data.codigo;
          this.linkInvitacion = response.data.link_invitacion;
          this.notificationService.showSuccess('Código de invitación generado exitosamente');
          // Recargar lista de códigos para mostrar el nuevo
          this.cargarCodigosInvitacion();
          this.mostrarFormularioCodigo = false;
          // Limpiar formulario
          this.codigoForm.reset({ tipo: 'hijo', dias_expiracion: 7 });
        }
        this.isGenerandoCodigo = false;
      },
      error: (error) => {
        console.error('Error al generar código:', error);
        this.notificationService.showHttpError(error);
        this.isGenerandoCodigo = false;
      }
    });
  }

  revocarCodigo(id: number): void {
    this.codigoInvitacionService.revocarCodigo(id).subscribe({
      next: (response) => {
        if (response.success) {
          this.notificationService.showSuccess('Código revocado exitosamente');
          this.cargarCodigosInvitacion();
        }
      },
      error: (error) => {
        console.error('Error al revocar código:', error);
        this.notificationService.showHttpError(error);
      }
    });
  }

  copiarCodigo(codigo: string): void {
    // Asegurar que el código esté normalizado al copiar
    const codigoNormalizado = codigo.trim().toUpperCase();
    navigator.clipboard.writeText(codigoNormalizado).then(() => {
      this.notificationService.showSuccess('Código copiado al portapapeles');
    }).catch(() => {
      this.notificationService.showError('Error al copiar el código');
    });
  }

  copiarLink(link: string): void {
    navigator.clipboard.writeText(link).then(() => {
      this.notificationService.showSuccess('Link copiado al portapapeles');
    }).catch(() => {
      this.notificationService.showError('Error al copiar el link');
    });
  }

  formatearFechaExpiracion(fecha: string): string {
    const date = new Date(fecha);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  esCodigoExpirado(expiracion: string): boolean {
    return new Date(expiracion) < new Date();
  }

  getEstadoCodigo(codigo: CodigoInvitacion): string {
    if (!codigo.activo) return 'Revocado';
    if (codigo.usado) return 'Usado';
    if (this.esCodigoExpirado(codigo.expiracion)) return 'Expirado';
    return 'Activo';
  }
}
