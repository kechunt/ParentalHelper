import { Injectable, OnDestroy } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { interval, Subscription } from 'rxjs';
import { TareaService } from './tarea.service';
import { AuthService } from './auth.service';
import { SolicitudProrrogaService } from './solicitud-prorroga.service';
import { SolicitudRevisionService } from './solicitud-revision.service';

@Injectable({
  providedIn: 'root'
})
export class NotificationService implements OnDestroy {
  private tareasProximasSubscription?: Subscription;
  private solicitudesSubscription?: Subscription;
  private checkInterval = 60000;
  private solicitudesNotificadas = new Set<number>();
  private onSolicitudAceptada?: () => void;

  constructor(
    private toastr: ToastrService,
    private tareaService: TareaService,
    private authService: AuthService,
    private solicitudProrrogaService: SolicitudProrrogaService,
    private solicitudRevisionService: SolicitudRevisionService
  ) {}

  ngOnDestroy(): void {
    this.detenerNotificacionesPush();
  }

  /**
   * Muestra un mensaje de éxito
   */
  showSuccess(message: string, title: string = 'Éxito'): void {
    this.toastr.success(message, title, {
      timeOut: 4000,
      positionClass: 'toast-top-right'
    });
  }

  /**
   * Muestra un mensaje de error
   */
  showError(message: string, title: string = 'Error'): void {
    this.toastr.error(message, title, {
      timeOut: 6000,
      positionClass: 'toast-top-right',
      disableTimeOut: false
    });
  }

  /**
   * Muestra un mensaje de advertencia
   */
  showWarning(message: string, title: string = 'Advertencia'): void {
    this.toastr.warning(message, title, {
      timeOut: 5000,
      positionClass: 'toast-top-right'
    });
  }

  /**
   * Muestra un mensaje informativo
   */
  showInfo(message: string, title: string = 'Información'): void {
    this.toastr.info(message, title, {
      timeOut: 4000,
      positionClass: 'toast-top-right'
    });
  }

  /**
   * Muestra un mensaje de error desde una respuesta HTTP
   */
  showHttpError(error: any): void {
    let message = 'Ha ocurrido un error inesperado';

    if (error?.error?.message) {
      message = error.error.message;
    } else if (error?.message) {
      message = error.message;
    } else if (typeof error === 'string') {
      message = error;
    }

    this.showError(message);
  }

  /**
   * Limpia todas las notificaciones visibles
   */
  clear(): void {
    this.toastr.clear();
  }

  /**
   * Inicia las notificaciones push para tareas próximas a vencer
   */
  iniciarNotificacionesPush(): void {
    const usuario = this.authService.getCurrentUser();
    if (!usuario || usuario.tipo_usuario !== 'hijo') {
      return;
    }

    // Verificar tareas próximas cada minuto
    this.tareasProximasSubscription = interval(this.checkInterval).subscribe(() => {
      this.verificarTareasProximas();
    });

    // Verificar respuestas a solicitudes cada 30 segundos
    this.solicitudesSubscription = interval(30000).subscribe(() => {
      this.verificarRespuestasSolicitudes();
    });

    // Verificación inicial
    this.verificarTareasProximas();
    this.verificarRespuestasSolicitudes();
  }

  /**
   * Detiene las notificaciones push
   */
  detenerNotificacionesPush(): void {
    if (this.tareasProximasSubscription) {
      this.tareasProximasSubscription.unsubscribe();
    }
    if (this.solicitudesSubscription) {
      this.solicitudesSubscription.unsubscribe();
    }
  }

  /**
   * Verifica tareas próximas a vencer y muestra notificaciones
   */
  private verificarTareasProximas(): void {
    this.tareaService.obtenerTareas({ estado: 'pendiente' }).subscribe({
      next: (response) => {
        if (response.success && response.data.tareas) {
          const ahora = new Date();
          const tareasProximas = response.data.tareas.filter((tarea: any) => {
            if (!tarea.hora || tarea.estado !== 'pendiente') return false;

            const [horas, minutos] = tarea.hora.split(':');
            const fechaTarea = new Date(tarea.fecha);
            fechaTarea.setHours(parseInt(horas), parseInt(minutos), 0, 0);

            const minutosAntes = tarea.alerta_minutos_antes || 30;
            const tiempoAlerta = new Date(fechaTarea.getTime() - minutosAntes * 60000);
            const tiempoLimite = new Date(fechaTarea.getTime() - (minutosAntes - 1) * 60000);

            return ahora >= tiempoAlerta && ahora <= tiempoLimite;
          });

          tareasProximas.forEach((tarea: any) => {
            const [horas, minutos] = tarea.hora.split(':');
            const fechaTarea = new Date(tarea.fecha);
            fechaTarea.setHours(parseInt(horas), parseInt(minutos), 0, 0);

            const minutosRestantes = Math.round((fechaTarea.getTime() - ahora.getTime()) / 60000);
            this.showWarning(
              `⏰ Tarea próxima: "${tarea.titulo}" en ${minutosRestantes} minutos`,
              'Recordatorio'
            );
          });
        }
      },
      error: () => {
        // Silenciar errores en verificación automática
      }
    });
  }

