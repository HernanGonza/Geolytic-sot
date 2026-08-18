import { Injectable } from '@angular/core';
import Swal from 'sweetalert2';

/**
 * Servicio para manejar diálogos de confirmación usando SweetAlert2
 * Elimina duplicación de código en componentes CRUD
 */
@Injectable({
  providedIn: 'root'
})
export class ConfirmationService {

  /**
   * Muestra un diálogo de confirmación para eliminar un elemento
   * @param itemName - Nombre del elemento a eliminar (ej: "usuario", "rol", "capa")
   * @param itemDisplayName - Nombre específico del elemento (opcional, para mostrar en el mensaje)
   * @returns Promise que se resuelve si el usuario confirma
   */
  confirmDelete(itemName: string, itemDisplayName?: string): Promise<boolean> {
    const displayText = itemDisplayName ? `"${itemDisplayName}"` : `el ${itemName}`;
    
    return Swal.fire({
      title: '¿Estás seguro?',
      text: `Esta acción eliminará ${displayText} permanentemente`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      return result.isConfirmed;
    });
  }

  /**
   * Muestra un diálogo de confirmación genérico
   * @param title - Título del diálogo
   * @param text - Texto del mensaje
   * @param icon - Icono a mostrar ('warning', 'question', 'info', 'error')
   * @param confirmText - Texto del botón de confirmación
   * @param cancelText - Texto del botón de cancelación
   * @returns Promise que se resuelve si el usuario confirma
   */
  confirm(
    title: string,
    text: string,
    icon: 'warning' | 'question' | 'info' | 'error' = 'warning',
    confirmText: string = 'Sí',
    cancelText: string = 'Cancelar'
  ): Promise<boolean> {
    return Swal.fire({
      title,
      text,
      icon,
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: confirmText,
      cancelButtonText: cancelText
    }).then((result) => {
      return result.isConfirmed;
    });
  }

  /**
   * Muestra un diálogo de confirmación para dar de alta un elemento
   * @param itemName - Nombre del elemento
   * @param itemDisplayName - Nombre específico del elemento (opcional)
   * @returns Promise que se resuelve si el usuario confirma
   */
  confirmActivate(itemName: string, itemDisplayName?: string): Promise<boolean> {
    const displayText = itemDisplayName ? `"${itemDisplayName}"` : `el ${itemName}`;
    
    return Swal.fire({
      title: '¿Estás seguro?',
      text: `¿Deseas dar de alta ${displayText}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#28a745',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, dar de alta',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      return result.isConfirmed;
    });
  }

  /**
   * Muestra un diálogo de confirmación para dar de baja un elemento
   * @param itemName - Nombre del elemento
   * @param itemDisplayName - Nombre específico del elemento (opcional)
   * @returns Promise que se resuelve si el usuario confirma
   */
  confirmDeactivate(itemName: string, itemDisplayName?: string): Promise<boolean> {
    const displayText = itemDisplayName ? `"${itemDisplayName}"` : `el ${itemName}`;
    
    return Swal.fire({
      title: '¿Estás seguro?',
      text: `¿Deseas dar de baja ${displayText}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, dar de baja',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      return result.isConfirmed;
    });
  }
}

