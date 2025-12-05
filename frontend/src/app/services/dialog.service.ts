import { Injectable } from '@angular/core';
import Swal, { SweetAlertOptions, SweetAlertResult } from 'sweetalert2';

/**
 * Servicio para mostrar diálogos modernos usando SweetAlert2
 * Reemplaza los diálogos nativos alert(), confirm() y prompt()
 * 
 * Nota: SweetAlert2 está configurado en angular.json como allowedCommonJsDependencies
 */
@Injectable({
  providedIn: 'root'
})
export class DialogService {

  /**
   * Muestra un diálogo de confirmación
   * @param message - Mensaje a mostrar
   * @param title - Título del diálogo (opcional)
   * @returns Promise<boolean> - true si el usuario confirma, false si cancela
   */
  async confirm(message: string, title: string = 'Confirmar'): Promise<boolean> {
    const result: SweetAlertResult = await Swal.fire({
      title: title,
      text: message,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      reverseButtons: true
    });

    return result.isConfirmed;
  }

  /**
   * Muestra un diálogo de entrada de texto (reemplaza prompt())
   * @param message - Mensaje a mostrar
   * @param title - Título del diálogo (opcional)
   * @param placeholder - Placeholder del input (opcional)
   * @param defaultValue - Valor por defecto (opcional)
   * @returns Promise<string | null> - El texto ingresado o null si se cancela
   */
  async prompt(
    message: string, 
    title: string = 'Entrada', 
    placeholder: string = 'Escribe aquí...',
    defaultValue: string = ''
  ): Promise<string | null> {
    const result: SweetAlertResult = await Swal.fire({
      title: title,
      text: message,
      input: 'textarea',
      inputPlaceholder: placeholder,
      inputValue: defaultValue,
      showCancelButton: true,
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      inputValidator: (value) => {
        if (!value || value.trim() === '') {
          return 'Debes ingresar un valor';
        }
        return null;
      }
    });

    if (result.isConfirmed && result.value) {
      return result.value.trim();
    }

    return null;
  }

  /**
   * Muestra un diálogo de alerta (información)
   * @param message - Mensaje a mostrar
   * @param title - Título del diálogo (opcional)
   */
  async alert(message: string, title: string = 'Información'): Promise<void> {
    await Swal.fire({
      title: title,
      text: message,
      icon: 'info',
      confirmButtonText: 'Aceptar',
      confirmButtonColor: '#3085d6'
    });
  }

  /**
   * Muestra un diálogo de éxito
   * @param message - Mensaje a mostrar
   * @param title - Título del diálogo (opcional)
   */
  async success(message: string, title: string = 'Éxito'): Promise<void> {
    await Swal.fire({
      title: title,
      text: message,
      icon: 'success',
      confirmButtonText: 'Aceptar',
      confirmButtonColor: '#28a745'
    });
  }

  /**
   * Muestra un diálogo de error
   * @param message - Mensaje a mostrar
   * @param title - Título del diálogo (opcional)
   */
  async error(message: string, title: string = 'Error'): Promise<void> {
    await Swal.fire({
      title: title,
      text: message,
      icon: 'error',
      confirmButtonText: 'Aceptar',
      confirmButtonColor: '#dc3545'
    });
  }

  /**
   * Muestra un diálogo de advertencia
   * @param message - Mensaje a mostrar
   * @param title - Título del diálogo (opcional)
   */
  async warning(message: string, title: string = 'Advertencia'): Promise<void> {
    await Swal.fire({
      title: title,
      text: message,
      icon: 'warning',
      confirmButtonText: 'Aceptar',
      confirmButtonColor: '#ffc107'
    });
  }

  /**
   * Muestra un diálogo personalizado con opciones avanzadas
   * @param options - Opciones de SweetAlert2
   * @returns Promise<SweetAlertResult>
   */
  async custom(options: SweetAlertOptions): Promise<SweetAlertResult> {
    return await Swal.fire(options);
  }
}

