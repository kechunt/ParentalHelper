import { Component, OnInit, AfterViewInit } from '@angular/core';
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { TareaService } from '../../services/tarea.service';
import { FamiliaService, Usuario } from '../../services/familia.service';
import { NotificationService } from '../../services/notification.service';
import { DialogService } from '../../services/dialog.service';
import { CodigoInvitacionService, CodigoInvitacion } from '../../services/codigo-invitacion.service';
import { SolicitudProrrogaService } from '../../services/solicitud-prorroga.service';
import { SolicitudRevisionService } from '../../services/solicitud-revision.service';
import { MetaService } from '../../services/meta.service';
import { RecordatorioService } from '../../services/recordatorio.service';
import { GamificacionService } from '../../services/gamificacion.service';
import { SolicitudProrroga } from '../../models/solicitud-prorroga.model';
import { SolicitudRevision } from '../../models/solicitud-revision.model';
import { Meta } from '../../models/meta.model';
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

  get diasSemanaFormGroup(): FormGroup {
    return this.tareaForm.get('dias_semana') as FormGroup;
  }

  hijos: HijoConTareas[] = [];
  tareas: Tarea[] = [];
  estadisticas: Estadisticas | null = null;
  mostrarFormularioTarea = false;
  mostrarTodasTareas = false;
  hijoSeleccionado: HijoConTareas | null = null;
  tareaForm: FormGroup;
  periodoEstadisticas: 'semanal' | 'mensual' = 'semanal';
  periodoTareas: 'dia' | 'semana' | 'mes' = 'dia';
  filtroEstado = '';
  busquedaTexto = '';
  isLoading = false;
  isLoadingEstadisticas = false;
  hijoFiltroEstadisticas: number | null = null;
  grupoFamiliarId: number | null = null;
  tareaDetalle: Tarea | null = null;
  mostrarDetalleTarea = false;
  tareaEditando: Tarea | null = null;

  codigosInvitacion: CodigoInvitacion[] = [];
  mostrarSeccionCodigos = false;
  mostrarFormularioCodigo = false;
  isGenerandoCodigo = false;
  isCargandoCodigos = false;
  codigoForm: FormGroup;
  codigoGenerado: string | null = null;
  linkInvitacion: string | null = null;
  codigosOcultos: Set<number> = new Set();

  mostrarDetallesEstadisticas = false;
  estadisticasDetalladas: any = null;
  isLoadingDetallesEstadisticas = false;
  periodoDetallesEstadisticas: 'semanal' | 'mensual' | 'todo' = 'semanal';
  hijoFiltroDetallesEstadisticas: number | null = null;

  mostrarSolicitudes = false;
  solicitudesProrroga: SolicitudProrroga[] = [];
  solicitudesRevision: SolicitudRevision[] = [];
  isLoadingSolicitudes = false;
  solicitudRespondiendo: { tipo: 'prorroga' | 'revision', id: number } | null = null;
  mostrarModalResponder = false;
  respuestaForm: FormGroup;
  accionRespuesta: 'cambiar_estado' | 'dar_tiempo' = 'cambiar_estado';

  mostrarGestionarMeta = false;
  mostrarCrearEditarMeta = false;
  hijoParaMeta: HijoConTareas | null = null;
  metaActual: Meta | null = null;
  metaEditando: Meta | null = null;
  metaForm: FormGroup;
  isLoadingMeta = false;
  metas: Meta[] = [];

  recordatoriosPorHijo: { [hijoId: number]: string } = {};
  recordatorioForm: FormGroup;
  hijoParaRecordatorio: HijoConTareas | null = null;
  mostrarRecordatorios = false;

  logrosDisponibles: any[] = [];
  hijoParaLogros: HijoConTareas | null = null;
  isLoadingLogros = false;
  mostrarGestionLogros = false;
  todosLosLogros: any[] = [];
  isLoadingTodosLogros = false;
  mostrarModalLogro = false;
  logroEditando: any = null;
  guardandoLogro = false;
  logroForm: FormGroup;

  constructor(
    private authService: AuthService,
    private tareaService: TareaService,
    private familiaService: FamiliaService,
    private notificationService: NotificationService,
    private dialogService: DialogService,
    private codigoInvitacionService: CodigoInvitacionService,
    private solicitudProrrogaService: SolicitudProrrogaService,
    private solicitudRevisionService: SolicitudRevisionService,
    private metaService: MetaService,
    private recordatorioService: RecordatorioService,
    private gamificacionService: GamificacionService,
    private fb: FormBuilder
  ) {
    this.tareaForm = this.fb.group({
      grupo_familiar_id: [null, Validators.required],
      asignado_a: [null, Validators.required],
      tipo_tarea: ['unica', Validators.required],
      fecha: ['', Validators.required],
      hora: [''],
      duracion_minutos: [null],
      titulo: ['', Validators.required],
      descripcion: [''],
      duracion_repetitiva: [null],
      dias_semana: this.fb.group({
        lunes: [false],
        martes: [false],
        miercoles: [false],
        jueves: [false],
        viernes: [false],
        sabado: [false],
        domingo: [false]
      }, { validators: [] }),
      alerta_minutos_antes: [30]
    });

    this.codigoForm = this.fb.group({
      tipo: ['hijo', Validators.required],
      dias_expiracion: [7, [Validators.required, Validators.min(1), Validators.max(30)]]
    });

    this.recordatorioForm = this.fb.group({
      mensaje: ['', [Validators.required, Validators.maxLength(500)]]
    });

    this.respuestaForm = this.fb.group({
      estado: ['aceptada', Validators.required],
      accion: ['cambiar_estado'],
      nueva_fecha: [''],
      nueva_hora: [''],
      comentario_padre: ['']
    });

    this.metaForm = this.fb.group({
      grupo_familiar_id: [null, Validators.required],
      hijo_id: [null, Validators.required],
      titulo: ['', Validators.required],
      premio: ['', Validators.required],
      porcentaje_requerido: [80, [Validators.required, Validators.min(0), Validators.max(100)]],
      fecha_inicio: ['', Validators.required],
      fecha_fin: ['', Validators.required]
    });

    this.logroForm = this.fb.group({
      nombre: ['', Validators.required],
      descripcion: ['', Validators.required],
      icono: ['🏆', Validators.required],
      tipo: ['', Validators.required],
      requisito: [1, [Validators.required, Validators.min(1)]],
      activo: [true]
    });
  }

  ngOnInit(): void {
    this.usuario = this.authService.getCurrentUser();
    this.cargarHijos();
    this.cargarEstadisticas();
    this.cargarCodigosInvitacion();
    this.cargarSolicitudesInicial();
  }

  toggleGestionLogros(): void {
    this.mostrarGestionLogros = !this.mostrarGestionLogros;
    if (this.mostrarGestionLogros) {
      this.cargarTodosLosLogros();
    }
  }

  cargarRecordatorios(): void {
    this.hijos.forEach(hijo => {
      this.recordatorioService.obtenerRecordatoriosPorHijo(hijo.id).subscribe({
        next: (response) => {
          if (response.success && response.data.recordatorios.length > 0) {
            const recordatorio = response.data.recordatorios[0];
            this.recordatoriosPorHijo[hijo.id] = recordatorio.mensaje;
          }
        },
        error: (error) => {
          console.error('Error al cargar recordatorio para hijo:', error);
        }
      });
    });
  }

  abrirFormularioRecordatorio(hijo: HijoConTareas): void {
    this.hijoParaRecordatorio = hijo;
    const mensajeActual = this.recordatoriosPorHijo[hijo.id] || '';
    this.recordatorioForm.patchValue({ mensaje: mensajeActual });

    this.recordatorioService.obtenerRecordatoriosPorHijo(hijo.id).subscribe({
      next: (response) => {
        if (response.success && response.data.recordatorios.length > 0) {
          const recordatorio = response.data.recordatorios[0];
          this.recordatorioForm.patchValue({ mensaje: recordatorio.mensaje });
        }
      },
      error: (error) => {
        console.error('Error al cargar recordatorio:', error);
      }
    });
  }

  cerrarFormularioRecordatorio(): void {
    this.hijoParaRecordatorio = null;
    this.recordatorioForm.reset();
  }

  guardarRecordatorio(): void {
    if (this.recordatorioForm.invalid || !this.hijoParaRecordatorio) {
      return;
    }

    const mensaje = this.recordatorioForm.value.mensaje.trim();

    this.recordatorioService.crearRecordatorio(this.hijoParaRecordatorio.id, mensaje).subscribe({
      next: (response) => {
        if (response.success) {
          this.recordatoriosPorHijo[this.hijoParaRecordatorio!.id] = mensaje;
          this.notificationService.showSuccess(response.message || 'Recordatorio guardado exitosamente');
          this.cargarRecordatorios();
          this.cerrarFormularioRecordatorio();
        }
      },
      error: (error) => {
        console.error('Error al guardar recordatorio:', error);
        this.notificationService.showError(
          error?.error?.message || 'Error al guardar el recordatorio'
        );
      }
    });
  }

  eliminarRecordatorio(hijoId: number): void {
    this.recordatorioService.obtenerRecordatoriosPorHijo(hijoId).subscribe({
      next: (response) => {
        if (response.success && response.data.recordatorios.length > 0) {
          const recordatorio = response.data.recordatorios[0];
          this.recordatorioService.eliminarRecordatorio(recordatorio.id).subscribe({
            next: (deleteResponse) => {
              if (deleteResponse.success) {
                delete this.recordatoriosPorHijo[hijoId];
                this.cargarRecordatorios();
                this.notificationService.showSuccess('Recordatorio eliminado');
              }
            },
            error: (error) => {
              console.error('Error al eliminar recordatorio:', error);
              this.notificationService.showError(
                error?.error?.message || 'Error al eliminar el recordatorio'
              );
            }
          });
        }
      },
      error: (error) => {
        console.error('Error al obtener recordatorio:', error);
      }
    });
  }

  tieneRecordatorio(hijoId: number): boolean {
    return !!this.recordatoriosPorHijo[hijoId] && this.recordatoriosPorHijo[hijoId].trim().length > 0;
  }

  cargarLogrosDisponibles(hijo: HijoConTareas): void {
    if (!hijo) return;
    this.hijoParaLogros = hijo;
    this.isLoadingLogros = true;

    this.gamificacionService.obtenerPuntosEstrellas(hijo.id).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.logrosDisponibles = response.data.logros_disponibles || [];
        }
        this.isLoadingLogros = false;
      },
      error: (error) => {
        console.error('Error al cargar logros:', error);
        this.isLoadingLogros = false;
      }
    });
  }

  cargarTodosLosLogros(): void {
    this.isLoadingTodosLogros = true;
    this.gamificacionService.obtenerTodosLosLogros(true).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.todosLosLogros = response.data.logros || [];
        }
        this.isLoadingTodosLogros = false;
      },
      error: (error) => {
        this.isLoadingTodosLogros = false;
        this.notificationService.showError('Error al cargar los logros');
      }
    });
  }

  abrirModalCrearLogro(): void {
    this.logroEditando = null;
    this.logroForm.reset({
      nombre: '',
      descripcion: '',
      icono: '🏆',
      tipo: '',
      requisito: 1,
      activo: true
    });
    this.mostrarModalLogro = true;
  }

  abrirModalEditarLogro(logro: any): void {
    this.logroEditando = logro;
    this.logroForm.patchValue({
      nombre: logro.nombre,
      descripcion: logro.descripcion,
      icono: logro.icono,
      tipo: logro.tipo,
      requisito: logro.requisito,
      activo: logro.activo
    });
    this.mostrarModalLogro = true;
  }

  cerrarModalLogro(): void {
    this.mostrarModalLogro = false;
    this.logroEditando = null;
    this.logroForm.reset();
  }

  guardarLogro(): void {
    if (this.logroForm.invalid) {
      Object.keys(this.logroForm.controls).forEach(key => {
        this.logroForm.get(key)?.markAsTouched();
      });
      return;
    }

    this.guardandoLogro = true;
    const logroData = this.logroForm.value;

    if (this.logroEditando) {
      // Actualizar logro existente
      this.gamificacionService.actualizarLogro(this.logroEditando.id, logroData).subscribe({
        next: (response: { success: boolean; message?: string; data?: { logro: any } }) => {
          if (response.success) {
            this.notificationService.showSuccess(response.message || 'Logro actualizado exitosamente');
            this.cargarTodosLosLogros();
            this.cerrarModalLogro();
          }
          this.guardandoLogro = false;
        },
        error: (error: any) => {
          this.notificationService.showError(
            error?.error?.message || 'Error al actualizar el logro'
          );
          this.guardandoLogro = false;
        }
      });
    } else {
      // Crear nuevo logro
      this.gamificacionService.crearLogro(logroData).subscribe({
        next: (response: { success: boolean; message?: string; data?: { logro: any } }) => {
          if (response.success) {
            this.notificationService.showSuccess(response.message || 'Logro creado exitosamente');
            this.cargarTodosLosLogros();
            this.cerrarModalLogro();
          }
          this.guardandoLogro = false;
        },
        error: (error: any) => {
          this.notificationService.showError(
            error?.error?.message || 'Error al crear el logro'
          );
          this.guardandoLogro = false;
        }
      });
    }
  }

  eliminarLogro(id: number): void {
    this.dialogService.confirm(
      '¿Estás seguro de que deseas eliminar este logro? Esta acción no se puede deshacer.',
      'Eliminar Logro'
    ).then((result) => {
      if (result) {
        this.gamificacionService.eliminarLogro(id, false).subscribe({
          next: (response: { success: boolean; message?: string }) => {
            if (response.success) {
              this.notificationService.showSuccess(response.message || 'Logro eliminado exitosamente');
              this.cargarTodosLosLogros();
            }
          },
          error: (error: any) => {
            this.notificationService.showError(
              error?.error?.message || 'Error al eliminar el logro'
            );
          }
        });
      }
    });
  }

  cargarHijos(): void {
    this.isLoading = true;

    Promise.all([
      firstValueFrom(this.familiaService.obtenerHijosDePadre()),
      firstValueFrom(this.familiaService.obtenerTareasDeTodosLosHijos())
    ]).then(([hijosResponse, tareasResponse]) => {
      if (hijosResponse?.success && tareasResponse?.success) {
        const hijos = hijosResponse.data.hijos;
        const tareasPorHijo = tareasResponse.data.tareasPorHijo || {};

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
          this.cargarRecordatorios();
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

    const hoy = new Date();
    let fechaInicio = new Date(hoy);
    let fechaFin = new Date(hoy);

    if (this.periodoTareas === 'dia') {
      // Día actual: desde 00:00 hasta 23:59:59
      fechaInicio.setHours(0, 0, 0, 0);
      fechaFin.setHours(23, 59, 59, 999);
    } else if (this.periodoTareas === 'semana') {
      // Semana actual: desde el domingo (día 0) hasta el sábado (día 6)
      const diaSemana = hoy.getDay(); // 0 = domingo, 1 = lunes, ..., 6 = sábado
      fechaInicio.setDate(hoy.getDate() - diaSemana); // Ir al domingo de esta semana
      fechaInicio.setHours(0, 0, 0, 0);

      fechaFin.setDate(hoy.getDate() + (6 - diaSemana)); // Ir al sábado de esta semana
      fechaFin.setHours(23, 59, 59, 999);
    } else if (this.periodoTareas === 'mes') {
      // Mes actual: desde el día 1 hasta el último día del mes
      fechaInicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      fechaInicio.setHours(0, 0, 0, 0);

      fechaFin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0); // Último día del mes
      fechaFin.setHours(23, 59, 59, 999);
    }

    filtros.fecha_desde = fechaInicio.toISOString().split('T')[0];
    filtros.fecha_hasta = fechaFin.toISOString().split('T')[0];

    this.tareaService.listarTareas(filtros).subscribe({
      next: (response) => {
        if (response.success) {
          this.tareas = response.data.tareas.sort((a: Tarea, b: Tarea) => {
            const fechaA = new Date(a.fecha + ' ' + (a.hora || '00:00:00'));
            const fechaB = new Date(b.fecha + ' ' + (b.hora || '00:00:00'));
            return fechaA.getTime() - fechaB.getTime();
          });
        }
      },
      error: (error) => {
        console.error('Error al cargar tareas:', error);
        this.notificationService.showHttpError(error);
      }
    });
  }

  cambiarPeriodoTareas(periodo: 'dia' | 'semana' | 'mes'): void {
    this.periodoTareas = periodo;
    this.cargarTareas();
  }

  cargarEstadisticas(): void {
    this.isLoadingEstadisticas = true;
    const filtros: any = { periodo: this.periodoEstadisticas };
    if (this.hijoFiltroEstadisticas) {
      filtros.hijo_id = this.hijoFiltroEstadisticas;
    }
    this.tareaService.obtenerEstadisticas(filtros).subscribe({
      next: (response) => {
        if (response.success) {
          this.estadisticas = response.data.estadisticas;
        }
        this.isLoadingEstadisticas = false;
      },
      error: (error) => {
        console.error('Error al cargar estadísticas:', error);
        this.notificationService.showHttpError(error);
        this.isLoadingEstadisticas = false;
      }
    });
  }

  verTodasTareas(hijo: HijoConTareas): void {
    this.hijoSeleccionado = hijo;
    this.mostrarTodasTareas = true;
    this.periodoTareas = 'dia'; // Por defecto mostrar día actual
    this.filtroEstado = '';
    this.busquedaTexto = '';
    this.cargarTareas();
  }

  abrirDetalleTarea(tarea: Tarea): void {
    this.tareaDetalle = tarea;
    this.mostrarDetalleTarea = true;
  }

  cerrarDetalleTarea(): void {
    this.mostrarDetalleTarea = false;
    this.tareaDetalle = null;
  }

  cerrarTodasTareas(): void {
    this.mostrarTodasTareas = false;
    this.hijoSeleccionado = null;
    this.tareas = [];
  }

  configurarValidadoresTarea(): void {
    const tipoTarea = this.tareaForm.get('tipo_tarea')?.value;

    if (tipoTarea === 'unica') {
      this.tareaForm.get('fecha')?.setValidators([Validators.required]);
      this.tareaForm.get('duracion_repetitiva')?.clearValidators();
      this.tareaForm.get('duracion_repetitiva')?.setValue(null, { emitEvent: false });
      const diasSemana = this.tareaForm.get('dias_semana');
      if (diasSemana) {
        diasSemana.clearValidators();
        diasSemana.updateValueAndValidity({ emitEvent: false });
      }
    } else {
      this.tareaForm.get('fecha')?.setValidators([Validators.required]);
      this.tareaForm.get('duracion_repetitiva')?.setValidators([Validators.required]);
      const diasSemana = this.tareaForm.get('dias_semana');
      if (diasSemana) {
        // Usar validación personalizada que lee directamente de los FormControls
        diasSemana.setValidators([this.validarAlMenosUnDia.bind(this)]);
        // Actualizar validación pero mantener valores existentes
        diasSemana.updateValueAndValidity({ emitEvent: false });
      }
    }

    this.tareaForm.get('fecha')?.updateValueAndValidity({ emitEvent: false });
    this.tareaForm.get('duracion_repetitiva')?.updateValueAndValidity({ emitEvent: false });
  }

  validarAlMenosUnDia(control: any): { [key: string]: any } | null {
    if (!control) {
      return { alMenosUnDia: true };
    }

    // Leer valores directamente de los FormControls individuales para mayor precisión
    const lunes = this.tareaForm.get('dias_semana.lunes')?.value || false;
    const martes = this.tareaForm.get('dias_semana.martes')?.value || false;
    const miercoles = this.tareaForm.get('dias_semana.miercoles')?.value || false;
    const jueves = this.tareaForm.get('dias_semana.jueves')?.value || false;
    const viernes = this.tareaForm.get('dias_semana.viernes')?.value || false;
    const sabado = this.tareaForm.get('dias_semana.sabado')?.value || false;
    const domingo = this.tareaForm.get('dias_semana.domingo')?.value || false;

    const tieneAlMenosUno = lunes || martes || miercoles || jueves || viernes || sabado || domingo;

    return tieneAlMenosUno ? null : { alMenosUnDia: true };
  }

  actualizarValidacionDias(): void {
    const diasSemanaControl = this.tareaForm.get('dias_semana');
    if (diasSemanaControl) {
      // Forzar actualización de validación
      diasSemanaControl.updateValueAndValidity({ emitEvent: false });

      // Marcar como touched para mostrar error si es necesario
      if (diasSemanaControl.invalid) {
        diasSemanaControl.markAsTouched();
      }
    }
  }

  abrirFormularioTarea(hijo?: HijoConTareas): void {
    this.mostrarDetalleTarea = false;
    this.tareaDetalle = null;

    this.tareaEditando = null;
    this.tareaForm.reset();

    // Asegurar que el FormGroup de días_semana se inicialice correctamente
    this.tareaForm.patchValue({
      grupo_familiar_id: this.grupoFamiliarId,
      tipo_tarea: 'unica',
      dias_semana: {
        lunes: false,
        martes: false,
        miercoles: false,
        jueves: false,
        viernes: false,
        sabado: false,
        domingo: false
      }
    });

    if (hijo) {
      this.tareaForm.patchValue({ asignado_a: hijo.id });
    }
    this.configurarValidadoresTarea();
    this.mostrarFormularioTarea = true;
  }

  cerrarFormularioTarea(): void {
    this.mostrarFormularioTarea = false;
    this.tareaEditando = null;
    this.tareaForm.reset();
    this.tareaForm.patchValue({ grupo_familiar_id: this.grupoFamiliarId });
  }

  isCreatingTarea = false;

  crearTarea(): void {
    const formValue = this.tareaForm.value;
    const tipoTarea = formValue.tipo_tarea;

    if (this.tareaEditando) {
      this.actualizarTarea();
      return;
    }

    if (tipoTarea === 'repetitiva') {
      if (!formValue.duracion_repetitiva) {
        this.notificationService.showWarning('Debes seleccionar una duración para la tarea repetitiva');
        this.tareaForm.get('duracion_repetitiva')?.markAsTouched();
        return;
      }

      const diasSemanaControl = this.tareaForm.get('dias_semana');
      if (!diasSemanaControl) {
        this.notificationService.showWarning('Error en el formulario de días de la semana');
        return;
      }

      // Obtener valores directamente de los FormControls individuales
      const lunes = this.tareaForm.get('dias_semana.lunes')?.value || false;
      const martes = this.tareaForm.get('dias_semana.martes')?.value || false;
      const miercoles = this.tareaForm.get('dias_semana.miercoles')?.value || false;
      const jueves = this.tareaForm.get('dias_semana.jueves')?.value || false;
      const viernes = this.tareaForm.get('dias_semana.viernes')?.value || false;
      const sabado = this.tareaForm.get('dias_semana.sabado')?.value || false;
      const domingo = this.tareaForm.get('dias_semana.domingo')?.value || false;

      const tieneAlMenosUnDia = lunes || martes || miercoles || jueves || viernes || sabado || domingo;

      if (!tieneAlMenosUnDia) {
        this.notificationService.showWarning('Debes seleccionar al menos un día de la semana');
        diasSemanaControl.markAsTouched();
        return;
      }

      // Forzar actualización de validación después de verificar
      diasSemanaControl.updateValueAndValidity({ emitEvent: false });

      if (!formValue.fecha) {
        this.notificationService.showWarning('Debes seleccionar una fecha de inicio');
        this.tareaForm.get('fecha')?.markAsTouched();
        return;
      }
      if (!formValue.titulo || !formValue.titulo.trim()) {
        this.notificationService.showWarning('El título es requerido');
        this.tareaForm.get('titulo')?.markAsTouched();
        return;
      }
      if (!formValue.asignado_a) {
        this.notificationService.showWarning('Debes seleccionar un hijo');
        this.tareaForm.get('asignado_a')?.markAsTouched();
        return;
      }
      this.isCreatingTarea = true;
      this.crearTareaRepetitiva(formValue);
      return;
    }

    if (this.tareaForm.invalid) {
      Object.keys(this.tareaForm.controls).forEach(key => {
        this.tareaForm.get(key)?.markAsTouched();
      });
      return;
    }

    this.isCreatingTarea = true;
    const tareaData: any = {
      grupo_familiar_id: formValue.grupo_familiar_id,
      asignado_a: formValue.asignado_a,
      titulo: formValue.titulo,
      descripcion: formValue.descripcion || undefined,
      fecha: formValue.fecha,
      hora: formValue.hora || undefined,
      duracion_minutos: formValue.duracion_minutos || undefined,
      alerta_minutos_antes: formValue.alerta_minutos_antes || 30
    };

    this.tareaService.crearTarea(tareaData).subscribe({
      next: (response) => {
        if (response.success) {
          this.cerrarFormularioTarea();
          this.cargarHijos();
          this.cargarEstadisticas();
          if (this.mostrarTodasTareas && this.hijoSeleccionado) {
            this.cargarTareas();
          }

          this.notificationService.showSuccess('Tarea creada exitosamente');
        }
        this.isCreatingTarea = false;
      },
      error: (error) => {
        console.error('Error al crear tarea:', error);
        this.notificationService.showHttpError(error);
        this.isCreatingTarea = false;
      }
    });
  }

  crearTareaRepetitiva(formValue: any): void {
    const diasSeleccionados: string[] = [];

    // Leer valores directamente de los FormControls para asegurar que están actualizados
    const lunes = this.tareaForm.get('dias_semana.lunes')?.value || false;
    const martes = this.tareaForm.get('dias_semana.martes')?.value || false;
    const miercoles = this.tareaForm.get('dias_semana.miercoles')?.value || false;
    const jueves = this.tareaForm.get('dias_semana.jueves')?.value || false;
    const viernes = this.tareaForm.get('dias_semana.viernes')?.value || false;
    const sabado = this.tareaForm.get('dias_semana.sabado')?.value || false;
    const domingo = this.tareaForm.get('dias_semana.domingo')?.value || false;

    if (lunes) diasSeleccionados.push('1');
    if (martes) diasSeleccionados.push('2');
    if (miercoles) diasSeleccionados.push('3');
    if (jueves) diasSeleccionados.push('4');
    if (viernes) diasSeleccionados.push('5');
    if (sabado) diasSeleccionados.push('6');
    if (domingo) diasSeleccionados.push('0');

    const fechaInicio = new Date(formValue.fecha);
    let fechaFin: Date;

    if (formValue.duracion_repetitiva === 'semana') {
      fechaFin = new Date(fechaInicio);
      fechaFin.setDate(fechaFin.getDate() + 7);
    } else if (formValue.duracion_repetitiva === 'mes') {
      fechaFin = new Date(fechaInicio);
      fechaFin.setMonth(fechaFin.getMonth() + 1);
    } else {
      fechaFin = new Date(fechaInicio);
      fechaFin.setDate(fechaFin.getDate() + 90);
    }

    const tareasACrear: any[] = [];
    const fechaActual = new Date(fechaInicio);

    while (fechaActual <= fechaFin) {
      const diaSemana = fechaActual.getDay().toString();
      if (diasSeleccionados.includes(diaSemana)) {
        tareasACrear.push({
          grupo_familiar_id: formValue.grupo_familiar_id,
          asignado_a: formValue.asignado_a,
          titulo: formValue.titulo,
          descripcion: formValue.descripcion || undefined,
          fecha: fechaActual.toISOString().split('T')[0],
          hora: formValue.hora || undefined,
          duracion_minutos: formValue.duracion_minutos || undefined,
          alerta_minutos_antes: formValue.alerta_minutos_antes || 30,
          es_repetitiva: true
        });
      }
      fechaActual.setDate(fechaActual.getDate() + 1);
    }

    let tareasCreadas = 0;
    let tareasConError = 0;

    tareasACrear.forEach(tareaData => {
      this.tareaService.crearTarea(tareaData).subscribe({
        next: () => {
          tareasCreadas++;
          if (tareasCreadas + tareasConError === tareasACrear.length) {
            this.isCreatingTarea = false;
            if (tareasConError === 0) {
              this.notificationService.showSuccess(`${tareasCreadas} tarea(s) repetitiva(s) creada(s) exitosamente`);
              this.cerrarFormularioTarea();
              this.cargarHijos();
              this.cargarEstadisticas();
              if (this.mostrarTodasTareas && this.hijoSeleccionado) {
                this.cargarTareas();
              }
            } else {
              this.notificationService.showWarning(`${tareasCreadas} tarea(s) creada(s), ${tareasConError} con error(es)`);
            }
          }
        },
        error: () => {
          tareasConError++;
          if (tareasCreadas + tareasConError === tareasACrear.length) {
            this.isCreatingTarea = false;
            if (tareasCreadas > 0) {
              this.notificationService.showWarning(`${tareasCreadas} tarea(s) creada(s), ${tareasConError} con error(es)`);
            } else {
              this.notificationService.showHttpError({ error: { message: 'Error al crear las tareas repetitivas' } });
            }
          }
        }
      });
    });
  }

  isUpdatingTarea = false;

  editarTarea(tarea: Tarea): void {
    // Cerrar el modal de detalles si está abierto
    this.mostrarDetalleTarea = false;
    this.tareaDetalle = null;

    this.tareaEditando = { ...tarea };
    const esRepetitiva = tarea.es_repetitiva || false;

    // Si es repetitiva, determinar qué día de la semana es basado en la fecha
    let diasSemanaValue = {
      lunes: false,
      martes: false,
      miercoles: false,
      jueves: false,
      viernes: false,
      sabado: false,
      domingo: false
    };

    if (esRepetitiva && tarea.fecha) {
      const fecha = new Date(tarea.fecha);
      const diaSemana = fecha.getDay(); // 0 = domingo, 1 = lunes, etc.

      // Mapear día de la semana a los checkboxes
      switch (diaSemana) {
        case 0: diasSemanaValue.domingo = true; break;
        case 1: diasSemanaValue.lunes = true; break;
        case 2: diasSemanaValue.martes = true; break;
        case 3: diasSemanaValue.miercoles = true; break;
        case 4: diasSemanaValue.jueves = true; break;
        case 5: diasSemanaValue.viernes = true; break;
        case 6: diasSemanaValue.sabado = true; break;
      }
    }

    this.tareaForm.patchValue({
      grupo_familiar_id: tarea.grupo_familiar_id,
      asignado_a: tarea.asignado_a,
      tipo_tarea: esRepetitiva ? 'repetitiva' : 'unica',
      titulo: tarea.titulo,
      descripcion: tarea.descripcion || '',
      fecha: tarea.fecha,
      hora: tarea.hora || '',
      duracion_minutos: tarea.duracion_minutos || null,
      alerta_minutos_antes: tarea.alerta_minutos_antes || 30,
      dias_semana: diasSemanaValue
    });

    this.configurarValidadoresTarea();

    // Forzar actualización de validación de días de la semana
    setTimeout(() => {
      const diasSemanaControl = this.tareaForm.get('dias_semana');
      if (diasSemanaControl && esRepetitiva) {
        diasSemanaControl.updateValueAndValidity({ emitEvent: false });
      }
    }, 100);

    this.mostrarFormularioTarea = true;
  }

  actualizarTarea(): void {
    if (!this.tareaEditando) {
      return;
    }

    const formValue = this.tareaForm.value;
    const tipoTarea = formValue.tipo_tarea;
    const eraRepetitiva = this.tareaEditando.es_repetitiva || false;
    const ahoraEsRepetitiva = tipoTarea === 'repetitiva';

    if (ahoraEsRepetitiva) {
      if (!formValue.duracion_repetitiva) {
        this.notificationService.showWarning('Debes seleccionar una duración para la tarea repetitiva');
        this.tareaForm.get('duracion_repetitiva')?.markAsTouched();
        return;
      }

      const diasSemanaControl = this.tareaForm.get('dias_semana');
      if (!diasSemanaControl) {
        this.notificationService.showWarning('Error en el formulario de días de la semana');
        return;
      }

      // Obtener valores directamente de los FormControls individuales
      const lunes = this.tareaForm.get('dias_semana.lunes')?.value || false;
      const martes = this.tareaForm.get('dias_semana.martes')?.value || false;
      const miercoles = this.tareaForm.get('dias_semana.miercoles')?.value || false;
      const jueves = this.tareaForm.get('dias_semana.jueves')?.value || false;
      const viernes = this.tareaForm.get('dias_semana.viernes')?.value || false;
      const sabado = this.tareaForm.get('dias_semana.sabado')?.value || false;
      const domingo = this.tareaForm.get('dias_semana.domingo')?.value || false;

      const tieneAlMenosUnDia = lunes || martes || miercoles || jueves || viernes || sabado || domingo;

      if (!tieneAlMenosUnDia) {
        this.notificationService.showWarning('Debes seleccionar al menos un día de la semana');
        diasSemanaControl.markAsTouched();
        return;
      }

      // Forzar actualización de validación después de verificar
      diasSemanaControl.updateValueAndValidity({ emitEvent: false });

      if (!formValue.fecha) {
        this.notificationService.showWarning('Debes seleccionar una fecha de inicio');
        this.tareaForm.get('fecha')?.markAsTouched();
        return;
      }

      if (eraRepetitiva !== ahoraEsRepetitiva) {
        this.notificationService.showWarning('No se puede cambiar el tipo de tarea de única a repetitiva al editar. Crea una nueva tarea repetitiva.');
        return;
      }

      this.notificationService.showWarning('Para editar una tarea repetitiva, debes editar cada tarea individual o crear una nueva plantilla.');
      return;
    }

    if (this.tareaForm.invalid) {
      Object.keys(this.tareaForm.controls).forEach(key => {
        this.tareaForm.get(key)?.markAsTouched();
      });
      return;
    }

    this.isUpdatingTarea = true;

    const tareaData: any = {
      titulo: formValue.titulo,
      descripcion: formValue.descripcion || undefined,
      fecha: formValue.fecha,
      hora: formValue.hora || undefined,
      duracion_minutos: formValue.duracion_minutos || undefined,
      alerta_minutos_antes: formValue.alerta_minutos_antes || 30
    };

    this.tareaService.actualizarTarea(this.tareaEditando.id, tareaData).subscribe({
      next: (response) => {
        if (response.success) {
          this.cerrarFormularioTarea();
          this.cargarHijos();
          this.cargarEstadisticas();
          if (this.mostrarTodasTareas && this.hijoSeleccionado) {
            this.cargarTareas();
          }

          this.notificationService.showSuccess('Tarea actualizada exitosamente');
        }
        this.isUpdatingTarea = false;
      },
      error: (error) => {
        console.error('Error al actualizar tarea:', error);
        this.notificationService.showHttpError(error);
        this.isUpdatingTarea = false;
      }
    });
  }

  cambiarPeriodo(periodo: 'semanal' | 'mensual'): void {
    this.periodoEstadisticas = periodo;
    this.cargarEstadisticas();
  }

  cambiarHijoFiltroEstadisticas(): void {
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

  esTareaConRetraso(tarea: any): boolean {
    if (tarea.estado !== 'realizada' || !tarea.fecha_realizacion) {
      return false;
    }

    const fechaProgramada = new Date(tarea.fecha);
    if (tarea.hora) {
      const [horas, minutos] = tarea.hora.split(':');
      fechaProgramada.setHours(parseInt(horas) || 0, parseInt(minutos) || 0, 0, 0);
    } else {
      fechaProgramada.setHours(23, 59, 59, 999);
    }

    const fechaRealizacion = new Date(tarea.fecha_realizacion);
    return fechaRealizacion > fechaProgramada;
  }

  tieneRetrasosPorDia(): boolean {
    if (!this.estadisticasDetalladas || !this.estadisticasDetalladas.retrasos_por_dia) {
      return false;
    }
    return Object.keys(this.estadisticasDetalladas.retrasos_por_dia).length > 0;
  }

  formatearFecha(fecha: string): string {
    // Si la fecha viene en formato YYYY-MM-DD, parsearla directamente sin problemas de zona horaria
    if (fecha && fecha.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [año, mes, dia] = fecha.split('-');
      const date = new Date(parseInt(año), parseInt(mes) - 1, parseInt(dia));
      return date.toLocaleDateString('es-ES', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }
    const date = new Date(fecha);
    return date.toLocaleDateString('es-ES', {
      weekday: 'long',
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
          this.cargarCodigosInvitacion();
          this.mostrarFormularioCodigo = false;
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
    // Si la fecha viene en formato YYYY-MM-DD, parsearla directamente sin problemas de zona horaria
    if (fecha && fecha.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [año, mes, dia] = fecha.split('-');
      const date = new Date(parseInt(año), parseInt(mes) - 1, parseInt(dia));
      return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    }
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

  // Detalles de Estadísticas
  abrirDetallesEstadisticas(): void {
    this.mostrarDetallesEstadisticas = true;
    this.periodoDetallesEstadisticas = this.periodoEstadisticas === 'semanal' ? 'semanal' : 'mensual';
    this.hijoFiltroDetallesEstadisticas = null;
    this.cargarDetallesEstadisticas();

    setTimeout(() => {
      const modal = document.querySelector('.detalles-estadisticas-modal');
      if (modal) {
        modal.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  }

  cerrarDetallesEstadisticas(): void {
    this.mostrarDetallesEstadisticas = false;
    this.estadisticasDetalladas = null;
  }

  cargarDetallesEstadisticas(): void {
    this.isLoadingDetallesEstadisticas = true;
    const filtros: any = {};

    if (this.periodoDetallesEstadisticas !== 'todo') {
      filtros.periodo = this.periodoDetallesEstadisticas;
    }

    if (this.hijoFiltroDetallesEstadisticas) {
      filtros.hijo_id = this.hijoFiltroDetallesEstadisticas;
    }

    this.tareaService.obtenerEstadisticasDetalladas(filtros).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.estadisticasDetalladas = response.data;
          setTimeout(() => this.crearGraficas(), 100);
        } else {
          this.notificationService.showWarning('No se pudieron cargar las estadísticas detalladas');
        }
        this.isLoadingDetallesEstadisticas = false;
      },
      error: (error) => {
        console.error('Error al cargar estadísticas detalladas:', error);
        this.notificationService.showHttpError(error);
        this.isLoadingDetallesEstadisticas = false;
      }
    });
  }

  cambiarPeriodoDetalles(periodo: 'semanal' | 'mensual' | 'todo'): void {
    this.periodoDetallesEstadisticas = periodo;
    this.cargarDetallesEstadisticas();
  }

  cambiarHijoFiltroDetalles(hijoId: number | null): void {
    this.hijoFiltroDetallesEstadisticas = hijoId;
    this.cargarDetallesEstadisticas();
  }

  crearGraficas(): void {
    if (!this.estadisticasDetalladas) return;

    // Gráfica de desempeño por hijo
    if (this.estadisticasDetalladas.desempeno_por_hijo?.length > 0) {
      const ctxDesempeno = document.getElementById('graficaDesempenoHijos') as HTMLCanvasElement;
      if (ctxDesempeno) {
        const hijos = this.estadisticasDetalladas.desempeno_por_hijo;
        new Chart(ctxDesempeno, {
          type: 'doughnut',
          data: {
            labels: hijos.map((h: any) => `${h.hijo.nombre} ${h.hijo.apellidos}`),
            datasets: [{
              data: hijos.map((h: any) => parseFloat(h.porcentaje_cumplimiento)),
              backgroundColor: [
                'rgba(102, 126, 234, 0.8)',
                'rgba(118, 75, 162, 0.8)',
                'rgba(39, 174, 96, 0.8)',
                'rgba(241, 196, 15, 0.8)',
                'rgba(231, 76, 60, 0.8)'
              ]
            }]
          },
          options: {
            responsive: true
          }
        });
      }
    }

    const ctxPorDia = document.getElementById('graficaPorDia') as HTMLCanvasElement;
    if (ctxPorDia) {
      const chartExistente = Chart.getChart(ctxPorDia);
      if (chartExistente) {
        chartExistente.destroy();
      }

      const porDia = this.estadisticasDetalladas.por_dia;
      const fechas = Object.keys(porDia).sort();
      const realizadasConRetraso = fechas.map(f => porDia[f].realizadas_con_retraso || 0);
      const noRealizadas = fechas.map(f => porDia[f].no_realizadas || 0);

      new Chart(ctxPorDia, {
        type: 'bar',
        data: {
          labels: fechas.map(f => this.formatearFecha(f)),
          datasets: [
            {
              label: 'Realizadas con Retraso',
              data: realizadasConRetraso,
              backgroundColor: 'rgba(241, 196, 15, 0.8)',
              borderColor: 'rgba(241, 196, 15, 1)',
              borderWidth: 1
            },
            {
              label: 'No Realizadas',
              data: noRealizadas,
              backgroundColor: 'rgba(231, 76, 60, 0.8)',
              borderColor: 'rgba(231, 76, 60, 1)',
              borderWidth: 1
            }
          ]
        },
        options: {
          responsive: true,
          scales: {
            y: {
              beginAtZero: true,
              stacked: false
            },
            x: {
              stacked: false
            }
          }
        }
      });
    }

    const ctxRetrasos = document.getElementById('graficaRetrasos') as HTMLCanvasElement;
    if (ctxRetrasos && this.estadisticasDetalladas.retrasos_por_dia) {
      const chartExistente = Chart.getChart(ctxRetrasos);
      if (chartExistente) {
        chartExistente.destroy();
      }

      const retrasosPorDia = this.estadisticasDetalladas.retrasos_por_dia;
      const fechas = Object.keys(retrasosPorDia).sort();
      const retrasos = fechas.map(f => retrasosPorDia[f] || 0);

      new Chart(ctxRetrasos, {
        type: 'line',
        data: {
          labels: fechas.map(f => this.formatearFecha(f)),
          datasets: [
            {
              label: 'Tareas con Retraso',
              data: retrasos,
              backgroundColor: 'rgba(241, 196, 15, 0.2)',
              borderColor: 'rgba(241, 196, 15, 1)',
              borderWidth: 2,
              fill: true,
              tension: 0.4
            }
          ]
        },
        options: {
          responsive: true,
          scales: {
            y: {
              beginAtZero: true
            }
          }
        }
      });
    }
  }

  // Solicitudes
  abrirSolicitudes(): void {
    this.mostrarSolicitudes = true;
    this.cargarSolicitudes();
  }

  cerrarSolicitudes(): void {
    this.mostrarSolicitudes = false;
  }

  cargarSolicitudesInicial(): void {
    Promise.all([
      firstValueFrom(this.solicitudProrrogaService.listarSolicitudes({ estado: 'pendiente' })),
      firstValueFrom(this.solicitudRevisionService.listarSolicitudes({ estado: 'pendiente' }))
    ]).then(([prorrogaResponse, revisionResponse]) => {
      if (prorrogaResponse.success) {
        this.solicitudesProrroga = prorrogaResponse.data.solicitudes;
      }
      if (revisionResponse.success) {
        this.solicitudesRevision = revisionResponse.data.solicitudes;
      }
    }).catch((error) => {
      console.error('Error al cargar solicitudes iniciales:', error);
    });
  }

  cargarSolicitudes(): void {
    this.isLoadingSolicitudes = true;
    const filtros = this.hijoSeleccionado ? { hijo_id: this.hijoSeleccionado.id } : {};

    Promise.all([
      firstValueFrom(this.solicitudProrrogaService.listarSolicitudes({ ...filtros, estado: 'pendiente' })),
      firstValueFrom(this.solicitudRevisionService.listarSolicitudes({ ...filtros, estado: 'pendiente' }))
    ]).then(([prorrogaResponse, revisionResponse]) => {
      if (prorrogaResponse.success) {
        this.solicitudesProrroga = prorrogaResponse.data.solicitudes;
      }
      if (revisionResponse.success) {
        this.solicitudesRevision = revisionResponse.data.solicitudes;
      }
      this.isLoadingSolicitudes = false;
    }).catch((error) => {
      console.error('Error al cargar solicitudes:', error);
      this.notificationService.showHttpError(error);
      this.isLoadingSolicitudes = false;
    });
  }

  abrirModalResponder(tipo: 'prorroga' | 'revision', id: number): void {
    this.solicitudRespondiendo = { tipo, id };
    this.respuestaForm.reset({
      estado: 'aceptada',
      accion: tipo === 'revision' ? 'cambiar_estado' : undefined,
      nueva_fecha: '',
      nueva_hora: '',
      comentario_padre: ''
    });
    this.respuestaForm.get('nueva_fecha')?.clearValidators();
    this.respuestaForm.get('nueva_hora')?.clearValidators();
    this.respuestaForm.get('nueva_fecha')?.updateValueAndValidity();
    this.respuestaForm.get('nueva_hora')?.updateValueAndValidity();
    this.mostrarModalResponder = true;
  }

  cerrarModalResponder(): void {
    this.mostrarModalResponder = false;
    this.solicitudRespondiendo = null;
    this.respuestaForm.reset();
  }

  async responderSolicitud(): Promise<void> {
    if (!this.solicitudRespondiendo) {
      return;
    }

    const formValue = this.respuestaForm.value;

    if (this.solicitudRespondiendo.tipo === 'prorroga' && formValue.estado === 'aceptada') {
      if (!formValue.nueva_fecha || !formValue.nueva_hora) {
        this.dialogService.error('Debes proporcionar una nueva fecha y hora para aceptar la prórroga', 'Error');
        return;
      }
    }

    if (this.solicitudRespondiendo.tipo === 'revision' && formValue.estado === 'aceptada' && formValue.accion === 'dar_tiempo') {
      if (!formValue.nueva_fecha || !formValue.nueva_hora) {
        this.dialogService.error('Debes proporcionar una nueva fecha y hora para dar más tiempo', 'Error');
        return;
      }
    }

    const confirmacion = await this.dialogService.confirm(
      `¿Estás seguro de ${formValue.estado === 'aceptada' ? 'aceptar' : 'denegar'} esta solicitud?`,
      'Confirmar respuesta'
    );

    if (!confirmacion) {
      return;
    }

    const respuesta: any = {
      estado: formValue.estado,
      comentario_padre: formValue.comentario_padre || undefined
    };

    if (this.solicitudRespondiendo.tipo === 'revision' && formValue.estado === 'aceptada') {
      respuesta.accion = formValue.accion;
      if (formValue.accion === 'dar_tiempo') {
        respuesta.nueva_fecha = formValue.nueva_fecha || undefined;
        respuesta.nueva_hora = formValue.nueva_hora || undefined;
      }
    }

    if (this.solicitudRespondiendo.tipo === 'prorroga' && formValue.estado === 'aceptada') {
      respuesta.nueva_fecha = formValue.nueva_fecha || undefined;
      respuesta.nueva_hora = formValue.nueva_hora || undefined;
    }

    if (this.solicitudRespondiendo.tipo === 'prorroga') {
      this.solicitudProrrogaService.responderSolicitud(this.solicitudRespondiendo.id, respuesta).subscribe({
        next: async (response: { success: boolean; message: string; data: { solicitud: SolicitudProrroga } }) => {
          if (response.success) {
            await this.dialogService.success(
              response.message,
              'Solicitud procesada'
            );
            this.cerrarModalResponder();
            this.cargarSolicitudes();
            this.cargarSolicitudesInicial();
            if (this.mostrarTodasTareas) {
              this.cargarTareas();
            }
            this.cargarHijos();
            this.cargarEstadisticas();
          }
        },
        error: (error: any) => {
          this.dialogService.error(
            error?.error?.message || 'Error al procesar la solicitud',
            'Error'
          );
        }
      });
    } else {
      this.solicitudRevisionService.responderSolicitud(this.solicitudRespondiendo.id, respuesta).subscribe({
        next: async (response: { success: boolean; message: string; data: { solicitud: SolicitudRevision } }) => {
          if (response.success) {
            await this.dialogService.success(
              response.message,
              'Solicitud procesada'
            );
            this.cerrarModalResponder();
            this.cargarSolicitudes();
            this.cargarSolicitudesInicial();
            if (this.mostrarTodasTareas) {
              this.cargarTareas();
            }
            this.cargarHijos();
            this.cargarEstadisticas();
          }
        },
        error: (error: any) => {
          this.dialogService.error(
            error?.error?.message || 'Error al procesar la solicitud',
            'Error'
          );
        }
      });
    }
  }

  getTipoSolicitud(solicitud: SolicitudProrroga | SolicitudRevision): string {
    if ('nueva_fecha' in solicitud || 'nueva_hora' in solicitud) {
      return 'Prórroga';
    }
    return 'Revisión';
  }

  getSolicitudTarea(solicitud: SolicitudProrroga | SolicitudRevision): any {
    return solicitud.tarea;
  }

  getSolicitudHijo(solicitud: SolicitudProrroga | SolicitudRevision): any {
    return solicitud.hijo;
  }

  abrirGestionarMeta(hijo: HijoConTareas): void {
    this.hijoParaMeta = hijo;
    this.metaEditando = null;
    this.metaForm.reset();
    this.metaForm.patchValue({
      grupo_familiar_id: this.grupoFamiliarId,
      hijo_id: hijo.id
    });
    this.cargarMetaActual(hijo.id);
    this.mostrarGestionarMeta = true;
  }

  cerrarGestionarMeta(): void {
    this.mostrarGestionarMeta = false;
    this.mostrarCrearEditarMeta = false;
    this.hijoParaMeta = null;
    this.metaActual = null;
    this.metaEditando = null;
    this.metaForm.reset();
  }

  abrirCrearEditarMeta(): void {
    this.metaEditando = null;
    this.metaForm.reset();
    if (this.hijoParaMeta) {
      this.metaForm.patchValue({
        grupo_familiar_id: this.grupoFamiliarId,
        hijo_id: this.hijoParaMeta.id
      });
    }
    this.mostrarCrearEditarMeta = true;
  }

  cerrarCrearEditarMeta(): void {
    this.mostrarCrearEditarMeta = false;
    this.metaEditando = null;
    this.metaForm.reset();
    if (this.hijoParaMeta) {
      this.metaForm.patchValue({
        grupo_familiar_id: this.grupoFamiliarId,
        hijo_id: this.hijoParaMeta.id
      });
    }
  }

  cargarMetaActual(hijoId: number): void {
    this.isLoadingMeta = true;
    this.metaService.obtenerMetaActual(hijoId).subscribe({
      next: (response: { success: boolean; data: { meta: Meta | null } }) => {
        if (response.success) {
          this.metaActual = response.data.meta;
          if (this.metaActual) {
            this.metaForm.patchValue({
              grupo_familiar_id: this.metaActual.grupo_familiar_id,
              hijo_id: this.metaActual.hijo_id,
              titulo: this.metaActual.titulo,
              premio: this.metaActual.premio,
              porcentaje_requerido: this.metaActual.porcentaje_requerido,
              fecha_inicio: this.metaActual.fecha_inicio,
              fecha_fin: this.metaActual.fecha_fin
            });
          }
        }
        this.isLoadingMeta = false;
      },
      error: (error: any) => {
        this.isLoadingMeta = false;
        this.notificationService.showHttpError(error);
      }
    });
  }

  editarMeta(meta: Meta): void {
    // Establecer la meta que se está editando
    this.metaEditando = meta;

    this.metaForm.patchValue({
      grupo_familiar_id: meta.grupo_familiar_id,
      hijo_id: meta.hijo_id,
      titulo: meta.titulo,
      premio: meta.premio,
      porcentaje_requerido: meta.porcentaje_requerido,
      fecha_inicio: meta.fecha_inicio,
      fecha_fin: meta.fecha_fin
    });

    this.mostrarCrearEditarMeta = true;
  }

  cancelarEditarMeta(): void {
    this.metaEditando = null;
    if (this.metaActual) {
      this.metaForm.patchValue({
        titulo: this.metaActual.titulo,
        premio: this.metaActual.premio,
        porcentaje_requerido: this.metaActual.porcentaje_requerido,
        fecha_inicio: this.metaActual.fecha_inicio,
        fecha_fin: this.metaActual.fecha_fin
      });
    } else {
      this.metaForm.reset();
      if (this.hijoParaMeta) {
        this.metaForm.patchValue({
          grupo_familiar_id: this.grupoFamiliarId,
          hijo_id: this.hijoParaMeta.id
        });
      }
    }
  }

  async eliminarMeta(): Promise<void> {
    if (!this.metaActual) return;

    const confirmacion = await this.dialogService.confirm(
      '¿Estás seguro de que deseas eliminar esta meta?',
      'Eliminar Meta'
    );

    if (!confirmacion) return;

    this.metaService.eliminarMeta(this.metaActual.id).subscribe({
      next: async (response: { success: boolean; message: string }) => {
        if (response.success) {
          await this.dialogService.success('Meta eliminada exitosamente', 'Éxito');
          this.metaActual = null;
          if (this.hijoParaMeta) {
            this.cargarMetaActual(this.hijoParaMeta.id);
          }
          this.cargarHijos();
        }
      },
      error: (error: any) => {
        this.dialogService.error(
          error?.error?.message || 'Error al eliminar la meta',
          'Error'
        );
      }
    });
  }

  crearOActualizarMeta(): void {
    if (this.metaForm.invalid) {
      Object.keys(this.metaForm.controls).forEach(key => {
        this.metaForm.get(key)?.markAsTouched();
      });
      return;
    }

    // Usar setTimeout para evitar ExpressionChangedAfterItHasBeenCheckedError
    setTimeout(() => {
      if (this.metaEditando) {
        this.actualizarMeta();
      } else {
        this.crearMeta();
      }
    }, 0);
  }

  crearMeta(): void {
    const formValue = this.metaForm.value;

    // Preparar los datos para enviar al backend
    const metaData = {
      grupo_familiar_id: formValue.grupo_familiar_id,
      hijo_id: formValue.hijo_id,
      titulo: formValue.titulo,
      premio: formValue.premio,
      porcentaje_requerido: formValue.porcentaje_requerido,
      fecha_inicio: formValue.fecha_inicio,
      fecha_fin: formValue.fecha_fin
    };

    this.metaService.crearMeta(metaData).subscribe({
      next: async (response: { success: boolean; message: string; data: { meta: Meta } }) => {
        if (response.success) {
          await this.dialogService.success('Meta creada exitosamente', 'Éxito');
          this.cerrarCrearEditarMeta();
          if (this.hijoParaMeta) {
            this.cargarMetaActual(this.hijoParaMeta.id);
          }
          this.cargarHijos();
        }
      },
      error: (error: any) => {
        console.error('Error al crear meta:', error);
        this.dialogService.error(
          error?.error?.message || 'Error al crear la meta',
          'Error'
        );
      }
    });
  }

  actualizarMeta(): void {
    if (!this.metaEditando) return;

    const formValue = this.metaForm.value;

    // Preparar los datos para enviar al backend (igual que crearMeta)
    const metaData = {
      grupo_familiar_id: formValue.grupo_familiar_id,
      hijo_id: formValue.hijo_id,
      titulo: formValue.titulo,
      premio: formValue.premio,
      porcentaje_requerido: formValue.porcentaje_requerido,
      fecha_inicio: formValue.fecha_inicio,
      fecha_fin: formValue.fecha_fin
    };

    this.metaService.actualizarMeta(this.metaEditando.id, metaData).subscribe({
      next: async (response: { success: boolean; message: string; data: { meta: Meta } }) => {
        if (response.success) {
          await this.dialogService.success('Meta actualizada exitosamente', 'Éxito');
          this.cerrarCrearEditarMeta();
          if (this.hijoParaMeta) {
            this.cargarMetaActual(this.hijoParaMeta.id);
          }
          this.cargarHijos();
        }
      },
      error: (error: any) => {
        console.error('Error al actualizar meta:', error);
        this.dialogService.error(
          error?.error?.message || 'Error al actualizar la meta',
          'Error'
        );
      }
    });
  }
}
