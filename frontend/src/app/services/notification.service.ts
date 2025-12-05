import { Injectable } from '@angular/core';
import { ToastrService } from 'ngx-toastr';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  constructor(private toastr: ToastrService) {}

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
}

