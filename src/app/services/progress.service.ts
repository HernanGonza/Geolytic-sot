import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

/**
 * Interface para el estado de progreso de carga de capas
 * @interface ProgressState
 */
export interface ProgressState {
  isLoading: boolean;           // Estado general de carga
  currentPage: number;         // DEPRECATED: Mantener por compatibilidad, usar completedLotes
  totalPages: number;          // Total de lotes a cargar
  completedLotes: number;       // Número de lotes completados (independiente del orden)
  totalRecords: number;        // Total de registros en la capa
  loadedRecords: number;       // Registros ya cargados
  percentage: number;          // Porcentaje de progreso (0-100) basado en registros
  layerName: string;           // Nombre de la capa siendo cargada
  status: 'idle' | 'loading' | 'completed' | 'error' | 'cancelled'; // Estado de la operación
  errorMessage?: string;       // Mensaje de error si ocurre
}

/**
 * Servicio para manejar el progreso de carga de capas grandes con paginación
 * Permite comunicación entre servicios y componentes para mostrar progreso visual
 * 
 * @author Sistema Geolytic
 * @version 1.0.0
 * @since 2024
 */
@Injectable({
  providedIn: 'root'
})
export class ProgressService {
  
  // Estado inicial del progreso
  private initialState: ProgressState = {
    isLoading: false,
    currentPage: 0,
    totalPages: 0,
    completedLotes: 0,
    totalRecords: 0,
    loadedRecords: 0,
    percentage: 0,
    layerName: '',
    status: 'idle'
  };

  // BehaviorSubject para manejar el estado del progreso
  private progressSubject = new BehaviorSubject<ProgressState>(this.initialState);
  
  // Observable público para que los componentes se suscriban
  public progress$: Observable<ProgressState> = this.progressSubject.asObservable();

  // Referencia al timeout activo para poder cancelarlo
  private resetTimeout: any = null;

  // Subject para emitir señal de cancelación
  private cancelSubject = new Subject<void>();
  
  // Observable público para que los servicios escuchen cancelaciones
  public cancel$: Observable<void> = this.cancelSubject.asObservable();

  /**
   * Inicia el progreso de carga para una capa específica
   * @param layerName - Nombre de la capa a cargar
   * @param totalRecords - Total de registros en la capa
   * @param pageSize - Tamaño de página (por defecto 50000)
   */
  startProgress(layerName: string, totalRecords: number, pageSize: number = 50000): void {
    // CRÍTICO: Cancelar cualquier timeout pendiente de una carga anterior
    if (this.resetTimeout) {
      clearTimeout(this.resetTimeout);
      this.resetTimeout = null;
    }

    const totalPages = Math.ceil(totalRecords / pageSize);
    
    // Resetear completamente el estado para la nueva capa
    this.progressSubject.next({
      isLoading: true,
      currentPage: 0,
      totalPages: totalPages,
      completedLotes: 0,
      totalRecords: totalRecords,
      loadedRecords: 0,
      percentage: 0,
      layerName: layerName,
      status: 'loading'
    });
    
    console.log(`[ProgressService] Progreso iniciado para ${layerName}: ${totalRecords} registros, ${totalPages} páginas`);
  }

  /**
   * Actualiza el progreso cuando se completa un lote
   * @param currentPage - Número de lote completado (mantener por compatibilidad, no se usa para orden)
   * @param recordsInPage - Registros cargados en este lote
   */
  updateProgress(currentPage: number, recordsInPage: number): void {
    const currentState = this.progressSubject.value;
    const newLoadedRecords = currentState.loadedRecords + recordsInPage;
    const newCompletedLotes = currentState.completedLotes + 1;
    const percentage = Math.round((newLoadedRecords / currentState.totalRecords) * 100);

    this.progressSubject.next({
      ...currentState,
      currentPage: currentPage, // Mantener por compatibilidad pero no usar para orden
      completedLotes: newCompletedLotes, // Incrementar contador de lotes completados
      loadedRecords: newLoadedRecords,
      percentage: Math.min(percentage, 100) // Asegurar que no exceda 100%
    });
  }

