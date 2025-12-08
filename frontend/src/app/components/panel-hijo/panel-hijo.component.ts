import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { TareaService } from '../../services/tarea.service';
import { MetaService } from '../../services/meta.service';
import { NotificationService } from '../../services/notification.service';
import { DialogService } from '../../services/dialog.service';
import { SolicitudProrrogaService } from '../../services/solicitud-prorroga.service';
import { SolicitudRevisionService } from '../../services/solicitud-revision.service';
import { GamificacionService } from '../../services/gamificacion.service';
import { RecordatorioService } from '../../services/recordatorio.service';
import { Tarea, Estadisticas } from '../../models/tarea.model';
import { Usuario } from '../../models/usuario.model';
import { Meta } from '../../models/meta.model';
import { PuntosEstrellas, ComparacionSemanal } from '../../models/gamificacion.model';
import { CrearSolicitudProrrogaRequest } from '../../models/solicitud-prorroga.model';
import { CrearSolicitudRevisionRequest } from '../../models/solicitud-revision.model';
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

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
  periodoTareas: 'dia' | 'semana' | 'mes' = 'dia';
  metaActual: Meta | null = null;
  isLoadingMeta = false;
  estadisticas: Estadisticas | null = null;
  periodoEstadisticas: 'semanal' | 'mensual' = 'semanal';
  isLoadingEstadisticas = false;
  mostrarDetallesEstadisticas = false;
  estadisticasDetalladas: any = null;
  isLoadingDetallesEstadisticas = false;
  periodoDetallesEstadisticas: 'semanal' | 'mensual' | 'todo' = 'semanal';
  mostrarDetalleTarea = false;
  tareaDetalle: Tarea | null = null;
  mostrarModalProrroga = false;
  mostrarModalRevision = false;
  tareaParaProrroga: Tarea | null = null;
  tareaParaRevision: Tarea | null = null;
  prorrogaForm: FormGroup;
  revisionForm: FormGroup;

  // Gamificación
  puntosEstrellas: PuntosEstrellas | null = null;
  comparacionSemanal: ComparacionSemanal | null = null;
  isLoadingGamificacion = false;

  recordatoriosPadre: any[] = [];

  private estadisticasCache: { data: any; timestamp: number } | null = null;
  private cacheTimeout = 5 * 60 * 1000;
  chartsLoaded = false;

  constructor(
    private authService: AuthService,
    private tareaService: TareaService,
    private metaService: MetaService,
    private notificationService: NotificationService,
    private dialogService: DialogService,
    private solicitudProrrogaService: SolicitudProrrogaService,
    private solicitudRevisionService: SolicitudRevisionService,
    private gamificacionService: GamificacionService,
    private recordatorioService: RecordatorioService,
    private fb: FormBuilder
  ) {
    this.prorrogaForm = this.fb.group({
      nueva_fecha: ['', Validators.required],
      nueva_hora: ['', Validators.required],
      justificacion: ['', Validators.required]
    });

    this.revisionForm = this.fb.group({
      nuevo_estado: ['realizada', Validators.required],
      justificacion: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.usuario = this.authService.getCurrentUser();
    this.cargarTareas();
    this.cargarEstadisticas();
    if (this.usuario) {
      this.cargarMetaActual();
      this.cargarGamificacion();
      this.cargarRecordatorios();
    }

    this.notificationService.setOnSolicitudAceptadaCallback(() => {
      this.estadisticasCache = null;
      this.cargarTareas();
      this.cargarEstadisticas();
      this.cargarMetaActual();
      this.cargarGamificacion();
    });

    this.notificationService.iniciarNotificacionesPush();
  }

  ngOnDestroy(): void {
    this.notificationService.detenerNotificacionesPush();
  }

  cargarMetaActual(): void {
    if (!this.usuario) return;
    this.isLoadingMeta = true;
    this.metaService.obtenerMetaActual(this.usuario.id).subscribe({
      next: (response: { success: boolean; data: { meta: Meta | null } }) => {
        if (response.success) {
          this.metaActual = response.data.meta;
        } else {
          this.metaActual = null;
        }
        this.isLoadingMeta = false;
      },
      error: (error: any) => {
        console.error('Error al cargar meta actual:', error);
        // No mostrar error si es 404 o si no hay meta asignada
        if (error.status !== 404 && error.status !== 500) {
          this.notificationService.showHttpError(error);
        }
        this.metaActual = null;
        this.isLoadingMeta = false;
      }
    });
  }

  cargarTareas(): void {
    this.isLoading = true;
    const filtros: any = {};

    // Solo agregar filtro de estado si no está vacío
    if (this.filtroEstado && this.filtroEstado.trim() !== '') {
      filtros.estado = this.filtroEstado;
    }

    const hoy = new Date();
    let fechaDesde: string;
    let fechaHasta: string;

    // Función para obtener la fecha local en formato YYYY-MM-DD
    const obtenerFechaLocal = (fecha: Date): string => {
      const año = fecha.getFullYear();
      const mes = String(fecha.getMonth() + 1).padStart(2, '0');
      const dia = String(fecha.getDate()).padStart(2, '0');
      return `${año}-${mes}-${dia}`;
    };

    if (this.periodoTareas === 'dia') {
      fechaDesde = obtenerFechaLocal(hoy);
      fechaHasta = fechaDesde;
    } else if (this.periodoTareas === 'semana') {
      const inicioSemana = new Date(hoy);
      inicioSemana.setDate(hoy.getDate() - hoy.getDay());
      inicioSemana.setHours(0, 0, 0, 0);
      fechaDesde = obtenerFechaLocal(inicioSemana);
      const finSemana = new Date(inicioSemana);
      finSemana.setDate(inicioSemana.getDate() + 6);
      finSemana.setHours(23, 59, 59, 999);
      fechaHasta = obtenerFechaLocal(finSemana);
    } else { // mes
      fechaDesde = obtenerFechaLocal(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
      fechaHasta = obtenerFechaLocal(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0));
    }

    filtros.fecha_desde = fechaDesde;
    filtros.fecha_hasta = fechaHasta;

    this.tareaService.listarTareas(filtros).subscribe({
      next: (response) => {
        if (response.success && response.data && response.data.tareas) {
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
        } else {
          this.tareas = [];
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error al cargar tareas:', error);
        this.notificationService.showHttpError(error);
        this.tareas = [];
        this.isLoading = false;
      }
    });
  }

  cargarEstadisticas(): void {
    // Verificar cache
    if (this.estadisticasCache &&
        Date.now() - this.estadisticasCache.timestamp < this.cacheTimeout) {
      this.estadisticas = this.estadisticasCache.data;
      return;
    }

    this.isLoadingEstadisticas = true;
    this.tareaService.obtenerEstadisticas({ periodo: this.periodoEstadisticas }).subscribe({
      next: (response) => {
        if (response.success) {
          this.estadisticas = response.data.estadisticas;
          this.estadisticasCache = {
            data: response.data.estadisticas,
            timestamp: Date.now()
          };
        }
        this.isLoadingEstadisticas = false;
      },
      error: (error) => {
        console.error('Error al cargar estadísticas:', error);
        // No mostrar error si es un error del servidor, solo loguear
        this.estadisticas = null;
        this.isLoadingEstadisticas = false;
      }
    });
  }

  cambiarPeriodo(periodo: 'semanal' | 'mensual'): void {
    this.periodoEstadisticas = periodo;
    this.cargarEstadisticas();
  }

  cambiarPeriodoTareas(periodo: 'dia' | 'semana' | 'mes'): void {
    this.periodoTareas = periodo;
    this.estadisticasCache = null;
    this.cargarTareas();
  }

  cargarGraficasLazy(): void {
    if (this.chartsLoaded) return;
    this.chartsLoaded = true;
  }

  abrirDetallesEstadisticas(): void {
    this.cargarGraficasLazy();
    this.mostrarDetallesEstadisticas = true;
    this.periodoDetallesEstadisticas = this.periodoEstadisticas === 'semanal' ? 'semanal' : 'mensual';
    this.cargarDetallesEstadisticas();
    setTimeout(() => {
      const modal = document.querySelector('.detalles-estadisticas-modal');
      if (modal) {
        modal.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    this.tareaService.obtenerEstadisticasDetalladas(filtros).subscribe({
      next: (response: { success: boolean; data: any }) => {
        if (response.success) {
          this.estadisticasDetalladas = response.data;
          setTimeout(() => {
            this.crearGraficas();
          }, 100);
        }
        this.isLoadingDetallesEstadisticas = false;
      },
      error: (error: any) => {
        this.notificationService.showHttpError(error);
        this.isLoadingDetallesEstadisticas = false;
      }
    });
  }

  cambiarPeriodoDetalles(periodo: 'semanal' | 'mensual' | 'todo'): void {
    this.periodoDetallesEstadisticas = periodo;
    this.cargarDetallesEstadisticas();
  }

  crearGraficas(): void {
    if (!this.estadisticasDetalladas) return;

    const ctxPorDia = document.getElementById('graficaPorDia') as HTMLCanvasElement;
    if (ctxPorDia && this.estadisticasDetalladas.por_dia) {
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
          labels: fechas.map(f => this.formatearFechaSimple(f)),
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
          maintainAspectRatio: false,
          scales: {
            y: {
              beginAtZero: true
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
          labels: fechas.map(f => this.formatearFechaSimple(f)),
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
          maintainAspectRatio: false,
          scales: {
            y: {
              beginAtZero: true
            }
          }
        }
      });
    }
  }

  abrirDetalleTarea(tarea: Tarea): void {
    this.tareaDetalle = tarea;
    this.mostrarDetalleTarea = true;
  }

  cerrarDetalleTarea(): void {
    this.mostrarDetalleTarea = false;
    this.tareaDetalle = null;
  }

  formatearFechaSimple(fecha: string): string {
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
      month: 'short',
      day: 'numeric'
    });
  }

  tieneRetrasosPorDia(): boolean {
    if (!this.estadisticasDetalladas || !this.estadisticasDetalladas.retrasos_por_dia) {
      return false;
    }
    return Object.keys(this.estadisticasDetalladas.retrasos_por_dia).length > 0;
  }

  isUpdatingTarea = false;
  updatingTareaId: number | null = null;

  async actualizarEstadoTarea(tarea: Tarea, nuevoEstado: 'realizada' | 'no_realizada'): Promise<void> {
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
            this.cargarEstadisticas();
            this.cargarMetaActual();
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
      this.isUpdatingTarea = true;
      this.updatingTareaId = tarea.id;

      this.tareaService.actualizarEstadoTarea(tarea.id, { estado: nuevoEstado }).subscribe({
        next: (response) => {
          if (response.success) {
            // Verificar si fue a tiempo usando la tarea actualizada del servidor
            const tareaActualizada = response.data.tarea;
            const aTiempo = this.esTareaATiempo(tareaActualizada);
            this.notificationService.mostrarMensajeMotivacional(true, aTiempo);

            this.cargarTareas();
            this.cargarEstadisticas();
            this.cargarMetaActual();
            this.cargarGamificacion();

            setTimeout(() => {
              if (this.metaActual && this.metaActual.porcentaje_actual &&
                  this.metaActual.porcentaje_actual >= this.metaActual.porcentaje_requerido) {
                this.notificationService.mostrarCelebracionMeta(this.metaActual);
              }
            }, 500);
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
    this.estadisticasCache = null;
    this.cargarTareas();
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

  abrirModalProrroga(tarea: Tarea): void {
    this.tareaParaProrroga = tarea;
    this.prorrogaForm.reset({
      nueva_fecha: tarea.fecha,
      nueva_hora: tarea.hora || '',
      justificacion: ''
    });
    this.mostrarModalProrroga = true;
  }

  cerrarModalProrroga(): void {
    this.mostrarModalProrroga = false;
    this.tareaParaProrroga = null;
    this.prorrogaForm.reset();
  }

  async crearSolicitudProrroga(): Promise<void> {
    if (this.prorrogaForm.invalid || !this.tareaParaProrroga) {
      Object.keys(this.prorrogaForm.controls).forEach(key => {
        this.prorrogaForm.get(key)?.markAsTouched();
      });
      this.notificationService.showError('Por favor completa todos los campos requeridos');
      return;
    }

    const formValue = this.prorrogaForm.value;

    // Validar que la nueva fecha/hora no sea anterior a la fecha/hora actual
    // Si la fecha es la misma, permitir cambiar solo la hora
    const fechaOriginal = this.tareaParaProrroga.fecha;
    const horaOriginal = this.tareaParaProrroga.hora || '00:00';

    // Crear objetos Date con fecha y hora para comparar correctamente
    const crearFechaHora = (fecha: string, hora: string): Date => {
      const [horas, minutos] = hora.split(':');
      const fechaHora = new Date(fecha);
      fechaHora.setHours(parseInt(horas) || 0, parseInt(minutos) || 0, 0, 0);
      return fechaHora;
    };

    const nuevaFechaHora = crearFechaHora(formValue.nueva_fecha, formValue.nueva_hora || '00:00');
    const fechaHoraOriginal = crearFechaHora(fechaOriginal, horaOriginal);
    const ahora = new Date();

    // Si la fecha es la misma que la original, permitir cualquier cambio de hora
    if (formValue.nueva_fecha === fechaOriginal) {
      // Permitir cambiar la hora sin restricciones si es la misma fecha
      // No hacer validación adicional
    } else {
      // Si cambia la fecha, validar que no sea anterior a hoy
      const nuevaFecha = new Date(formValue.nueva_fecha);
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      nuevaFecha.setHours(0, 0, 0, 0);

      if (nuevaFecha < hoy) {
        this.notificationService.showError('La nueva fecha no puede ser anterior a hoy');
        return;
      }
    }

    const solicitud: CrearSolicitudProrrogaRequest = {
      tarea_id: this.tareaParaProrroga.id,
      nueva_fecha: formValue.nueva_fecha,
      nueva_hora: formValue.nueva_hora,
      justificacion: formValue.justificacion
    };

    this.solicitudProrrogaService.crearSolicitud(solicitud).subscribe({
      next: (response) => {
        if (response.success) {
          this.notificationService.showSuccess('Solicitud de prórroga enviada exitosamente');
          this.cerrarModalProrroga();
          this.estadisticasCache = null;
          this.cargarTareas();
          this.cargarEstadisticas();
        }
      },
      error: (error) => {
        console.error('Error al crear solicitud de prórroga:', error);
        this.notificationService.showHttpError(error);
      }
    });
  }

  abrirModalRevision(tarea: Tarea): void {
    this.tareaParaRevision = tarea;
    const nuevoEstado = tarea.estado === 'no_realizada' ? 'realizada' : 'no_realizada';
    this.revisionForm.reset({
      nuevo_estado: nuevoEstado,
      justificacion: ''
    });
    this.mostrarModalRevision = true;
  }

  cerrarModalRevision(): void {
    this.mostrarModalRevision = false;
    this.tareaParaRevision = null;
    this.revisionForm.reset();
  }

  cargarGamificacion(): void {
    if (!this.usuario) return;
    this.isLoadingGamificacion = true;

    this.gamificacionService.obtenerPuntosEstrellas().subscribe({
      next: (response) => {
        if (response.success) {
          this.puntosEstrellas = response.data;
        }
        this.isLoadingGamificacion = false;
      },
      error: (error) => {
        console.error('Error al cargar puntos y estrellas:', error);
        // No mostrar error si es un error del servidor, solo loguear
        this.puntosEstrellas = null;
        this.isLoadingGamificacion = false;
      }
    });

    this.gamificacionService.obtenerComparacionSemanal().subscribe({
      next: (response) => {
        if (response.success) {
          this.comparacionSemanal = response.data;
        }
      },
      error: () => {
        this.comparacionSemanal = null;
      }
    });
  }

  cargarRecordatorios(): void {
    if (!this.usuario) return;

    this.recordatorioService.obtenerRecordatoriosPorHijo().subscribe({
      next: (response) => {
        if (response.success) {
          this.recordatoriosPadre = response.data.recordatorios;
        }
      },
      error: (error) => {
        console.error('Error al cargar recordatorios del padre:', error);
      }
    });
  }

  esTareaATiempo(tarea: Tarea): boolean {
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
    return fechaRealizacion <= fechaProgramada;
  }

  async crearSolicitudRevision(): Promise<void> {
    if (this.revisionForm.invalid || !this.tareaParaRevision) {
      Object.keys(this.revisionForm.controls).forEach(key => {
        this.revisionForm.get(key)?.markAsTouched();
      });
      this.notificationService.showError('Por favor completa todos los campos requeridos');
      return;
    }

    const formValue = this.revisionForm.value;

    // Validar que el nuevo estado sea diferente al actual
    if (formValue.nuevo_estado === this.tareaParaRevision.estado) {
      this.notificationService.showError('El nuevo estado debe ser diferente al estado actual');
      return;
    }

    const solicitud: CrearSolicitudRevisionRequest = {
      tarea_id: this.tareaParaRevision.id,
      nuevo_estado: formValue.nuevo_estado,
      justificacion: formValue.justificacion
    };

    this.solicitudRevisionService.crearSolicitud(solicitud).subscribe({
      next: (response) => {
        if (response.success) {
          this.notificationService.showSuccess('Solicitud de revisión enviada exitosamente');
          this.cerrarModalRevision();
          this.estadisticasCache = null;
          this.cargarTareas();
          this.cargarEstadisticas();
        }
      },
      error: (error) => {
        console.error('Error al crear solicitud de revisión:', error);
        this.notificationService.showHttpError(error);
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