  /**
   * Establece callback para recargar tareas cuando se acepta una solicitud
   */
  setOnSolicitudAceptadaCallback(callback: () => void): void {
    this.onSolicitudAceptada = callback;
  }

  /**
   * Verifica respuestas del padre a solicitudes
   */
  private verificarRespuestasSolicitudes(): void {
    // Verificar prorrogas
    this.solicitudProrrogaService.obtenerSolicitudes().subscribe({
      next: (response) => {
        if (response.success && response.data.solicitudes) {
          const respondidas = response.data.solicitudes.filter((s: any) =>
            s.estado === 'aceptada' || s.estado === 'denegada'
          );
          respondidas.forEach((solicitud: any) => {
            const solicitudId = solicitud.id;

            // Solo notificar si no se ha notificado antes
            if (!this.solicitudesNotificadas.has(solicitudId)) {
              this.solicitudesNotificadas.add(solicitudId);

              if (solicitud.estado === 'aceptada') {
                this.showSuccess(
                  `✅ Tu solicitud de prórroga para "${solicitud.tarea?.titulo}" fue aceptada`,
                  'Solicitud Aceptada'
                );
                if (this.onSolicitudAceptada) {
                  this.onSolicitudAceptada();
                }
              } else if (solicitud.estado === 'denegada') {
                this.showInfo(
                  `ℹ️ Tu solicitud de prórroga para "${solicitud.tarea?.titulo}" fue rechazada`,
                  'Solicitud Rechazada'
                );
              }
            }
          });
        }
      },
      error: () => {
        // Silenciar errores
      }
    });

    // Verificar revisiones
    this.solicitudRevisionService.obtenerSolicitudes().subscribe({
      next: (response) => {
        if (response.success && response.data.solicitudes) {
          const respondidas = response.data.solicitudes.filter((s: any) =>
            s.estado === 'aceptada' || s.estado === 'denegada'
          );
          respondidas.forEach((solicitud: any) => {
            const solicitudId = solicitud.id;

            // Solo notificar si no se ha notificado antes
            if (!this.solicitudesNotificadas.has(solicitudId)) {
              this.solicitudesNotificadas.add(solicitudId);

              if (solicitud.estado === 'aceptada') {
                const tareaTitulo = solicitud.tarea?.titulo || 'la tarea';
                const nuevoEstado = solicitud.nuevo_estado === 'realizada' ? 'realizada' : 'no realizada';
                this.showSuccess(
                  `✅ Tu solicitud de cambio fue aceptada. La tarea "${tareaTitulo}" ahora está marcada como ${nuevoEstado}`,
                  'Solicitud Aceptada'
                );
                if (this.onSolicitudAceptada) {
                  this.onSolicitudAceptada();
                }
              } else if (solicitud.estado === 'denegada') {
                this.showInfo(
                  `ℹ️ Tu solicitud de revisión fue rechazada`,
                  'Solicitud Rechazada'
                );
              }
            }
          });
        }
      },
      error: () => {
        // Silenciar errores
      }
    });
  }

  /**
   * Muestra mensaje motivacional al completar tarea
   */
  mostrarMensajeMotivacional(tareaCompletada: boolean, aTiempo: boolean): void {
    const mensajes = {
      aTiempo: [
        '🎉 ¡Excelente! Completaste la tarea a tiempo',
        '⭐ ¡Genial! Sigues así',
        '💪 ¡Muy bien! Eres muy responsable',
        '🌟 ¡Perfecto! Lo hiciste justo a tiempo'
      ],
      conRetraso: [
        '✅ ¡Bien hecho! Completaste la tarea',
        '👍 ¡Sigue así! Lo importante es completarla',
        '💫 ¡Buen trabajo!'
      ]
    };

    if (tareaCompletada) {
      const listaMensajes = aTiempo ? mensajes.aTiempo : mensajes.conRetraso;
      const mensaje = listaMensajes[Math.floor(Math.random() * listaMensajes.length)];
      this.showSuccess(mensaje, '¡Bien hecho!');
    }
  }

  /**
   * Muestra celebración al cumplir meta
   */
  mostrarCelebracionMeta(meta: any): void {
    this.toastr.success(
      `🎊 ¡FELICIDADES! 🎊<br>Has cumplido tu meta "${meta.titulo}"<br>Premio: ${meta.premio}`,
      '¡Meta Cumplida!',
      {
        timeOut: 10000,
        enableHtml: true,
        positionClass: 'toast-top-center'
      }
    );
  }
}

