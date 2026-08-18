import { Injectable } from '@angular/core';
import Swal from 'sweetalert2';

/**
 * Servicio para manejo centralizado de errores
 * Elimina duplicación de código de manejo de errores en componentes
 */
@Injectable({
  providedIn: 'root'
})
export class ErrorHandlerService {

  /**
   * Extrae el mensaje de error de una respuesta HTTP
   * @param error - Objeto de error de HTTP
   * @param defaultMessage - Mensaje por defecto si no se puede extraer
   * @returns Mensaje de error formateado
   */
  extractErrorMessage(error: any, defaultMessage: string = 'Ocurrió un error'): string {
    if (error?.error?.error) {
      return error.error.error;
    }
    if (error?.error?.message) {
      return error.error.message;
    }
    if (error?.message) {
      return error.message;
    }
    return defaultMessage;
  }

  /**
   * Muestra un diálogo de error usando SweetAlert2
   * @param error - Objeto de error de HTTP
   * @param defaultMessage - Mensaje por defecto
   * @param title - Título del diálogo (por defecto "Error")
   */
  showError(error: any, defaultMessage: string = 'Ocurrió un error', title: string = 'Error'): void {
    const errorMessage = this.extractErrorMessage(error, defaultMessage);
    
    Swal.fire({
      title,
      text: errorMessage,
      icon: 'error',
      confirmButtonText: 'Ok'
    });
  }

  /**
   * Muestra un diálogo de éxito
   * @param message - Mensaje de éxito
   * @param title - Título del diálogo (por defecto "Éxito")
   */
  showSuccess(message: string, title: string = 'Éxito'): void {
    Swal.fire({
      title,
      text: message,
      icon: 'success',
      confirmButtonText: 'Ok'
    });
  }

  /**
   * Maneja un error y muestra un diálogo con opción de callback
   * @param error - Objeto de error de HTTP
   * @param defaultMessage - Mensaje por defecto
   * @param onConfirm - Callback opcional cuando el usuario confirma
   */
  handleError(
    error: any,
    defaultMessage: string = 'Ocurrió un error',
    onConfirm?: () => void
  ): void {
    const errorMessage = this.extractErrorMessage(error, defaultMessage);
    
    Swal.fire({
      title: 'Error',
      text: errorMessage,
      icon: 'error',
      confirmButtonText: 'Ok'
    }).then(() => {
      if (onConfirm) {
        onConfirm();
      }
    });
  }

  /**
   * Muestra una notificación toast de éxito
   * @param message - Mensaje a mostrar
   * @param title - Título opcional (por defecto "Éxito")
   */
  showSuccessToast(message: string, title: string = 'Éxito'): void {
    Swal.fire({
      icon: 'success',
      title: title,
      text: message,
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000
    });
  }

  /**
   * Muestra una notificación toast de error
   * @param message - Mensaje a mostrar
   * @param title - Título opcional (por defecto "Error")
   */
  showErrorToast(message: string, title: string = 'Error'): void {
    Swal.fire({
      icon: 'error',
      title: title,
      text: message,
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000
    });
  }
}