  /**
   * Completa el progreso de carga
   * Añade un pequeño delay para asegurar que el usuario vea el mensaje de éxito
   */
  completeProgress(): void {
    const currentState = this.progressSubject.value;
    
    // Actualizar estado a completado manteniendo la información de la capa
    this.progressSubject.next({
      ...currentState,
      isLoading: false,
      percentage: 100,
      status: 'completed'
    });

    console.log(`[ProgressService] Carga completada: ${currentState.layerName} - ${currentState.totalRecords} registros`);

    // Cancelar timeout anterior si existe
    if (this.resetTimeout) {
      clearTimeout(this.resetTimeout);
    }

    // Auto-reset después de 5 segundos para limpiar la UI
    // Usa 5000ms para dar tiempo suficiente al usuario de ver el mensaje de éxito
    this.resetTimeout = setTimeout(() => {
      console.log('[ProgressService] Auto-reset después de 5 segundos');
      this.resetProgress();
      this.resetTimeout = null;
    }, 5000);
  }

  /**
   * Marca el progreso como error
   * @param errorMessage - Mensaje de error descriptivo
   */
  setError(errorMessage: string): void {
    const currentState = this.progressSubject.value;
    
    // Cancelar timeout pendiente
    if (this.resetTimeout) {
      clearTimeout(this.resetTimeout);
      this.resetTimeout = null;
    }
    
    this.progressSubject.next({
      ...currentState,
      isLoading: false,
      status: 'error',
      errorMessage: errorMessage
    });
    
    console.error(`[ProgressService] Error: ${errorMessage}`);
  }

  /**
   * Resetea el progreso al estado inicial
   */
  resetProgress(): void {
    // Cancelar cualquier timeout pendiente
    if (this.resetTimeout) {
      clearTimeout(this.resetTimeout);
      this.resetTimeout = null;
    }
    
    console.log('[ProgressService] Progreso reseteado');
    this.progressSubject.next(this.initialState);
  }

  /**
   * Obtiene el estado actual del progreso
   * @returns Estado actual del progreso
   */
  getCurrentProgress(): ProgressState {
    return this.progressSubject.value;
  }

  /**
   * Verifica si hay una operación en progreso
   * @returns true si hay carga en progreso
   */
  isInProgress(): boolean {
    return this.progressSubject.value.isLoading;
  }

  /**
   * Cancela la operación de carga en curso
   */
  cancelProgress(): void {
    const currentState = this.progressSubject.value;
    
    // Solo cancelar si hay una carga en progreso
    if (!currentState.isLoading) {
      return;
    }

    // Cancelar timeout pendiente
    if (this.resetTimeout) {
      clearTimeout(this.resetTimeout);
      this.resetTimeout = null;
    }

    // Emitir señal de cancelación a todos los observadores
    this.cancelSubject.next();

    // Actualizar estado a cancelado
    this.progressSubject.next({
      ...currentState,
      isLoading: false,
      status: 'cancelled',
      errorMessage: 'Carga cancelada por el usuario'
    });

    console.log(`[ProgressService] Carga cancelada por el usuario: ${currentState.layerName}`);

    // Auto-reset después de 3 segundos
    this.resetTimeout = setTimeout(() => {
      console.log('[ProgressService] Auto-reset después de cancelación');
      this.resetProgress();
      this.resetTimeout = null;
    }, 3000);
  }

  /**
   * Obtiene información de progreso formateada para mostrar al usuario
   * @returns String con información de progreso
   */
  getProgressInfo(): string {
    const state = this.progressSubject.value;
    
    if (state.status === 'idle') {
      return '';
    }
    
    if (state.status === 'loading') {
      return `Cargando ${state.layerName}: ${state.completedLotes}/${state.totalPages} lotes (${state.percentage}%)`;
    }
    
    if (state.status === 'completed') {
      return `Carga completada: ${state.layerName} (${state.totalRecords} registros)`;
    }
    
    if (state.status === 'cancelled') {
      return `Carga cancelada: ${state.layerName}`;
    }
    
    if (state.status === 'error') {
      return `Error en ${state.layerName}: ${state.errorMessage}`;
    }
    
    return '';
  }
}
